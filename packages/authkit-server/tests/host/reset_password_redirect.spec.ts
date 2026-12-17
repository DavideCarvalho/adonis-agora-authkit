import { test } from '@japa/runner';
import AuthRegistrationController from '../../src/host/controllers/registration_controller.js';
import { resolveSafeResetRedirect } from '../../src/host/safe_redirect.js';
import { PasswordPolicyError } from '../../src/password/password_manager.js';

const ISSUER = 'https://idp.example.test/oidc';
const IDP_ORIGIN = 'https://idp.example.test';
const CLIENT_CALLBACK = 'https://app.client.test/auth/callback';

interface RenderCall {
  view: string;
  data: Record<string, any>;
}

function buildService(
  opts: {
    consumeResult?: boolean;
    consumeError?: Error;
    clients?: Array<{ id: string; payload: Record<string, any> }>;
    adapterListError?: Error;
  } = {},
) {
  const renders: RenderCall[] = [];
  const consumed: Array<{ token: string; password: string }> = [];

  class FakeClientAdapter {
    async list() {
      if (opts.adapterListError) throw opts.adapterListError;
      return (
        opts.clients ?? [
          {
            id: 'app-client',
            payload: { redirect_uris: [CLIENT_CALLBACK] },
          },
        ]
      );
    }
  }

  const config: any = {
    issuer: ISSUER,
    AdapterClass: FakeClientAdapter,
    render: async (_ctx: any, view: string, data: Record<string, any>) => {
      renders.push({ view, data });
      return { view, data };
    },
    messages: {},
    accountStore: {
      consumePasswordResetToken: async (token: string, password: string) => {
        consumed.push({ token, password });
        if (opts.consumeError) throw opts.consumeError;
        return opts.consumeResult ?? true;
      },
    },
    audit: { record: async () => {} },
  };

  return {
    service: { config, interactions: {} },
    renders,
    consumed: () => consumed,
  };
}

function fakeCtx(opts: { service: any; qs?: Record<string, any>; body?: Record<string, any> }) {
  const redirects: string[] = [];
  let status = 200;
  let payload: any;
  const ctx = {
    containerResolver: {
      make: async (key: string) => {
        if (key === 'authkit.server') return opts.service;
        throw new Error(`unknown: ${key}`);
      },
    },
    request: {
      csrfToken: 'csrf',
      qs: () => opts.qs ?? {},
      ip: () => '127.0.0.1',
      validateUsing: async (validator: any) => validator.validate(opts.body ?? {}, { meta: {} }),
    },
    response: {
      redirect: (url: string) => {
        redirects.push(url);
        return { status: 302, url };
      },
      badRequest: (body: any) => {
        status = 400;
        payload = body;
        return body;
      },
    },
  } as any;
  return { ctx, redirects, status: () => status, payload: () => payload };
}

test.group('resolveSafeResetRedirect', () => {
  test('aceita path relativo same-origin', async ({ assert }) => {
    const { service } = buildService();
    assert.equal(
      await resolveSafeResetRedirect('/account/security?tab=2', service as any),
      '/account/security?tab=2',
    );
  });

  test('aceita URL absoluta na origem do issuer', async ({ assert }) => {
    const { service } = buildService();
    assert.equal(
      await resolveSafeResetRedirect(`${IDP_ORIGIN}/account`, service as any),
      `${IDP_ORIGIN}/account`,
    );
  });

  test('aceita origem absoluta de client OIDC cadastrado no adapter', async ({ assert }) => {
    const { service } = buildService();
    assert.equal(await resolveSafeResetRedirect(CLIENT_CALLBACK, service as any), CLIENT_CALLBACK);
  });

  test('rejeita URLs externas, protocol-relative e truques de parser', async ({ assert }) => {
    const { service } = buildService();
    for (const bad of [
      'https://evil.test/steal',
      'http://evil.test/',
      '//evil.test',
      '/\\evil.test',
      '/\t/evil.test',
      '/..//evil.test',
      'javascript:alert(1)',
      'data:text/html,hi',
      'evil.test/path',
    ]) {
      assert.isUndefined(
        await resolveSafeResetRedirect(bad, service as any),
        `rejeita ${JSON.stringify(bad)}`,
      );
    }
  });

  test('sem list no adapter, mantém apenas a origem do issuer', async ({ assert }) => {
    const { service } = buildService({ adapterListError: new Error('no list') });
    assert.isUndefined(await resolveSafeResetRedirect(CLIENT_CALLBACK, service as any));
    assert.equal(
      await resolveSafeResetRedirect(`${IDP_ORIGIN}/ok`, service as any),
      `${IDP_ORIGIN}/ok`,
    );
  });
});

test.group('GET/POST /auth/reset-password — redirect propagado', () => {
  test('GET propaga ?redirect= seguro para a view', async ({ assert }) => {
    const { service, renders } = buildService();
    const { ctx } = fakeCtx({
      service,
      qs: { token: 'tok-1', redirect: '/app/welcome' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.showReset(ctx);
    assert.equal(renders[0].view, 'reset');
    assert.equal(renders[0].data.token, 'tok-1');
    assert.equal(renders[0].data.redirectTo, '/app/welcome');
  });

  test('GET descarta ?redirect= externo (não coloca redirectTo nos props)', async ({ assert }) => {
    const { service, renders } = buildService();
    const { ctx } = fakeCtx({
      service,
      qs: { token: 'tok-1', redirect: 'https://evil.test/phish' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.showReset(ctx);
    assert.notProperty(renders[0].data, 'redirectTo');
  });

  test('POST com redirect relativo seguro redireciona ao dar certo', async ({ assert }) => {
    const { service, renders, consumed } = buildService();
    const { ctx, redirects } = fakeCtx({
      service,
      body: { token: 'tok-1', password: 'newpass123', redirect: '/app/welcome' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.reset(ctx);
    assert.deepEqual(redirects, ['/app/welcome']);
    assert.lengthOf(renders, 0);
    assert.deepEqual(consumed(), [{ token: 'tok-1', password: 'newpass123' }]);
  });

  test('POST com redirect para origem de client OIDC redireciona ao dar certo', async ({
    assert,
  }) => {
    const { service, renders } = buildService();
    const { ctx, redirects } = fakeCtx({
      service,
      body: { token: 'tok-1', password: 'newpass123', redirect: CLIENT_CALLBACK },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.reset(ctx);
    assert.deepEqual(redirects, [CLIENT_CALLBACK]);
    assert.lengthOf(renders, 0);
  });

  test('POST com redirect externo NÃO redireciona — renderiza sucesso padrão', async ({
    assert,
  }) => {
    const { service, renders } = buildService();
    const { ctx, redirects } = fakeCtx({
      service,
      body: { token: 'tok-1', password: 'newpass123', redirect: 'https://evil.test/steal' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.reset(ctx);
    assert.lengthOf(redirects, 0);
    assert.equal(renders[0].view, 'reset');
    assert.isTrue(renders[0].data.done);
    assert.notProperty(renders[0].data, 'redirectTo');
  });

  test('POST com redirect seguro preserva redirectTo ao re-renderizar erro de política', async ({
    assert,
  }) => {
    const { service, renders } = buildService({
      consumeError: new PasswordPolicyError('password.policy.min_length'),
    });
    const { ctx, redirects } = fakeCtx({
      service,
      body: { token: 'tok-1', password: 'short123', redirect: '/app/welcome' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.reset(ctx);
    assert.lengthOf(redirects, 0);
    assert.equal(renders[0].view, 'reset');
    assert.equal(renders[0].data.redirectTo, '/app/welcome');
    assert.equal(renders[0].data.error, 'password.policy.min_length');
  });

  test('POST com token inválido responde 400 (e não redireciona)', async ({ assert }) => {
    const { service } = buildService({ consumeResult: false });
    const { ctx, redirects, status } = fakeCtx({
      service,
      body: { token: 'bad', password: 'newpass123', redirect: '/app/welcome' },
    });
    const ctrl = new AuthRegistrationController();
    await ctrl.reset(ctx);
    assert.deepEqual(redirects, []);
    assert.equal(status(), 400);
  });
});
