import { configProvider } from '@adonisjs/core';
import { Container } from '@adonisjs/core/container';
import { test } from '@japa/runner';
import RedisMock from 'ioredis-mock';
import { type AuthServerConfigInput, adapters, defineConfig } from '../index.js';
import AuthkitServerProvider from '../providers/authkit_server_provider.js';
import type { ResolvedServerConfig } from '../src/define_config.js';
import { OidcService } from '../src/provider/oidc_service.js';
import { fakeAccountStore } from './bootstrap.js';
import { withClients } from './helpers/seed_clients.js';

function fakeApp(getConfig: () => unknown) {
  const container = new Container<any>();
  container.bindValue('logger', { info: () => {}, warn: () => {} });
  const redis = { connection: () => new RedisMock() };
  container.bindValue('redis', redis);
  return {
    container,
    inProduction: false,
    inTest: true,
    getEnvironment: () => 'web',
    makePath: (p: string) => p,
    booted: async (cb: () => Promise<void>) => {
      await cb();
    },
    config: {
      get: (key: string) =>
        key === 'authkit' ? getConfig() : key === 'app.appKey' ? 'a'.repeat(32) : undefined,
    },
  } as any;
}

function baseInput(over: Partial<AuthServerConfigInput> = {}): AuthServerConfigInput {
  return {
    issuer: 'https://auth.test',
    adapter: adapters.redis({ connection: 'main' }),
    jwks: { source: 'managed' },
    accountStore: fakeAccountStore(),
    ttl: { accessToken: '10m', idToken: '10m', refreshToken: '1d', session: '1d' },
    ...over,
  };
}

async function bootProvider(rawConfig: () => unknown) {
  const app = fakeApp(rawConfig);
  const provider = new AuthkitServerProvider(app);
  provider.register();
  const service = (await app.container.make('authkit.server')) as OidcService;
  return { app, provider, service };
}

async function resolveConfig(raw: unknown): Promise<ResolvedServerConfig> {
  const app = fakeApp(() => raw);
  return (await configProvider.resolve<ResolvedServerConfig>(app, raw))!;
}

test.group('live config reload — server configProvider', () => {
  test('boots from a config/authkit.ts configProvider and reloads in place', async ({ assert }) => {
    let resolutions = 0;
    let current: AuthServerConfigInput = baseInput();
    const source = configProvider.create(async () => {
      resolutions += 1;
      return defineConfig(current);
    });
    const { app, service, provider } = await bootProvider(() => source);
    const sameProvider = provider;
    const sameService = service;
    assert.equal(resolutions, 1);
    assert.equal(service.config.ttl.accessToken, 600);
    assert.equal(service.tokenTtlHolder.accessTokenSec, 600);
    assert.equal(service.config.globalRolesClaim, 'roles');

    const storeV1 = service.config.accountStore;
    assert.strictEqual(await app.container.make('authkit.accountStore'), storeV1);

    const storeV2 = fakeAccountStore({
      findById: async (id: string) => ({ id, email: 'v2@b.com' }),
    });
    current = baseInput({
      accountStore: storeV2,
      globalRolesClaim: 'custom_roles',
      ttl: { accessToken: '20m', idToken: '30m', refreshToken: '2d', session: '3d' },
    });
    const applied = await provider.reload();

    assert.equal(resolutions, 2);
    assert.strictEqual(provider, sameProvider);
    assert.strictEqual(service, sameService);
    assert.equal(applied.globalRolesClaim, 'custom_roles');
    assert.strictEqual(service.config, applied);
    assert.equal(service.config.globalRolesClaim, 'custom_roles');
    assert.equal(service.config.ttl.accessToken, 1200);
    assert.equal(service.tokenTtlHolder.accessTokenSec, 1200);
    assert.equal(service.tokenTtlHolder.refreshTokenSec, 2 * 86400);
    assert.equal(service.sessionTtlHolder.transientSec, 3 * 86400);
    assert.strictEqual(service.config.accountStore, storeV2);
    assert.strictEqual(await app.container.make('authkit.accountStore'), storeV2);
  });

  test('invalid config source keeps the previous config and provider serving', async ({
    assert,
  }) => {
    let current: AuthServerConfigInput = baseInput();
    const source = configProvider.create(async () => defineConfig(current));
    const { provider, service } = await bootProvider(() => source);
    const previous = service.config;
    const previousProvider = service.provider;

    current = baseInput({
      ttl: { accessToken: 'definitely-not-a-duration' },
    } as unknown as Partial<AuthServerConfigInput>);
    await assert.rejects(() => provider.reload(), /TTL inválido/);
    assert.strictEqual(service.config, previous);
    assert.strictEqual(service.provider, previousProvider);
    assert.equal(service.tokenTtlHolder.accessTokenSec, 600);

    const broken = configProvider.create(async () => {
      throw new Error('config source unavailable');
    });
    await assert.rejects(() => provider.reload(broken), /config source unavailable/);
    assert.strictEqual(service.config, previous);
    assert.equal(service.config.ttl.accessToken, 600);
  });

  test('reloads from a plain input, a resolved config and a direct handler', async ({ assert }) => {
    let current: AuthServerConfigInput = baseInput();
    const source = configProvider.create(async () => defineConfig(current));
    const { service } = await bootProvider(() => source);

    await service.reload(baseInput({ globalRolesClaim: 'from_input' }));
    assert.equal(service.config.globalRolesClaim, 'from_input');

    const resolvedNext = await resolveConfig(
      withClients(
        [{ clientId: 'app1', clientSecret: 's', redirectUris: ['https://app.test/cb'] }],
        defineConfig(baseInput({ globalRolesClaim: 'from_resolved' })),
      ),
    );
    const applied = await service.reload(resolvedNext);
    assert.equal(applied, resolvedNext);
    assert.equal(service.config.globalRolesClaim, 'from_resolved');

    current = baseInput({ globalRolesClaim: 'from_source' });
    await service.reload();
    assert.equal(service.config.globalRolesClaim, 'from_source');
  });

  test('refuses boot-wired changes with a clear error and keeps the previous config', async ({
    assert,
  }) => {
    let current: AuthServerConfigInput = baseInput({ webauthn: { rpId: 'auth.test' } });
    const source = configProvider.create(async () => defineConfig(current));
    const { service } = await bootProvider(() => source);
    const previous = service.config;

    current = baseInput({ issuer: 'https://other.test' });
    await assert.rejects(() => service.reload(), /issuer.*restart/);
    assert.strictEqual(service.config, previous);
    assert.equal(service.config.issuer, 'https://auth.test');

    current = baseInput({ webauthn: { rpId: 'other.test' } });
    await assert.rejects(() => service.reload(), /webauthn.*restart/);
    assert.strictEqual(service.config, previous);
    assert.equal(service.config.webauthn.rpId, 'auth.test');

    current = baseInput({ routes: false });
    await assert.rejects(() => service.reload(), /routes.*restart/);
    assert.strictEqual(service.config, previous);
    assert.isUndefined(service.config.routes);
  });
});

test.group('live config reload — plain config compatibility (server)', () => {
  test('boots from a plain resolved config object and reloads from plain configs', async ({
    assert,
  }) => {
    const resolved = await resolveConfig(defineConfig(baseInput({ globalRolesClaim: 'plain' })));
    const { service } = await bootProvider(() => resolved);
    assert.equal(service.config.globalRolesClaim, 'plain');

    await service.reload(baseInput({ globalRolesClaim: 'reloaded_input' }));
    assert.equal(service.config.globalRolesClaim, 'reloaded_input');

    const nextResolved = await resolveConfig(
      defineConfig(baseInput({ globalRolesClaim: 'reloaded_resolved' })),
    );
    await service.reload(nextResolved);
    assert.equal(service.config.globalRolesClaim, 'reloaded_resolved');
  });

  test('a hand-built OidcService reloads from a resolved config and explains missing source', async ({
    assert,
  }) => {
    const cfg = await resolveConfig(defineConfig(baseInput({ globalRolesClaim: 'hand_built' })));
    const service = new OidcService(cfg, 'a'.repeat(32));
    assert.equal(service.config.globalRolesClaim, 'hand_built');

    const next = await resolveConfig(
      defineConfig(baseInput({ globalRolesClaim: 'hand_reloaded' })),
    );
    await service.reload(next);
    assert.equal(service.config.globalRolesClaim, 'hand_reloaded');

    await assert.rejects(() => service.reload(), /config provider/);
    await assert.rejects(
      () => service.reload(defineConfig(baseInput({ issuer: 'https://other.test' }))),
      /AuthkitServerProvider/,
    );
    const { accountStore: _dropped, ...withoutStore } = next;
    await assert.rejects(() => service.reload(withoutStore), /invalid config/);
    assert.equal(service.config.globalRolesClaim, 'hand_reloaded');
  });
});
