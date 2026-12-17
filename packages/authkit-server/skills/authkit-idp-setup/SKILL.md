---
name: authkit-idp-setup
description: >-
  Set up the @adonis-agora/authkit-server OIDC/OAuth2 Authorization Server (Identity
  Provider) in an AdonisJS app. Covers `node ace add @adonis-agora/authkit-server`,
  defineConfig({ issuer, adapter, jwks, ttl, globalRolesClaim, accountStore }) with
  adapters.redis({ connection }) vs adapters.database({ connection?, schema? }),
  lucidAccountStore(AuthUser), JWKS management ({ source: 'managed' | 'jwks' } or
  'auto', keystore store file/drive/lucid/redis/hashicorp-vault drivers plus the
  @adonis-agora/authkit-vault-aws/azure/gcp cloud driver add-ons),
  registerOidcRoutes(router, { mountPath?, metrics?, dashboard? }), mounting consoles
  via registerAuthHost(router, { admin, adminApi, account... }) or config.routes,
  and AUTHKIT_ISSUER / observability env. Use when booting an IdP app, wiring
  config/authkit.ts, choosing a persistence adapter, managing signing keys, or
  debugging 404s on /oidc, /account/*, /admin.
license: MIT
metadata:
  type: core
  library: "@adonis-agora/authkit-server"
  library_version: "1.1.0"
  framework: adonisjs
sources:
  - "DavideCarvalho/adonis-authkit:README.md"
  - "DavideCarvalho/adonis-authkit:packages/authkit-server/README.md"
  - "DavideCarvalho/adonis-authkit:packages/authkit-server/src/define_config.ts"
  - "DavideCarvalho/adonis-authkit:packages/authkit-server/src/register_routes.ts"
  - "DavideCarvalho/adonis-authkit:packages/authkit-server/stubs/config/authkit.stub"
---

# Setting up the AuthKit Authorization Server

`@adonis-agora/authkit-server` turns an AdonisJS app into an OpenID Connect /
OAuth2 Authorization Server (IdP) on top of `oidc-provider`. Setup has three
independent pieces that all must exist before anything works: **config**
(`config/authkit.ts` via `defineConfig`), **OIDC routes** (`registerOidcRoutes`),
and the host routes/consoles (`registerAuthHost` or `config.routes`). The login
screens are a separate concern — see `authkit-interactions`.

## Setup

Install and run the configurator:

```bash
node ace add @adonis-agora/authkit-server
```

`configure` publishes `config/authkit.ts`, the model `app/models/auth_user.ts`, the
interaction controller stub and registers the provider. Then wire the routes:

```ts
// start/routes.ts
import router from '@adonisjs/core/services/router'
import { registerOidcRoutes } from '@adonis-agora/authkit-server'

registerOidcRoutes(router) // mounts the oidc-provider catch-all at /oidc
```

Point `AUTHKIT_ISSUER` at `<host>/oidc` — the issuer must end with the mount path.

Source: `packages/authkit-server/README.md`, `src/register_routes.ts`.

## Core patterns

### Pattern 1 — `defineConfig`: issuer, adapter, accountStore

```ts
// config/authkit.ts
import env from '#start/env'
import AuthUser from '#models/auth_user'
import { defineConfig, adapters, lucidAccountStore } from '@adonis-agora/authkit-server'

const authServerConfig = defineConfig({
  issuer: env.get('AUTHKIT_ISSUER'),
  adapter: adapters.redis({ connection: 'main' }), // or adapters.database()
  // Signing keys live in the database, shared by every process (web, workers) and kept across restarts.
  jwks: { source: 'managed', algorithm: 'RS256', store: { driver: 'lucid' } },
  ttl: { accessToken: '15m', refreshToken: '30d' },
  globalRolesClaim: 'roles',
  accountStore: lucidAccountStore(AuthUser),
})

export default authServerConfig
```

`adapter` is where oidc-provider persists grants/tokens/codes: `adapters.redis({
connection })` requires `@adonisjs/redis` configured; `adapters.database({
connection?, schema? })` uses Lucid and stores artifacts in `authkit_oidc_payloads`, which
`ensureAuthkitSchema` creates on boot (with `schema: { autoManage: false }`, call
`ensureAuthkitSchema(db)` — or `ensureAuthkitSchema(db, { schema })` when `schema.name`
is set — from a migration). The `schema` defaults to `schema.name` of `defineConfig`.
The table carries an indexed `account_id` column so per-account
session lookups and revocation stay in SQL; rows with a NULL `account_id` are still
found and get classified on read, so no backfill is needed. Without `schema.name` it
works on Postgres, MySQL and SQLite; with `schema: { name: 'auth' }` every AuthKit
table lives in that DB schema (`"auth"."auth_settings"`), the boot creates it
(`CREATE SCHEMA IF NOT EXISTS`; MySQL: `CREATE DATABASE IF NOT EXISTS`), and SQLite
fails the boot instead of ignoring the option. Never use `searchPath` for this
(it leaks across clients behind PgBouncer in transaction mode). Expired rows are pruned every 10 minutes per connection. `accountStore` is the identity contract — `lucidAccountStore(AuthUser)`
derives `findAccount`/`verifyCredentials` from your user model.

Source: `stubs/config/authkit.stub`, `src/define_config.ts` (`AuthServerConfigInput`),
`src/adapters/factory.ts`, README § Persistência.

### Pattern 2 — signing keys: managed JWKS, `'auto'`, and inline keys

```ts
import env from '#start/env'
import AuthUser from '#models/auth_user'
import { defineConfig, adapters, lucidAccountStore } from '@adonis-agora/authkit-server'

defineConfig({
  issuer: env.get('AUTHKIT_ISSUER'),
  adapter: adapters.redis({ connection: 'main' }),
  // Ephemeral-friendly: AUTHKIT_JWKS inline JSON wins, else file-managed keystore.
  jwks: 'auto',
  accountStore: lucidAccountStore(AuthUser),
})
```

Explicit forms: `{ source: 'managed' }` generates/rotates/persists the private
keystore (`rotationDays`, `algorithm`, `encrypt`, and `store` choosing where the
blob lives); `{ source: 'jwks', keys }` supplies keys inline.

The managed keystore's `store` accepts a path shortcut (`store: 'tmp/keystore.json'`)
or `{ driver: ... }`: built-in vaults are `file`, `drive` (a `@adonisjs/drive` disk),
`lucid` (table created on first write; `schema` overrides, default `schema.name`), `redis`, and `hashicorp-vault`; for cloud secret
managers install the add-on (`@adonis-agora/authkit-vault-aws` / `-azure` / `-gcp`) plus its
SDK peer and select it by driver (`aws-secrets-manager` / `azure-key-vault` /
`gcp-secret-manager`) — the server lazy-imports the package on first keystore I/O (each
add-on ships its own skill). With no `store` and `@adonisjs/lucid` configured, the keystore
defaults to `{ driver: 'lucid' }` (shared by every process, kept across restarts); without
Lucid, or with `store: false`, keys are ephemeral per process and per boot (the doctor flags it
as an error in production).

Rotation tooling ships as `node ace authkit:key rotate`; health checks via
`node ace authkit:doctor`. The private keystore (and TOTP secrets) are sealed at rest with the
app's `encryption` service; rotate the sealing key with `crypto: { keys: [new, old] }` and
`node ace authkit:crypto:reseal` (docs `encryption-at-rest.mdx`).

Source: `src/keys/keystore_manager.ts` (`resolveKeystoreVault`),
`packages/authkit-core/src/types/server_config.ts` (`JwksConfig`), index.ts exports.

### Pattern 3 — mounting consoles with `registerAuthHost` (or `config.routes`)

```ts
// start/routes.ts
import router from '@adonisjs/core/services/router'
import { registerOidcRoutes, registerAuthHost } from '@adonis-agora/authkit-server'

registerOidcRoutes(router)
const authkitRoutes = registerAuthHost(router, {
  mountPath: '/oidc',
  admin: true,    // admin console under /admin
  adminApi: true, // Admin REST API under /api/authkit/v1
})
// Hand authkitRoutes to your frontend instead of hardcoding hrefs (as an Inertia prop, or JSON).
router.get('/authkit/routes', () => authkitRoutes)
```

Alternatively set `routes: true` in `config/authkit.ts` to auto-mount in the
provider's `boot()` (before `start/routes.ts`) — then do NOT also call
`registerAuthHost` manually (double registration crashes the boot). Policy flags
(`admin`, `adminApi`, `social`, `rateLimit`) declared in `defineConfig` LOCK the
on/off switch: `registerAuthHost` may only adjust structural prefixes.

Observability routes are opt-in on the OIDC mount itself:
`registerOidcRoutes(router, { metrics: true, dashboard: true })` mounts
`GET /authkit/metrics` (JSON snapshot) and `GET /authkit/dashboard` (embedded HTML).

Source: `src/host/register_auth_host.ts` (`AuthHostOptions`, policy-vs-structural),
`src/define_config.ts` (`routes`, `admin`, `adminApi` JSDoc), server README
§ Observabilidade.

### Pattern 4 — Admin user provisioning, invite links and reset redirects

`users.create` (SDK, admin console, or `POST /api/authkit/v1/users`) creates an account. When
created without `password`, the account gets a random password and a reset/invite token:

```ts
// Send your own transactional e-mail using the returned link
const invited = await authkit.users.create({
  email: 'new@example.com',
  invite: true,
  sendEmail: false, // do not send AuthKit's own e-mail; default is true
  redirectTo: 'https://app.example.com/welcome', // append &redirect= to the link
})
// invited.invited === true; invited.inviteUrl is present only with sendEmail: false
// (a create with `password` has invited: false and no inviteUrl)

// With sendEmail omitted/true, the e-mail hook (mail.onPasswordReset) fires and
// inviteUrl is omitted from the response.
```

The reset screen `GET/POST /auth/reset-password` accepts `redirect` (query on GET, body field
on POST). It is open-redirect-protected: only same-origin relative paths (`/foo`, never `//`,
`/\` or control chars) or absolute `http(s)` URLs whose origin matches the issuer / `mail.origin`
or a registered OIDC client's `redirect_uri` are kept; anything else is dropped. On a successful
reset the controller redirects to that URL; on policy error the hidden field is re-rendered.

Consuming a reset/invite token through the Lucid account store also sets `emailVerifiedAt` (if
the column exists and was null): the link landed in the user's inbox, so the e-mail is verified.

Source: `src/host/admin_api/admin_users_service.ts`, `src/host/admin_api/api_users_controller.ts`,
`src/host/safe_redirect.ts`, `src/host/controllers/registration_controller.ts`,
`src/accounts/lucid_store/core.ts`.

## Common mistakes

### CRITICAL — Issuer not ending with the mount path

```ts
// Wrong — issuer says /oauth but routes mount at default /oidc
import router from '@adonisjs/core/services/router'
import AuthUser from '#models/auth_user'
import { adapters, defineConfig, lucidAccountStore, registerOidcRoutes } from '@adonis-agora/authkit-server'

defineConfig({
  issuer: 'https://idp.example.com/oauth',
  adapter: adapters.database(),
  jwks: 'auto',
  accountStore: lucidAccountStore(AuthUser),
})
registerOidcRoutes(router) // mounts /oidc/*
```

```ts
// Correct — issuer ends exactly at the mount path
import router from '@adonisjs/core/services/router'
import AuthUser from '#models/auth_user'
import { adapters, defineConfig, lucidAccountStore, registerOidcRoutes } from '@adonis-agora/authkit-server'

defineConfig({
  issuer: 'https://idp.example.com/oidc',
  adapter: adapters.database(),
  jwks: 'auto',
  accountStore: lucidAccountStore(AuthUser),
})
registerOidcRoutes(router) // default mountPath '/oidc' matches the issuer
```

oidc-provider routes internally UNDER the issuer URL, so a trailing mismatch makes
discovery and every protocol endpoint unreachable while the app otherwise boots fine.

Source: `packages/authkit-server/README.md` § Montar as rotas OIDC;
`src/host/register_auth_host.ts` (`mountPath` doc: "Deve casar com o final do issuer").

### HIGH — Consoles/account screens 404 because no host routes were mounted

```ts
// Wrong — only the protocol endpoints exist; /account/* and /admin are dead
import router from '@adonisjs/core/services/router'
import { registerOidcRoutes } from '@adonis-agora/authkit-server'

registerOidcRoutes(router)
```

```ts
// Correct — mount the host surface too (or set config.routes: true)
import router from '@adonisjs/core/services/router'
import { registerAuthHost, registerOidcRoutes } from '@adonis-agora/authkit-server'

registerOidcRoutes(router)
registerAuthHost(router, { mountPath: '/oidc', admin: true })
```

`registerOidcRoutes` only registers the oidc-provider catch-all; everything else
(account console `/account/*`, admin console, Admin API, sudo routes) exists solely
after `registerAuthHost` runs or `config.routes` auto-mounts them. Conversely,
calling `registerAuthHost` while `config.routes: true` double-registers named routes
and throws at boot — pick one.

Source: `src/define_config.ts` (`routes` JSDoc: "duplo registro ... derrubam o boot"),
`src/register_routes.ts`.

### HIGH — `jwks: 'auto'` in production without AUTHKIT_JWKS

```ts no-check
// Wrong — prod deploy with no AUTHKIT_JWKS env: falls back to a file keystore in tmp/
jwks: 'auto'
```

```ts no-check
// Correct — explicit managed keystore persisted in a durable vault for prod
jwks: {
  source: 'managed',
  algorithm: 'RS256',
  store: { driver: 'lucid' }, // or redis/drive/hashicorp-vault/cloud vault add-on
}
```

`'auto'` prefers the `AUTHKIT_JWKS` env JSON but silently degrades to
`tmp/authkit_jwks.json` on disk — on ephemeral filesystems every restart mints new
signing keys and every issued token fails validation after redeploy.

Source: `src/define_config.ts` (`jwks` JSDoc: "'auto' (recomendado p/ deploys
efêmeros)... senão cai no managed persistido em arquivo"),
`packages/authkit-core/src/types/server_config.ts`.

See also: `authkit-interactions/SKILL.md` — after setup, the authorization flow ends
at the interaction screens, which the host must register and render itself.
