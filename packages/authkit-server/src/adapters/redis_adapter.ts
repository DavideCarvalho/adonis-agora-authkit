import type { Redis } from 'ioredis';
import type { EnumeratedArtifact, OidcAdapter, OidcPayload } from './adapter_contract.js';

const grantable = new Set([
  'AccessToken',
  'AuthorizationCode',
  'RefreshToken',
  'DeviceCode',
  'BackchannelAuthenticationRequest',
]);

export class RedisAdapter implements OidcAdapter {
  constructor(
    private name: string,
    private redis: Redis,
    private prefix: string,
  ) {}

  #key(id: string) {
    return `${this.prefix}:${this.name}:${id}`;
  }
  #grantKey(grantId: string) {
    return `${this.prefix}:grant:${grantId}`;
  }
  #userCodeKey(userCode: string) {
    return `${this.prefix}:userCode:${userCode}`;
  }
  #uidKey(uid: string) {
    return `${this.prefix}:uid:${uid}`;
  }

  async upsert(id: string, payload: OidcPayload, expiresIn: number): Promise<void> {
    const key = this.#key(id);
    // Pipeline (not MULTI/EXEC): the artifact and its secondary indexes are independent keys,
    // and every write carries its own TTL (SET ... PX / PEXPIRE), so the round trip and the
    // extra transaction commands disappear (4-8 commands -> 1-4 on the wire).
    const pipe = this.redis.pipeline();
    const ttlMs = expiresIn ? expiresIn * 1000 : 0;
    const writeKey = (k: string, value: string) => {
      if (ttlMs) pipe.set(k, value, 'PX', ttlMs);
      else pipe.set(k, value);
    };
    writeKey(key, JSON.stringify(payload));

    if (grantable.has(this.name) && payload.grantId) {
      const gk = this.#grantKey(payload.grantId);
      pipe.rpush(gk, key);
      if (ttlMs) pipe.pexpire(gk, ttlMs);
    }
    if (payload.userCode) {
      writeKey(this.#userCodeKey(payload.userCode), id);
    }
    if (this.name === 'Session' && payload.uid) {
      writeKey(this.#uidKey(payload.uid), id);
    }
    const results = await pipe.exec();
    if (Array.isArray(results)) {
      for (const entry of results) {
        if (Array.isArray(entry) && entry[0]) throw entry[0];
      }
    }
  }

  async renewSession(id: string, expiresIn: number): Promise<boolean> {
    if (this.name !== 'Session' || !Number.isSafeInteger(expiresIn) || expiresIn < 1) return false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const raw = await this.redis.get(this.#key(id));
      if (!raw) return false;
      const payload = JSON.parse(raw);
      const now = Math.floor(Date.now() / 1000);
      if (payload.transient || typeof payload.exp !== 'number' || payload.exp <= now) return false;
      const updated = JSON.stringify({ ...payload, exp: now + expiresIn });
      const result = await this.redis.eval(
        `
        local raw = redis.call('GET', KEYS[1])
        if not raw then return 0 end
        if raw ~= ARGV[1] then return 2 end
        redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
        if ARGV[4] ~= '' then redis.call('SET', KEYS[2], ARGV[4], 'EX', ARGV[3]) end
        return 1
      `,
        2,
        this.#key(id),
        payload.uid ? this.#uidKey(payload.uid) : this.#key(id),
        raw,
        updated,
        expiresIn,
        payload.uid ? id : '',
      );
      if (result !== 2) return result === 1;
    }
    // Another request may have renewed while we were comparing the payload.
    const current = await this.find(id);
    return Boolean(
      current &&
        !current.transient &&
        typeof current.exp === 'number' &&
        current.exp > Date.now() / 1000,
    );
  }

  async find(id: string): Promise<OidcPayload | undefined> {
    const data = await this.redis.get(this.#key(id));
    if (!data) return undefined;
    return JSON.parse(data) as OidcPayload;
  }

  async findByUid(uid: string): Promise<OidcPayload | undefined> {
    const id = await this.redis.get(this.#uidKey(uid));
    if (!id) return undefined;
    return this.find(id);
  }

  async findByUserCode(userCode: string): Promise<OidcPayload | undefined> {
    const id = await this.redis.get(this.#userCodeKey(userCode));
    if (!id) return undefined;
    return this.find(id);
  }

  async consume(id: string): Promise<void> {
    const key = this.#key(id);
    // GET + TTL in one round trip (a pipeline, read-only: nothing changes before the SET).
    const results = await this.redis.pipeline().get(key).ttl(key).exec();
    const [getError, data] = results?.[0] ?? [null, null];
    if (getError) throw getError;
    if (!data) return;
    const [ttlError, ttl] = results?.[1] ?? [null, -1];
    if (ttlError) throw ttlError;
    const found = JSON.parse(data as string) as OidcPayload;
    found.consumed = Math.floor(Date.now() / 1000);
    if ((ttl as number) > 0) await this.redis.set(key, JSON.stringify(found), 'EX', ttl as number);
    else await this.redis.set(key, JSON.stringify(found));
  }

  async destroy(id: string): Promise<void> {
    await this.redis.del(this.#key(id));
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    const gk = this.#grantKey(grantId);
    const keys = await this.redis.lrange(gk, 0, -1);
    const pipe = this.redis.pipeline();
    for (const k of keys) pipe.del(k);
    pipe.del(gk);
    const results = await pipe.exec();
    if (Array.isArray(results)) {
      for (const entry of results) {
        if (Array.isArray(entry) && entry[0]) throw entry[0];
      }
    }
  }

  /**
   * Enumeração genérica dos artefatos do model deste adapter via SCAN sobre o
   * prefixo de chave do model (`<prefix>:<name>:*`). É limpo porque cada artefato
   * é uma chave única já namespaceada por `prefix` + `name`; SCAN é não-bloqueante
   * (cursor) ao contrário de KEYS. Usado pelo console admin (`Client`, `Session`,
   * `Grant`, tokens). Cada página do SCAN é lida num único MGET.
   */
  async list(): Promise<EnumeratedArtifact[]> {
    const prefix = `${this.prefix}:${this.name}:`;
    // A connection `keyPrefix` (ioredis) is added to every key a command takes,
    // but NOT to a SCAN `MATCH` pattern, and SCAN returns the stored (prefixed)
    // keys. So match with it and strip it before `MGET`, which adds it again.
    const keyPrefix = this.#connectionKeyPrefix();
    const result: EnumeratedArtifact[] = [];
    let cursor = '0';
    do {
      const [next, stored] = await this.redis.scan(
        cursor,
        'MATCH',
        `${keyPrefix}${prefix}*`,
        'COUNT',
        1000,
      );
      cursor = next;
      if (stored.length === 0) continue;
      const keys = stored.map((key) => key.slice(keyPrefix.length));
      const values = await this.redis.mget(...keys);
      keys.forEach((key, i) => {
        const data = values[i];
        if (!data) return;
        result.push({
          id: key.slice(prefix.length),
          payload: JSON.parse(data) as Record<string, unknown>,
        });
      });
    } while (cursor !== '0');
    result.sort((a, b) => a.id.localeCompare(b.id));
    return result;
  }

  /** The `keyPrefix` of the ioredis connection (or of the AdonisJS connection wrapping it). */
  #connectionKeyPrefix(): string {
    const client = this.redis as unknown as {
      options?: { keyPrefix?: string };
      ioConnection?: { options?: { keyPrefix?: string } };
    };
    return client.options?.keyPrefix ?? client.ioConnection?.options?.keyPrefix ?? '';
  }
}
