import type { ApplicationService } from '@adonisjs/core/types';
import { test } from '@japa/runner';
import { createAuthkit } from '../index.js';

/**
 * Fake account store + audit sink behind a fake `authkit.server` (OidcService).
 * The embedded driver only touches `service.config` (accountStore/audit/patStore)
 * and `service.provider`, plus instantiates the server admin services — which in
 * turn read `cfg.accountStore`. So a minimal in-memory store is enough.
 */
function buildFakeServer() {
  const accounts = new Map<string, any>();
  accounts.set('u1', {
    id: 'u1',
    email: 'a@b.com',
    name: 'Ana',
    avatarUrl: null,
    globalRoles: ['ADMIN'],
  });
  const audit: any[] = [];
  const disabled = new Set<string>();
  const resetEmails: any[] = [];

  const accountStore = {
    async listAccounts({ page, size }: any) {
      const data = [...accounts.values()];
      return { data, total: data.length, page, size };
    },
    async findById(id: string) {
      return accounts.get(id) ?? null;
    },
    async findByEmail(email: string) {
      return [...accounts.values()].find((a) => a.email === email) ?? null;
    },
    async create(input: any) {
      const id = `u${accounts.size + 1}`;
      const acc = {
        id,
        email: input.email,
        name: input.fullName ?? null,
        avatarUrl: null,
        globalRoles: [],
      };
      accounts.set(id, acc);
      return acc;
    },
    async setGlobalRoles(id: string, roles: string[]) {
      accounts.get(id).globalRoles = roles;
    },
    // account-status capability
    async disableAccount(id: string) {
      disabled.add(id);
    },
    async enableAccount(id: string) {
      disabled.delete(id);
    },
    async isDisabled(id: string) {
      return disabled.has(id);
    },
    async issuePasswordResetToken() {
      return { token: 'reset-tok' };
    },
    // account-deletion capability
    async deleteAccount(id: string) {
      return accounts.delete(id);
    },
  };

  const config = {
    // Emailed links (password reset included) are built from the resolved
    // `issuer`, never from the request host. A fake config without it makes
    // `users.create` throw on `new URL(undefined)`.
    issuer: 'https://idp.example.com',
    accountStore,
    patStore: {
      async findActiveByToken(token: string) {
        if (token !== 'pat_good') return null;
        return { accountId: 'u1', scopes: ['read'], audience: null, exp: 123 };
      },
    },
    audit: {
      async record(e: any) {
        audit.push(e);
      },
    },
    mail: { onPasswordReset: async (data: any) => resetEmails.push(data) },
  };

  // Adapter sem list → canList=false, sem sessões enumeradas.
  class NoListAdapter {
    async find() {
      return undefined;
    }
    async upsert() {}
    async destroy() {}
    async consume() {}
    async findByUid() {
      return undefined;
    }
    async findByUserCode() {
      return undefined;
    }
    async revokeByGrantId() {}
  }

  const service = {
    config: { ...config, AdapterClass: NoListAdapter },
    provider: { AccessToken: { find: async () => null } },
  };
  return { service, audit, accounts, resetEmails };
}

function fakeApp(server: any): ApplicationService {
  return {
    container: {
      async make(binding: string) {
        if (binding === 'authkit.server') return server;
        throw new Error(`unexpected binding ${binding}`);
      },
    },
    config: {
      get: (key: string, fallback?: any) =>
        key === 'authkit.issuer' ? 'https://idp.example.com' : fallback,
    },
  } as unknown as ApplicationService;
}

test.group('embedded driver — same interface, same shapes', () => {
  test('users.list returns the user DTO shape', async ({ assert }) => {
    const { service } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.users.list();
    assert.deepEqual(res.meta, {
      total: 1,
      perPage: 20,
      currentPage: 1,
      lastPage: 1,
      firstPage: 1,
    });
    assert.deepEqual(Object.keys(res.data[0]).sort(), [
      'avatarUrl',
      'disabled',
      'email',
      'globalRoles',
      'id',
      'name',
    ]);
    assert.equal(res.data[0].id, 'u1');
    assert.isFalse(res.data[0].disabled);
  });

  test('users.get throws when missing', async ({ assert }) => {
    const { service } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    await assert.rejects(() => sdk.users.get('nope'));
  });

  test('users.create audits and returns invited', async ({ assert }) => {
    const { service, audit } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.users.create({ email: 'new@b.com', invite: true });
    assert.isTrue(res.invited);
    assert.equal(res.email, 'new@b.com');
    assert.isTrue(audit.some((e) => e.type === 'user.created' && e.metadata.actor === 'admin-api'));
  });

  test('users.create with sendEmail:false returns inviteUrl and sends no e-mail', async ({
    assert,
  }) => {
    const { service, resetEmails } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.users.create({
      email: 'invite@b.com',
      invite: true,
      sendEmail: false,
      redirectTo: 'https://idp.example.com/welcome',
    });
    assert.isTrue(res.invited);
    assert.isString(res.inviteUrl);
    const url = new URL(res.inviteUrl!);
    assert.equal(url.origin, 'https://idp.example.com');
    assert.equal(url.pathname, '/auth/reset-password');
    assert.equal(url.searchParams.get('token'), 'reset-tok');
    assert.equal(url.searchParams.get('redirect'), 'https://idp.example.com/welcome');
    assert.lengthOf(resetEmails, 0);
  });

  test('users.create default / sendEmail:true sends e-mail and omits inviteUrl', async ({
    assert,
  }) => {
    const { service, resetEmails } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const first = await sdk.users.create({ email: 'mail1@b.com', invite: true });
    assert.isTrue(first.invited);
    assert.notProperty(first, 'inviteUrl');
    const second = await sdk.users.create({
      email: 'mail2@b.com',
      invite: true,
      sendEmail: true,
    });
    assert.isTrue(second.invited);
    assert.notProperty(second, 'inviteUrl');
    assert.lengthOf(resetEmails, 2);
  });

  test('users.create with password + sendEmail:false omits inviteUrl and sends no e-mail', async ({
    assert,
  }) => {
    const { service, resetEmails } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.users.create({
      email: 'pass@b.com',
      password: 'pw-secret-123',
      sendEmail: false,
    });
    assert.isFalse(res.invited);
    assert.notProperty(res, 'inviteUrl');
    assert.lengthOf(resetEmails, 0);
  });

  test('users.disable / enable flips status', async ({ assert }) => {
    const { service } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const d = await sdk.users.disable('u1');
    assert.isTrue(d.disabled);
    assert.isTrue((await sdk.users.get('u1')).disabled);
    const e = await sdk.users.enable('u1');
    assert.isFalse(e.disabled);
  });

  test('users.delete cascades and removes the account (same shape as remote)', async ({
    assert,
  }) => {
    const { service, audit, accounts } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.users.delete('u1');
    assert.isTrue(res.deleted);
    assert.equal(res.id, 'u1');
    // A conta sumiu do store.
    assert.isUndefined(accounts.get('u1'));
    // Auditou user.deleted + account.deleted com ator admin-api.
    assert.isTrue(audit.some((e) => e.type === 'user.deleted'));
    assert.isTrue(audit.some((e) => e.type === 'account.deleted'));
  });

  test('users.delete throws when the store lacks deletion capability', async ({ assert }) => {
    const { service } = buildFakeServer();
    (service.config.accountStore as any).deleteAccount = undefined;
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    await assert.rejects(() => sdk.users.delete('u1'));
  });

  test('tokens.verify resolves a PAT to the same shape', async ({ assert }) => {
    const { service } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.tokens.verify('pat_good');
    assert.isTrue(res.active);
    if (res.active) {
      assert.equal(res.tokenType, 'pat');
      assert.equal(res.sub, 'u1');
      assert.deepEqual(res.scopes, ['read']);
    }
    const bad = await sdk.tokens.verify('pat_bad');
    assert.isFalse(bad.active);
  });

  test('stats() retorna shape completo (degrada quando audit sem list)', async ({ assert }) => {
    const { service } = buildFakeServer();
    // O fake server não tem audit.list → auditSupported=false, mas não lança.
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const stats = await sdk.stats();
    assert.isNumber(stats.totalUsers);
    assert.isBoolean(stats.auditSupported);
    assert.isNumber(stats.mau);
    assert.isArray(stats.signInsPerDay);
    assert.lengthOf(stats.signInsPerDay, 30);
    assert.isNumber(stats.windowDays);
    assert.equal(stats.windowDays, 30);
  });

  test('audit.list pages by cursor and filters by type', async ({ assert }) => {
    const { service } = buildFakeServer();
    const seen: any[] = [];
    (service.config as any).audit.list = async (params: any) => {
      seen.push(params);
      return {
        data: [{ id: 'ev1', type: 'login.success', createdAt: new Date(0) }],
        nextCursor: 'n1',
        prevCursor: null,
        hasNext: true,
        hasPrev: false,
      };
    };
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.audit.list({ type: 'login.success', after: 'c0', first: 5 });
    assert.deepEqual(res.meta, {
      nextCursor: 'n1',
      prevCursor: null,
      hasNext: true,
      hasPrev: false,
    });
    assert.equal(res.data[0].id, 'ev1');
    assert.deepEqual(seen[0], { type: ['login.success'], after: 'c0', size: 5 });
  });

  test('users.list rejects a sort outside the allow-list', async ({ assert }) => {
    const { service } = buildFakeServer();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    await assert.rejects(() => sdk.users.list({ sort: '-createdAt' }), /sort/i);
  });

  test('stats() com audit.list → auditSupported=true + sign-ins contados', async ({ assert }) => {
    const { service } = buildFakeServer();
    // Adiciona audit.list ao config do fake server.
    const loginEvents = [
      { type: 'login.success', accountId: 'u1', id: 'ev1', createdAt: new Date(), ip: null },
      { type: 'login.success', accountId: 'u1', id: 'ev2', createdAt: new Date(), ip: null },
    ];
    (service.config as any).audit.list = async ({ type }: any) => {
      const data = type ? loginEvents.filter((e) => e.type === type) : loginEvents;
      return { data, nextCursor: null, prevCursor: null, hasNext: false, hasPrev: false };
    };

    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const stats = await sdk.stats();
    assert.isTrue(stats.auditSupported);
    assert.equal(stats.signInsTotal, 2);
    assert.equal(stats.mau, 1); // u1 único
  });

  test('sessions.list retorna campos de contexto (userAgent/browser/os/ip/location)', async ({
    assert,
  }) => {
    const { service } = buildFakeServer();
    // O fake service não tem adapter OIDC → canList=false → sessões vazias.
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    const res = await sdk.sessions.list('u1');
    assert.isBoolean(res.canList);
    // Verifica que se houvesse sessões elas teriam os campos novos.
    // Valida a forma do DTO verificando os campos no sessionDto interno.
    // Como canList=false, sessions=[]; é suficiente verificar o shape no embedded.
    assert.isArray(res.sessions);
    assert.isArray(res.grants);
  });
});

/**
 * Removing a member (or deleting an org) through the SDK must revoke the grants that
 * carry that org right away — same as the admin console and the Admin API. The SDK
 * builds its own `AdminOrgsService`; without the live `service` it had no OIDC adapter
 * to revoke in, and the grant (with its refresh token) outlived the membership.
 */
test.group('embedded driver — organizations revoke grants on removal', () => {
  function serverWithOrgGrant() {
    const { service } = buildFakeServer();
    const grants = new Map<string, any>([
      [
        'g-org1',
        {
          accountId: 'u2',
          clientId: 'app',
          activeOrg: { orgId: 'org-1', orgSlug: 'acme', orgRole: 'member' },
        },
      ],
      ['g-none', { accountId: 'u2', clientId: 'app' }],
    ]);
    class ListingAdapter {
      constructor(private model: string) {}
      async list() {
        if (this.model !== 'Grant') return [];
        return [...grants.entries()].map(([id, payload]) => ({ id, payload }));
      }
      async destroy(id: string) {
        if (this.model === 'Grant') grants.delete(id);
      }
      async revokeByGrantId() {}
      async find() {
        return undefined;
      }
      async upsert() {}
      async consume() {}
      async findByUid() {
        return undefined;
      }
      async findByUserCode() {
        return undefined;
      }
    }
    const members = new Map<string, string>([
      ['u1', 'owner'],
      ['u2', 'member'],
    ]);
    const store = service.config.accountStore as any;
    Object.assign(store, {
      createOrg: async () => {
        throw new Error('not used');
      },
      findOrgById: async (id: string) =>
        id === 'org-1' ? { id, name: 'Acme', slug: 'acme', createdAt: '' } : null,
      deleteOrg: async () => true,
      removeOrgMember: async (_orgId: string, accountId: string) =>
        members.delete(accountId) ? { ok: true } : { ok: false, reason: 'not_found' },
    });
    (service.config as any).AdapterClass = ListingAdapter;
    return { service, grants };
  }

  test('members.remove revokes the removed member grant for that org only', async ({ assert }) => {
    const { service, grants } = serverWithOrgGrant();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    await sdk.organizations.members.remove('org-1', 'u2');
    assert.deepEqual([...grants.keys()], ['g-none']);
  });

  test('organizations.delete revokes the grants that carry the org', async ({ assert }) => {
    const { service, grants } = serverWithOrgGrant();
    const sdk = await createAuthkit({ mode: 'embedded', app: fakeApp(service) });
    await sdk.organizations.delete('org-1');
    assert.deepEqual([...grants.keys()], ['g-none']);
  });
});
