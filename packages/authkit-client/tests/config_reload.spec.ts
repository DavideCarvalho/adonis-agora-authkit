import { configProvider } from '@adonisjs/core';
import { Container } from '@adonisjs/core/container';
import { test } from '@japa/runner';
import AuthkitClientProvider, {
  AuthkitClientManager,
} from '../providers/authkit_client_provider.js';
import {
  type ClientConfigInput,
  defineConfig,
  type ResolvedClientConfig,
  resolvers,
} from '../src/define_config.js';
import { __clearDiscoveryCacheForTests } from '../src/discovery.js';
import type { ResolverFactory } from '../src/resolvers/factory.js';

function fakeLogger() {
  return { warn: () => {}, info: () => {} };
}

async function bootManager(rawConfig: unknown) {
  const container = new Container<any>();
  container.bindValue('logger', fakeLogger());
  const app = {
    container,
    inProduction: false,
    config: {
      get: (key: string) => (key === 'authkit_client' ? rawConfig : undefined),
    },
  } as any;
  const provider = new AuthkitClientProvider(app);
  provider.register();
  const manager = await container.make(AuthkitClientManager);
  return { app, container, provider, manager };
}

function baseInput(over: Partial<ClientConfigInput> = {}): ClientConfigInput {
  return {
    issuer: 'https://idp.test',
    clientId: 'app1',
    redirectUri: 'https://app.test/cb',
    resolver: resolvers.jwt({ tokenSource: 'session' }),
    discovery: false,
    scopes: ['openid'],
    ...over,
  };
}

/** A resolver factory that records the context it was built with, so rebuilds are visible. */
function trackingResolver(seen: string[]): ResolverFactory {
  return {
    kind: 'tracking',
    async resolver(ctx) {
      seen.push(`${ctx.issuer}|${ctx.clientId}|${ctx.sessionKey}|${ctx.globalRolesClaim}`);
      return { resolve: async () => null } as never;
    },
  };
}

test.group('live config reload — client configProvider', (group) => {
  group.each.setup(() => __clearDiscoveryCacheForTests());

  test('boots from a config/authkit_client.ts configProvider', async ({ assert }) => {
    let resolutions = 0;
    const source = configProvider.create(async () => {
      resolutions += 1;
      return defineConfig(
        baseInput({ issuer: 'https://from-provider.test', clientId: 'from-provider' }),
      );
    });
    const { manager } = await bootManager(source);
    assert.equal(resolutions, 1);
    assert.equal(manager.config.issuer, 'https://from-provider.test');
    assert.equal(manager.clientConfig.clientId, 'from-provider');
    assert.deepEqual(manager.config.scopes, ['openid']);
  });

  test('reload() re-resolves the source, keeps the singleton and applies new values + resolver', async ({
    assert,
  }) => {
    const seen: string[] = [];
    let current: ClientConfigInput = baseInput({
      issuer: 'https://idp-v1.test',
      clientId: 'client-v1',
      resolver: trackingResolver(seen),
      endpoints: { tokenEndpoint: 'https://v1.test/token' },
    });
    let resolutions = 0;
    const source = configProvider.create(async () => {
      resolutions += 1;
      return current;
    });
    const { manager, provider } = await bootManager(source);
    const sameManager = manager;
    assert.equal(resolutions, 1);

    const auth = await manager.createAuthenticator({ session: { get: () => undefined } } as any);
    assert.isOk(auth);
    assert.deepEqual(seen, ['https://idp-v1.test|client-v1|authkit|roles']);
    assert.equal((await manager.endpoints()).tokenEndpoint, 'https://v1.test/token');

    current = baseInput({
      issuer: 'https://idp-v2.test',
      clientId: 'client-v2',
      resolver: trackingResolver(seen),
      sessionKey: 'session_v2',
      globalRolesClaim: 'roles_v2',
      scopes: ['openid', 'email'],
      endpoints: { tokenEndpoint: 'https://v2.test/token' },
    });
    const applied = await provider.reload();

    assert.equal(resolutions, 2);
    assert.equal(manager, sameManager);
    assert.equal(manager.clientConfig.issuer, 'https://idp-v2.test');
    assert.equal(applied.issuer, 'https://idp-v2.test');
    assert.equal(manager.config.clientId, 'client-v2');
    assert.equal(manager.clientConfig.sessionKey, 'session_v2');
    assert.equal(manager.clientConfig.globalRolesClaim, 'roles_v2');
    assert.deepEqual(manager.clientConfig.scopes, ['openid', 'email']);
    assert.deepEqual(seen, [
      'https://idp-v1.test|client-v1|authkit|roles',
      'https://idp-v2.test|client-v2|session_v2|roles_v2',
    ]);

    // The pre-built resolver is used; a fresh authenticator does not rebuild it again.
    await manager.createAuthenticator({ session: { get: () => undefined } } as any);
    assert.lengthOf(seen, 2);
    assert.equal((await manager.endpoints()).tokenEndpoint, 'https://v2.test/token');
  });

  test('invalid config or a throwing resolver factory rejects and keeps the previous config', async ({
    assert,
  }) => {
    const seen: string[] = [];
    let current: ClientConfigInput = baseInput({
      issuer: 'https://good.test',
      clientId: 'good-client',
      resolver: trackingResolver(seen),
      endpoints: { tokenEndpoint: 'https://good.test/token' },
    });
    const source = configProvider.create(async () => current);
    const { manager } = await bootManager(source);
    const previous = manager.config;

    current = { ...baseInput(), clientId: '' };
    await assert.rejects(() => manager.reload(), /clientId/);
    assert.strictEqual(manager.config, previous);
    assert.equal(manager.clientConfig.issuer, 'https://good.test');
    assert.equal((await manager.endpoints()).tokenEndpoint, 'https://good.test/token');

    current = baseInput({
      issuer: 'https://broken.test',
      clientId: 'broken-client',
      resolver: {
        async resolver() {
          throw new Error('resolver factory boom');
        },
      },
    });
    await assert.rejects(() => manager.reload(), /resolver factory boom/);
    assert.strictEqual(manager.config, previous);
    assert.equal(manager.clientConfig.clientId, 'good-client');
    // Previous resolver still works and the next authenticator is built from it.
    const auth = await manager.createAuthenticator({ session: { get: () => undefined } } as any);
    assert.isOk(auth);
  });

  test('reload(config) applies a direct config without replacing the stored source', async ({
    assert,
  }) => {
    let current = baseInput({ issuer: 'https://idp.test', clientId: 'alpha' });
    const source = configProvider.create(async () => current);
    const { manager, provider } = await bootManager(source);

    const beta = await provider.reload(
      baseInput({ issuer: 'https://idp.test', clientId: 'beta', scopes: ['openid', 'profile'] }),
    );
    assert.equal(beta.clientId, 'beta');
    assert.equal(manager.clientConfig.clientId, 'beta');
    assert.deepEqual(manager.clientConfig.scopes, ['openid', 'profile']);

    current = baseInput({ issuer: 'https://idp.test', clientId: 'alpha' });
    await manager.reload();
    assert.equal(manager.clientConfig.clientId, 'alpha');
  });

  test('refuses structural service/apps changes on reload with the previous config kept', async ({
    assert,
  }) => {
    let current = baseInput({ service: { name: 'shop' } });
    const source = configProvider.create(async () => current);
    const { manager } = await bootManager(source);
    const previous = manager.config;
    const verifierBefore = manager.appCallerVerifier();
    assert.isNotNull(verifierBefore);

    current = baseInput({ service: { name: 'shop', environment: 'prod' } });
    await assert.rejects(() => manager.reload(), /service.*restart/);
    assert.strictEqual(manager.config, previous);
    assert.equal(manager.appCallerVerifier()?.audience, verifierBefore?.audience);
  });
});

test.group('live config reload — plain config compatibility', (group) => {
  group.each.setup(() => __clearDiscoveryCacheForTests());

  test('boots from a plain resolved config and reloads from a plain input, resolved config and provider', async ({
    assert,
  }) => {
    const resolved = (await configProvider.resolve<ResolvedClientConfig>(
      {} as any,
      defineConfig(
        baseInput({
          issuer: 'https://plain.test',
          clientId: 'plain',
          endpoints: { tokenEndpoint: 'https://plain.test/token' },
        }),
      ),
    ))!;
    const { manager } = await bootManager(resolved);
    assert.equal(manager.clientConfig.issuer, 'https://plain.test');
    assert.equal(manager.clientConfig.clientId, 'plain');

    await manager.reload(baseInput({ issuer: 'https://input.test', clientId: 'from-input' }));
    assert.equal(manager.clientConfig.issuer, 'https://input.test');
    assert.equal(manager.clientConfig.clientId, 'from-input');

    const nextResolved = (await configProvider.resolve<ResolvedClientConfig>(
      {} as any,
      defineConfig(baseInput({ issuer: 'https://resolved.test', clientId: 'from-resolved' })),
    ))!;
    const applied = await manager.reload(nextResolved);
    assert.strictEqual(applied, nextResolved);
    assert.equal(manager.clientConfig.clientId, 'from-resolved');

    await manager.reload(
      defineConfig(baseInput({ issuer: 'https://provider.test', clientId: 'from-provider' })),
    );
    assert.equal(manager.clientConfig.issuer, 'https://provider.test');
    assert.equal(manager.clientConfig.clientId, 'from-provider');
  });

  test('a hand-built manager reloads from plain configs and explains reload() without a source', async ({
    assert,
  }) => {
    const resolved = (await configProvider.resolve<ResolvedClientConfig>(
      {} as any,
      defineConfig(baseInput({ clientId: 'hand-built' })),
    ))!;
    const manager = new AuthkitClientManager(resolved);
    assert.equal(manager.config.clientId, 'hand-built');

    await manager.reload(baseInput({ clientId: 'hand-reloaded', scopes: ['openid', 'email'] }));
    assert.equal(manager.config.clientId, 'hand-reloaded');
    assert.deepEqual(manager.config.scopes, ['openid', 'email']);

    await assert.rejects(() => manager.reload(), /config provider/);
    await assert.rejects(
      () => manager.reload({ ...baseInput(), clientId: '' } as ClientConfigInput),
      /clientId/,
    );
    assert.equal(manager.config.clientId, 'hand-reloaded');
  });
});
