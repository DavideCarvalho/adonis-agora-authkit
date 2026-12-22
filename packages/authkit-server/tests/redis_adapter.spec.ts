import { test } from '@japa/runner';
import RedisMock from 'ioredis-mock';
import { RedisAdapter } from '../src/adapters/redis_adapter.js';

function make(name: string) {
  const client = new RedisMock();
  return new RedisAdapter(name, client as any, 'authkit');
}

test.group('RedisAdapter', () => {
  test('upsert + find devolve o payload', async ({ assert }) => {
    const a = make('AccessToken');
    await a.upsert('t1', { jti: 't1', accountId: 'u1' }, 60);
    assert.deepInclude(await a.find('t1'), { jti: 't1', accountId: 'u1' });
  });

  test('find devolve undefined após destroy', async ({ assert }) => {
    const a = make('AccessToken');
    await a.upsert('t2', { jti: 't2' }, 60);
    await a.destroy('t2');
    assert.isUndefined(await a.find('t2'));
  });

  test('consume seta flag consumed sem apagar', async ({ assert }) => {
    const a = make('AuthorizationCode');
    await a.upsert('c1', { jti: 'c1' }, 60);
    await a.consume('c1');
    const found = await a.find('c1');
    assert.isOk(found.consumed);
  });

  test('consume usa GET + SET KEEPTTL (2 comandos)', async ({ assert }) => {
    const client = new RedisMock();
    const a = new RedisAdapter('RefreshToken', client as any, 'consume-rtt');
    await a.upsert('r1', { jti: 'r1', accountId: 'u1' }, 600);
    await new RedisAdapter('RefreshToken', client as any, 'consume-rtt').upsert('r2', { x: 1 }, 0);

    const calls = { get: 0, ttl: 0, pipeline: 0, setKeepTtl: 0 };
    const originalGet = (client as any).get.bind(client);
    const originalTtl = (client as any).ttl.bind(client);
    const originalPipeline = (client as any).pipeline.bind(client);
    const originalSet = (client as any).set.bind(client);
    (client as any).get = (...args: unknown[]) => {
      calls.get++;
      return originalGet(...args);
    };
    (client as any).ttl = (...args: unknown[]) => {
      calls.ttl++;
      return originalTtl(...args);
    };
    (client as any).pipeline = (...args: unknown[]) => {
      calls.pipeline++;
      return originalPipeline(...args);
    };
    (client as any).set = (...args: unknown[]) => {
      if (args[2] === 'KEEPTTL') calls.setKeepTtl++;
      return originalSet(...args);
    };

    await a.consume('r1');
    await a.consume('r2');
    await a.consume('missing');
    assert.deepEqual(calls, { get: 3, ttl: 0, pipeline: 0, setKeepTtl: 2 });

    // ioredis-mock ignores the KEEPTTL flag, so TTL preservation is verified against real Redis
    // in bench/redis_adapter.mjs (`_ttl.consumePttlMs`); here we assert the payload is flagged.
    assert.deepInclude(await a.find('r1'), { jti: 'r1', accountId: 'u1' });
    assert.isNumber((await a.find('r1'))!.consumed);
    assert.isNumber((await a.find('r2'))!.consumed);
    assert.isUndefined(await a.find('missing'));
  });

  test('findByUid encontra Session pelo uid', async ({ assert }) => {
    const a = make('Session');
    await a.upsert('s1', { jti: 's1', uid: 'uid-1' }, 60);
    assert.deepInclude(await a.findByUid('uid-1'), { uid: 'uid-1' });
  });

  test('upsert usa pipeline com SET PX/PEXPIRE, sem MULTI/EXEC, e preserva TTLs', async ({
    assert,
  }) => {
    const client = new RedisMock();
    let multiCalls = 0;
    let pipelineCalls = 0;
    const originalMulti = (client as any).multi.bind(client);
    const originalPipeline = (client as any).pipeline.bind(client);
    (client as any).multi = (...args: unknown[]) => {
      multiCalls++;
      return originalMulti(...args);
    };
    (client as any).pipeline = (...args: unknown[]) => {
      pipelineCalls++;
      return originalPipeline(...args);
    };

    const at = new RedisAdapter('AccessToken', client as any, 'pipe');
    await at.upsert('t1', { jti: 't1', grantId: 'G1' }, 60);
    const session = new RedisAdapter('Session', client as any, 'pipe');
    await session.upsert('s1', { jti: 's1', uid: 'u1' }, 120);
    const device = new RedisAdapter('DeviceCode', client as any, 'pipe');
    await device.upsert('d1', { jti: 'd1', userCode: 'ABCD' }, 600);

    assert.equal(multiCalls, 0);
    assert.equal(pipelineCalls, 3);
    assert.isAbove(await client.pttl('pipe:AccessToken:t1'), 59000);
    assert.isAbove(await client.pttl('pipe:grant:G1'), 59000);
    assert.isAbove(await client.pttl('pipe:Session:s1'), 119000);
    assert.isAbove(await client.pttl('pipe:uid:u1'), 119000);
    assert.isAbove(await client.pttl('pipe:DeviceCode:d1'), 599000);
    assert.isAbove(await client.pttl('pipe:userCode:ABCD'), 599000);
    assert.deepInclude(await at.find('t1'), { jti: 't1', grantId: 'G1' });
    assert.deepInclude(await session.findByUid('u1'), { uid: 'u1' });
    assert.deepInclude(await device.findByUserCode('ABCD'), { userCode: 'ABCD' });
  });

  test('upsert sem expiração grava sem TTL', async ({ assert }) => {
    const client = new RedisMock();
    const a = new RedisAdapter('Client', client as any, 'no-ttl');
    await a.upsert('c1', { client_id: 'web' }, 0);
    assert.equal(await client.ttl('no-ttl:Client:c1'), -1);
  });

  test('findByUserCode encontra DeviceCode pelo userCode', async ({ assert }) => {
    const a = make('DeviceCode');
    await a.upsert('d1', { jti: 'd1', userCode: 'WXYZ' }, 60);
    assert.deepInclude(await a.findByUserCode('WXYZ'), { userCode: 'WXYZ' });
  });

  test('revokeByGrantId apaga todos os payloads do grant', async ({ assert }) => {
    const a = make('AccessToken');
    await a.upsert('g-at', { jti: 'g-at', grantId: 'G1' }, 60);
    const r = make('RefreshToken');
    await r.upsert('g-rt', { jti: 'g-rt', grantId: 'G1' }, 60);
    await a.revokeByGrantId('G1');
    assert.isUndefined(await a.find('g-at'));
  });

  test('list lê cada página do SCAN num único MGET', async ({ assert }) => {
    const client = new RedisMock();
    const a = new RedisAdapter('Session', client as any, 'list-batch');
    for (let i = 0; i < 50; i++) await a.upsert(`s${String(i).padStart(2, '0')}`, { i }, 60);
    await new RedisAdapter('Grant', client as any, 'list-batch').upsert('g1', { other: true }, 60);

    const calls = { get: 0, mget: 0, scan: 0 };
    for (const command of Object.keys(calls) as Array<keyof typeof calls>) {
      const original = (client as any)[command].bind(client);
      (client as any)[command] = (...args: unknown[]) => {
        calls[command]++;
        return original(...args);
      };
    }

    const rows = await a.list();
    assert.lengthOf(rows, 50);
    assert.deepEqual(rows[0], { id: 's00', payload: { i: 0 } });
    assert.equal(calls.get, 0);
    assert.isAtMost(calls.mget, calls.scan);
  });

  test('list sees the artifacts on a connection with a keyPrefix', async ({ assert }) => {
    const client = new RedisMock({ keyPrefix: 'entretextos:' });
    const sessions = new RedisAdapter('Session', client as any, 'authkit');
    await sessions.upsert('s1', { accountId: 'u1' }, 60);
    await sessions.upsert('s2', { accountId: 'u2' }, 60);
    await new RedisAdapter('Grant', client as any, 'authkit').upsert('g1', { other: true }, 60);

    // Stored under the connection prefix, as ioredis writes them.
    const raw = new RedisMock();
    assert.isNotNull(await raw.get('entretextos:authkit:Session:s1'));

    assert.deepEqual(await sessions.list(), [
      { id: 's1', payload: { accountId: 'u1' } },
      { id: 's2', payload: { accountId: 'u2' } },
    ]);
  });

  test('list reads the keyPrefix of an AdonisJS connection (ioConnection)', async ({ assert }) => {
    const io = new RedisMock({ keyPrefix: 'app:' });
    // The AdonisJS RedisConnection proxies commands and keeps ioredis on `ioConnection`.
    const adonisLike = Object.assign(Object.create(io), { ioConnection: io, options: undefined });
    const clients = new RedisAdapter('Client', adonisLike, 'authkit');
    await clients.upsert('web', { client_id: 'web' }, 0);
    assert.deepEqual(await clients.list(), [{ id: 'web', payload: { client_id: 'web' } }]);
  });
});
