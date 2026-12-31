# @adonis-agora/authkit-server

## 1.4.1

### Patch Changes

- [#666](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/666) [`7a7cf6b`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7a7cf6b6e70305c8f187848e107c10f25b507908) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Update `oidc-provider` to 9.16.4 and `koa` to 3.3.1.

## 1.4.0

### Minor Changes

- [#634](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/634) [`fca618d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/fca618daea811c31e762c387b9a8fef0e8fbe882) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The account data export includes what other packages keep. An account extension can declare `exportData(ctx)`, in the IdP's app or in one behind `accountConsole.remote`, and its data goes in the export's new `extensions`. What could not be read is listed in `incomplete` instead of being left out silently.

### Patch Changes

- Updated dependencies [[`fca618d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/fca618daea811c31e762c387b9a8fef0e8fbe882)]:
  - @adonis-agora/authkit-core@1.1.0

## 1.3.1

### Patch Changes

- [#633](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/633) [`4a1fbc8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4a1fbc8ecc9d9f6e7fcab47c4fd2d60d66ef9296) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Reduce Redis round trips and payloads in the OIDC adapter and keystore vault: `upsert`/`revokeByGrantId` use pipelines with `SET ... PX`/`PEXPIRE` instead of `MULTI`/`EXEC` (4–6 commands become 1–3, revoke 7→5), and `RedisKeystoreVault.head()` now reads a small additive `<key>:version` token (with legacy fallback/backfill) instead of the full JWKS blob, cutting keystore poll bytes by >99%. `LucidKeystoreVault.head()` selects only `updated_at`.

## 1.3.0

### Minor Changes

- [#620](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/620) [`861fbce`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/861fbce605fad107128d991901be75e9a9f8aa74) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Support `configProvider` resolution and live config reload on the main singleton (`reload(nextConfig?)`), with validation, atomic swap, rollback to the previous config on failure, and boot-only field guards.

## 1.2.0

### Minor Changes

- [#611](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/611) [`12b205e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/12b205ea530811f5f011a95b4b621310f6192061) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Support `sendEmail: false` and `redirectTo` on invited/provisioned user creation (`AdminUsersService.create`, `POST /users`, and SDK `users.create`), returning `inviteUrl` when `sendEmail: false`. Validate post-reset `?redirect=` against same-origin paths and registered OIDC client origins, and mark `emailVerifiedAt` when consuming a password reset/invite token.

## 1.1.1

### Patch Changes

- [#603](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/603) [`7dcce9e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7dcce9e70c83178160df29b86fd9815164e9fa9c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - chore(deps): refresh dependency versions within patch/minor ranges.
- Updated dependencies [[`7dcce9e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7dcce9e70c83178160df29b86fd9815164e9fa9c)]:
  - @adonis-agora/authkit-core@1.0.2

## 1.1.0

### Minor Changes

- [#573](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/573) [`e4aec7e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e4aec7e64f3a13b631ede66424bee3d67184af8e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Managed signing keys are now shared and persistent by default. With `jwks: { source: 'managed' }` and no `store`, an app that has `@adonisjs/lucid` configured keeps its keystore in the database (`{ driver: 'lucid' }`, table `authkit_keystore`), so every process of the app (web, `durable:work`, other workers) signs with the same keys and restarts keep them. Before, each process generated its own ephemeral key: tokens issued by one process were rejected by another (for example by `authkitTenantVerifier()`), and every restart invalidated the tokens tenants had cached. The first boot of several processes at once converges on one key. Without Lucid the key stays ephemeral as before; `store: false` keeps it ephemeral on purpose, and a database keystore that cannot be used falls back to the old behavior with a warning. When a managed key has no shared store, the boot logs a warning in production and `agora:doctor` reports an error there. The `configure` stubs and the docs now set `store: { driver: 'lucid' }` explicitly.

### Patch Changes

- Updated dependencies [[`e4aec7e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e4aec7e64f3a13b631ede66424bee3d67184af8e)]:
  - @adonis-agora/authkit-core@1.0.1

## 1.0.0

### Major Changes

- [#451](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/451) [`1162aee`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1162aeeee00d4706b8515d89e37f93d172cec44a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The account and admin consoles now sign in through the IdP login by default.
  
  - `accountSession.acceptIdpSession` defaults to `true`. Without a console session, `/account/*` and the admin console send the visitor to the IdP login (`/auth/console/sso`) and come back with the console open; a user already signed in to an app opens them directly.
  - `/account/login` redirects to the IdP login. The password form stays at `/account/login?method=password` while password login is on.
  - The console's idle timeout now also ends the IdP session the console was opened from, like "Sign out" already did.
  - `accountSession: { acceptIdpSession: false }` with `authMethods: { password: false }` and no `accountLoginUrl` (passed to `registerAuthHost` or set in `routes`) now fails at boot when the routes are registered, since the consoles would have no way in. `authkit:doctor` warns about it, and when SSO is off.
  - The client id `authkit-console` is reserved for the consoles' internal client (`response_type=none`, never listed in the console) and cannot be registered.
  - New `admin.authorize`, the access check every `@adonis-agora` console takes: an inline function, an authorizer class (built through the container, so `@inject()` works) or a lazy import (`() => import('#policies/console_access')`). It runs after `admin.roles` (both must pass) on the shell and on every `{prefix}/api/*` route. An account without one of the roles still goes to `accountHome`.
  - **Breaking:** without `admin.authorize`, the admin console is open outside production and answers 403 to every request in production. The app logs `[@adonis-agora/authkit-server] console has no \`authorize\` configured: …` once at boot, and `authkit:doctor` warns. To keep letting every admin in, set `admin: { enabled: true, roles: ['ADMIN'], authorize: () => true }`.
  - An `authorize` denial answers 403 (an access-denied page, or `{ error: 'forbidden' }` for JSON); `reason: 'unauthenticated'` answers 401 (`{ error: 'unauthenticated' }`); `{ redirectTo }` redirects page navigations and answers 401 `{ error: 'unauthenticated', redirectTo }` to JSON calls; a thrown error is a 403.
  - New `authorizeByToken({ token })`: a `ConsoleAuthorize` that allows `Authorization: Bearer <token>` (timing-safe compare) and answers 401 otherwise. An empty token throws when the config loads.
  - The types `ConsoleAuthorize`, `ConsoleAuthorizer`, `ConsoleAuthorizerClass` and `ConsoleAuthorizeResult` are exported, next to `authorizeByToken`.

- [#484](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/484) [`4a9eeb4`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4a9eeb46782e78ad06ad0c2955e49398ab21bc7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Lists use the `@adonis-agora/filter` wire format: `filter[field]=…`, `search`, `sort=-field`, then `page`/`size` or a cursor. A filter field, operator or sort a list does not support answers `400 { error: { code: 'invalid_list_query' } }`.
  
  `@adonis-agora/authkit-server`:
  
  - `GET {admin}/api/users` and Admin API `GET /users`: `?search&sort&page&size` (`sort` accepts `email` only) → `{ data, meta: { total, perPage, currentPage, lastPage, firstPage } }` (was `meta: { page, size, total }`).
  - `GET {admin}/api/clients` and `GET /clients`: page with `?search&sort&page&size` (`sort`: `clientId`, `clientName`) → `{ data, meta, canList }`.
  - `GET {admin}/api/orgs` and `GET /organizations`: page with `?search&sort&page&size` (`sort`: `name`, `slug`, `createdAt`, `memberCount`) → `{ data, meta }`.
  - `GET {admin}/api/audit` and `GET /audit`: newest first, by cursor. `?filter[type]` (one or more), `?filter[subject]`, `after` / `before` + `first` / `last` → `{ data, meta: { nextCursor, prevCursor, hasNext, hasPrev } }`. `?type`, `?subject`, `page` and `size` are gone.
  - `GET {admin}/api/sessions`: `?filter[accountId]&search&sort&page&size` (`sort`: `loginTs`, `email`; default `-loginTs`) → `{ data, meta, supported, truncated, grants }` (was `{ supported, truncated, sessions, grants }` with `?accountId`).
  - `GET {admin}/api/personal-agents/connections`: `filter[protocol]`, `filter[clientId]`, `filter[accountId]` (were flat `?protocol=`…) → `{ data, meta }` with the offset meta above.
  - `GET {admin}/api/overview`: `auditTotal` is `null` when the audit sink cannot count.
  - `AuditSink.list` pages by cursor: it takes `{ type?: string | string[], subject?, size?, after?, before? }` and returns `{ data, nextCursor, prevCursor, hasNext, hasPrev }` (newest first). New optional `AuditSink.count({ type?, subject? })`. `lucidAuditSink` implements both (keyset on `createdAt`, `id`). Custom sinks with `list` must follow the new shape.
  - The `authkit_list_audit` dev tool takes `cursor` (the previous result's `next`) instead of `page`, and no longer returns `total`.
  - The `authkit_get_overview` dev tool returns `auditTotal: null` when the audit sink cannot count.
  - Removed exports: `ListMeta`, `PaginatedResponse`, `parseListPage`, `parseListSize`. New exports: `listAccountsPage`, `listAuditPage`, `listClientsPage`, `listOrgsPage`, the list filter classes and `CountAuditParams`.
  - Depends on `@adonis-agora/filter`.
  
  `@adonis-agora/authkit-react`:
  
  - `client.admin.users.list({ search?, sort?, page?, size? })`, `clients.list(params?)`, `orgs.list(params?)` return `OffsetPage<T>` (`meta: { total, perPage, currentPage, lastPage, firstPage }`).
  - `client.admin.sessions.list({ accountId?, search?, sort?, page?, size? })` (was `list(accountId?)`) returns `AdminSessionListResult` (`data` instead of `sessions`).
  - `client.admin.audit.list({ type?, subject?, after?, before?, first?, last? })` returns `CursorPageResponse<AuditEventEntry>`; `page` / `size` are gone.
  - `useSessionsQueryOptions(params?)`, `useClientsQueryOptions(params?)` and `useOrgsQueryOptions(params?)` take the list params; `authkitKeys.admin.sessions/clients/orgs` take them too.
  - `ListMeta` is removed; `OffsetPage`, `OffsetPageMeta`, `CursorPageResponse`, `CursorPageMeta`, `AdminListParams`, `CursorListParams`, `AdminSessionListParams` and `AdminSessionListResult` are exported. `AdminOverview.auditTotal` is `number | null`.
  
  `@adonis-agora/authkit-sdk`:
  
  - `users.list`, `clients.list` and `organizations.list` take `{ search?, sort?, page?, size? }` and return `OffsetPage<T>` (`clients.list` adds `canList`).
  - `audit.list({ type?, subject?, after?, before?, first?, last? })` returns `CursorPageResponse<AuthkitAuditEvent>`.
  - `ListMeta` is removed; `OffsetPage`, `CursorPageResponse`, `OffsetListParams`, `CursorListParams`, `ListClientsParams` and `ListOrganizationsParams` are exported.

- [#456](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/456) [`9c12ef9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/9c12ef9c1c49db9d54a7da6d241264499ad76e18) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy (the Personal Agent Protocol) moves out of `@adonis-agora/authkit-server` into the new `@adonis-agora/authkit-poppy` package, and authkit-server gains a stable extension surface for personal-agent protocols. See [Install `@adonis-agora/authkit-poppy` for Poppy](https://github.com/DavideCarvalho/adonis-agora-authkit/blob/main/apps/docs/content/docs/migrating-to-1-0.mdx#install-adonis-agoraauthkit-poppy-for-poppy).
  
  Breaking changes (`@adonis-agora/authkit-server`):
  
  - `personalAgents.poppy` is removed: install `@adonis-agora/authkit-poppy` and use `personalAgents: { extensions: [poppy({ ... })] }` with the same options. A config that still has `personalAgents.poppy` fails at boot. Routes, tables, tokens and sessions are unchanged, so no data migration is needed.
  - Every Poppy export (`PoppyConfigInput` and the other `Poppy*` types, `poppyEmailCodeSignIn`, `verifyPoppyRequest`, `poppyAuth`, `poppyOf`, `poppyWebSession`, `poppyWebSessionOf`, `installPoppySlots`, `POPPY_AUTHENTICATE_SLOT`, `POPPY_WEB_SESSION_KEY`, `PoppyError`, `verifyDpopProof`, `accessTokenHash`, `hmacNonceSource`, `databaseReplayStore`, `memoryReplayStore`, `redisReplayStore`, `safeFetchJson`, `isBlockedAddress`, `SafeFetchError`, `maskEmail`) now comes from `@adonis-agora/authkit-poppy`.
  - `mail.onPoppySignInCode` is removed: pass `sendCode` to `poppyEmailCodeSignIn()`.
  - `authkitCsrfExceptions` no longer takes `poppyPrefix`; extensions' endpoints are exempted from the config (`personalAgentExtensions: false` turns that off).
  - `ensureAuthkitSchema()` no longer creates the `auth_poppy_*` tables (the extension's tables are ensured at boot; `ensurePoppySchema()` for migrations).
  - Admin console API: an extension's `protocols` entry is `{ label, requireRegistration, hostResolver, allowHttpIdentifiers, identifierLabel, identifierPlaceholder }`.
  
  New, stable for 1.x: `personalAgents.extensions` and the types `PersonalAgentExtension`, `PersonalAgentExtensionDefinition`, `PersonalAgentExtensionContext`, `PersonalAgentRouteKit`, `PersonalAgentHost`, `PersonalAgentGrantLedger`, `PersonalAgentGrant`, `PersonalAgentRefreshToken`, `PersonalAgentAccessTokens`, `PersonalAgentProtocolRuntime`, `PersonalAgentGrantSummary`, `PersonalAgentConsoleSummary`, `ResolvedPersonalAgentExtension`, `AuthkitTable`; the functions `personalAgentExtensionRuntime`, `ensureAuthkitTables`, `sendAuthkitCodeEmail`, `signInAccountSession` and `signOutAccountSession`; and the `tables` option of `ensureAuthkitSchema`.
  
  Breaking changes (`@adonis-agora/authkit-react`):
  
  - `PersonalAgentProtocol` is `'pact'` or any extension id, and `PersonalAgentsOverview.protocols` has one entry per extension (`PersonalAgentExtensionOverview`) instead of a fixed `poppy` key. `AccountAgentGrant.protocol` uses `PersonalAgentProtocol`.

- [#436](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/436) [`c942fe3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c942fe30483346217c9c89112e13db0d4a65c647) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - AuthKit 1.0. See the [Migrating to 1.0](https://github.com/DavideCarvalho/adonis-agora-authkit/blob/main/apps/docs/content/docs/migrating-to-1-0.mdx) guide.
  
  Breaking changes (`@adonis-agora/authkit-server`):
  
  - `withMfa` is removed. MFA state lives in the lib-owned `auth_mfa` table, so drop the mixin from your `AuthUser` model's `compose(...)`.
  - `markSudo` is no longer exported. Grant sudo with `completeSudo(sudoContextFrom(ctx), methodId)`, which also writes the `sudo.confirmed` audit event, remembers the method and redirects to the validated `return_to`.
  - The email-change confirmation link is sent through `mail.onEmailChangeConfirm` only. Without it, AuthKit sends its built-in email; `onEmailVerification` no longer receives email-change confirmations.
  - The `clients` option of `defineConfig` is removed. Create clients in the admin console, through the Admin API or with `node ace authkit:clients:create` (new `--client-secret` flag keeps an existing secret). `buildImpersonationPanel(cfg, targetId, clients)` now requires `clients`, and the impersonation curl always shows the `<CLIENT_SECRET>` placeholder.
  - `inertiaRenderer({ prefix, views })`: `views` is required. Screens not listed render with the built-in Edge view. `AuthkitScreen` is now the exact union of the screens AuthKit renders (adds `throttled`, `agents/consent`, `agents/done`; no arbitrary strings), and every screen's props are exported: `AuthkitScreenProps['<view>']` plus named types (`LoginProps`, `SessionExpiredProps`, …). The controllers are checked against them. Hosts declare screens of their own by augmenting `AuthkitScreenProps` (`declare module '@adonis-agora/authkit-server'`).
  - The Admin API client body reads `grantTypes` only; the `grants` alias is gone (responses still return `grants`).
  - `lucidAccountStore` always mounts password history over the model's connection (`auth_password_history`).
  - `/account/orgs/json`, `/account/orgs/invitations/json` and `/account/orgs/:id/json` are removed; use `/account/api/orgs/*`.
  - `GET /account/api/apps` entries gain `name` and `logoUrl`.
  
  - The admin console reads its config from a `<script type="application/json" id="authkit-admin-config">` data block (CSP-safe) instead of an inline `window.__AUTHKIT__` script; the dev fallback is gone.
  - The admin client DTO returns `grantTypes` (was `grants`), plus `clientName` and `logoUri`, which the console and the Admin API can now set (`null` removes them, as it does `backchannelLogoutUri`). `GET {admin}/api/clients/:id` exists.
  - Anonymous JSON callers of the admin and account JSON APIs get `401` (and `403` without an admin role) instead of a redirect to the login page.
  - Fixes: the Redis adapter's `list()` honours the connection `keyPrefix` (sessions, apps and admin lists were empty); a password login posted without a password is an invalid-credentials answer, not a 500.
  
  Breaking changes (`@adonis-agora/authkit-core`):
  
  - `ClientConfig` and `ResolvedAuthServerConfig.clients` are removed.
  
  Breaking changes (`@adonis-agora/authkit-client`):
  
  - `@adonisjs/auth` is a required peer. `ctx.auth` is `@adonisjs/auth`, backed by the AuthKit session through `authkitClientGuard`; `ctx.authkit` (from `authkit_context_middleware`) carries the AuthKit-only data (identity, `hasGlobalRole`, active org, `toSharedProps`).
  - `authkit_middleware`, `auth_middleware` and `silent_auth_middleware` (and their subpaths) are removed: `ctx.auth` comes from `@adonisjs/auth`, and `middleware.auth()` / `silentAuth` are the `#middleware/auth_middleware` / `#middleware/silent_auth_middleware` files `node ace configure` publishes. `require_org_middleware` stays. `@adonis-agora/authkit-client/types` no longer declares `HttpContext.auth`; type `ctx.authkit.getUser()` through the `AuthkitUserType` interface.
  - `node ace configure @adonis-agora/authkit-client` installs `@adonisjs/auth` when missing (`--no-install` prints the command), writes `config/auth.ts` with `authkitClientGuard` + `sessionUserProvider` (`--model`, default `#models/user`; an existing file is left alone and the guard to add is printed), registers `@adonisjs/auth/auth_provider`, `initialize_auth_middleware` + `authkit_context_middleware`, and publishes the named `auth` / `silentAuth` middleware.
  - `authkitClientGuard` takes its user from `resolveUser` when one is configured (so `lucidMirror` provisions the row on first login, and what it loads is on `ctx.auth.user`, the same instance as `ctx.authkit.getUser()`), with the provider as the fallback.
  - New `authkitIdentityProvider()`: a user provider with no database; `ctx.auth.user` is the AuthKit `Identity`.
  - New `authkitClientGuard({ provider, resolver })` option: a per-guard resolver for API routes (bearer JWT, opaque, PAT).
  - `resolvers.jwt({ tokenSource: 'bearer' })` accepts `Authorization: DPoP <jwt>` with a valid `DPoP` proof for `cnf.jkt`-bound tokens, and refuses DPoP-bound tokens sent as `Bearer`.
  - `UnauthorizedAccessConstructor` is no longer exported, and `AuthkitClientGuard` no longer takes an exception class; it always throws `@adonisjs/auth`'s `E_UNAUTHORIZED_ACCESS`.
  
  Breaking changes (`@adonis-agora/authkit-sdk`):
  
  - `clients.*` return `grantTypes` (was `grants`), plus `clientName` and `logoUri`.
  
  Breaking changes (`@adonis-agora/authkit-react`):
  
  - `createAuthkitClient()` no longer reads `window.__AUTHKIT__`: pass `baseUrl` for `client.admin.*` and `csrfToken`.
  - Admin response types match the server: `users.remove` / `clients.remove` → `{ ok, deleted }`, `users.resetPassword` → `{ ok, email }`, `users.disable` / `enable` → the user, `SettingListResult.locked`; `AdminClient.grants` → `grantTypes` (+ `clientName`, `logoUri`); `UpdateUserInput` is `{ globalRoles? }`, `CreateUserInput` takes no `null`.
  - New: `client.account.agents.list()` / `revoke()`, `useAccountAgentsQueryOptions`, `useRevokeAccountAgentMutationOptions`.
  - Peers: `react` / `react-dom` `^19.0.0`, `@inertiajs/react` `^2.0.0 || ^3.0.0`.
  
  - `useProfile`, `useSessions`, `useAuthorizedApps`, `useOrganizations`, `useOrganization`, `useOrgInvitations`, `useSwitchOrganization` and their types are removed, with the `profile`, `sessions`, `apps`, `orgs` and `orgInvitations` keys of `endpoints`. Use the query options (`useMeQueryOptions`, `useAccountSessionsQueryOptions`, `useAppsQueryOptions`, `useAccountOrgsQueryOptions`, …).
  - `UserProfile`, `AuthorizedApps`, `OrganizationSwitcher` and `OrganizationProfile` need `QueryClientProvider` and `AuthkitClientProvider`.
  
  All packages:
  
  - `@adonis-agora/*` peer ranges accept 1.x and its release candidates (`<2.0.0 || >=1.0.0-rc.0 <2.0.0`): `durable`, `media`, `telescope` (authkit-server), `resilience` (authkit-client), `authkit-server` (authkit-sdk).
  - Node.js `>=24` is required (tested on 24 and 26).

### Minor Changes

- [#470](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/470) [`d8ee87a`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d8ee87abd875e8c141cde051023f1035d8274513) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Account console extensions: other packages (and your app) can add pages to `/account/*`.
  
  - New subpath `@adonis-agora/authkit-server/account-extension` with the stable contract (`AccountExtension`, blocks, actions) and the `authkit.accountExtensions` registry binding. Contributors register from their provider's `boot()`; AuthKit renders the pages (Edge or your Inertia page) behind the account sign-in, with CSRF, sudo for sensitive actions, a per-account rate limit, and audit of external redirects.
  - Blocks: `notice`, `keyValue`, `list`, `table`, `meter`, `actions`, `link`, `toolPreview` (approve/reject previews) and `component` (a provider's card fields, scripts loaded with the response's CSP nonce, with a link fallback).
  - `accountConsole` in `config/authkit.ts`: one `subject(account, { activeOrg, tenant })` mapping shared by every extension, host overrides to disable, rename or reorder pages, and `loadTimeoutMs`.
  - The account screens share one navigation (`accountNav`) that lists the mounted screens and the extension pages; `AuthHostRouteMap.account.extensions` lists the pages.
  - JSON API: `GET {prefix}/api/extensions`, `GET {prefix}/api/x/:pageId`, `POST {prefix}/api/x/:pageId/actions/:action`.
  - authkit-react: `<AccountExtensionPage>`, `useAccountExtensions()`, the page/action query options and `client.account.extensions.*`.

- [#471](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/471) [`66ccc36`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/66ccc365dbbd7d9d5bf22dba7aad196aff9f5d4b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Account console extensions from another app. An app that signs in through an authkit IdP can now add pages to the IdP's account console:
  
  - authkit-client binds the same `authkit.accountExtensions` registry, so packages register their pages the same way in both setups. With `accountConsole: { remote: true }` the app serves them at `/.well-known/agora-account-extensions` (mounted by `registerOidcClient`, or `registerAccountExtensionsEndpoint(router)`), only to requests the IdP signed for its client id with the scope `authkit:account-extensions`. `accountConsole.subject` maps the IdP account to the app's user.
  - authkit-server: `accountConsole.remote: [{ clientId, url }]` lists those apps; their pages show in the console next to the in-process ones, with the same sign-in, sudo, confirmation, rate limit and audit rules.
  - The contract types and validation now live in authkit-core (still exported from `@adonis-agora/authkit-server/account-extension`).

- [#463](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/463) [`e9f02d8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e9f02d8e6858f9ec8e5cdb2b77409fd0c31cb13d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `node ace agora:doctor`: one health check for every installed `@adonis-agora` lib. authkit registers its checks (every `authkit:doctor` finding under a stable id such as `authkit.issuer`, plus `authkit.signing-key-age`, `authkit.console-gate`, `authkit.peers` and `authkit.agora-siblings`). Flags: `--json`, `--strict`, `--deep`, `--lib`, `--only`, `--verbose`, `--no-boot`; exit `0` / `1` (error, or warning with `--strict`) / `2` (the doctor could not run). New `@adonis-agora/authkit-server/doctor` entry exports the checks for `--no-boot`. `authkit:doctor` is unchanged.

- [#495](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/495) [`4830805`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4830805039c3f0e978c403d3062275a892704eb7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Separate servers: every piece of an Agora deployment can run without authkit-server in its process.
  
  - `authkitTenantVerifier({ issuer, resource, environment? })` (authkit-client) verifies service-tenant tokens on any server against the issuer's discovered JWKS and returns `{ partition, environment?, capabilities, clientId, expiresAt }` or `null`. `authkitTenantToken` now takes the token endpoint only from discovery (no guessed path).
  - Service tenants get an optional `environment` (console, Admin API, SDK, `--environment`), emitted as the `environment` claim. Both verifiers take `environment` and, when it is set, accept only tokens claiming exactly that environment (fail closed); authkit-server's in-process verifier also returns `environment`. One service-tenant client gets tokens for every `urn:agora:*` resource declared.
  - `registerOidcClient` announces `POST /auth/logout` as `account.signOut` on the `agora.consoles` registry (skipped when authkit-server runs in the app), so every console shows a sign-out.
  - `Identity.actor` (`{ sub, email? }`) from the RFC 8693 `act` claim of an impersonated token (`deriveActor` in authkit-core).
  - Org labels: authkit-server serves `GET /api/orgs/labels?ids=` (first-party confidential clients, Basic auth) and emits `org_name` for the active org; authkit-client installs a cached `Context.setTenantLabeler` (`orgLabels` option, `authkitOrgLabels`).
  - Webhooks: the body carries `id` and `actorId`, `events.webhook` accepts a list; authkit-client's `registerAuthkitWebhook` / `authkitWebhookHandler` verify the HMAC, the `ts` window and the id, and re-emit on the diagnostics bus as `agora:authkit:<type>` with the in-process payload.
  - `identityFromAccessToken`, `bindAuthkitIdentity` and `bridgeAuthkitToken` put a verified authkit bearer token on `ctx.authkit`.

- [#520](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/520) [`38a25b1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/38a25b1f29f37f44c2241f3a11a10b2152fff1b3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App graph for other Agora libs. authkit-server publishes a reader on a global slot (`AUTHKIT_APP_GRAPH_SLOT`). The reader lists each service-tenant app once, merging its clients: their ids (`clientIds`), whether every client is disabled, their environments, and the apps it may call with which capabilities. It also returns the catalogs the apps published. Each snapshot is cached for 30 s. Telescope's Architecture page reads it without importing authkit.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App key directory, so Agora apps share public keys without copying them. authkit-server: `PUT /api/apps/keys` (`{ keys: [{ purpose, jwk }] }`, an app publishes its own public OKP keys with its service client id and secret; a key with `d`, an invalid `purpose` or too many keys get 422; audited as `app.keys_published`) and `GET /api/apps/:app/keys?purpose=` (any authenticated service client; 404 when none). Same credentials, CSRF exemption and throttle as the catalog; stored in the new lib-owned table `auth_app_keys`; listed at `GET …/api/apps/keys` (console) and `GET …/apps/keys` (Admin API). `registerAuthHost({ appKeys: false })` turns it off. authkit-client: `manager.publishAppKey({ purpose, jwk })` (background, retried, never rejects) and `manager.appKey({ app, purpose })` (cached 5 min, `null` when none); type `OkpJwk`.

- [#519](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/519) [`7c06b48`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7c06b48c00ab8a9d4ca4a216eb084c1d4e698089) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App permission catalog. Each app publishes what it accepts from the other apps when its web server starts. authkit-client's `service.catalog` controls the source:
  - `authz.permissionCatalog()` by default, when `@adonis-agora/authz` is in the app;
  - a function of your own;
  - `false`, to publish nothing.
  
  The app sends it to `PUT /api/apps/catalog` with its service tenant's id and secret. The server stores it in `auth_app_catalog`, and the CSRF helper exempts that path. The console's "Apps it can call" offers the apps and their capabilities. The catalogs are also listed by `node ace authkit:apps` and by the Admin API at `GET /apps/catalog`.

- [#486](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/486) [`46e2f7e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/46e2f7e4e3306a971d943f3617f4855557f9f990) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console is rebuilt on the Agora console kit: Tailwind 4, the kit's tokens and vendored shadcn components, with the same look as before. Sora and JetBrains Mono now ship inside the bundle (no Google Fonts request), the sidebar collapses to a drawer on phones, every page and data region has its own skeleton and error boundary, and the console switcher, Ctrl/Cmd-K search and sidebar footer are the kit's, shared with the other consoles.
  
  The admin shell's data block gains `viewer` (the signed-in admin) and `signOut` (`POST` to the account logout route with the CSRF token). When it mounts the account login screen, authkit also announces that sign-out on the `agora.consoles` registry (`account.signOut`), so durable, telescope and the other consoles show a working sign-out in their footer. Apps that sign out elsewhere can announce their own route first with the new `announceAgoraSignOut(app, '/logout')`.

- [#464](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/464) [`3250c35`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3250c35eee328e8e3780df32001323be45fe1bae) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Developer tools over MCP. When the app runs `@adonis-agora/agent`'s dev tools endpoint (`/mcp/agora`), the admin console's data is served there with no config: `authkit_get_overview`, `authkit_list_users`, `authkit_get_user`, `authkit_list_user_sessions`, `authkit_list_user_grants`, `authkit_list_orgs`, `authkit_get_org`, `authkit_list_clients`, `authkit_list_audit`, and the destructive actions `authkit_revoke_user_sessions` and `authkit_disable_user` (hidden until the endpoint allows actions; audited with `mcp:<caller>` as actor). Access follows `admin.authorize`; when it allows the MCP request, `admin.roles` is not checked. Without `admin.authorize`, production refuses and other environments need an AuthKit sign-in holding one of `admin.roles`.
  
  `@adonis-agora/authkit-poppy` offers the `agora:dev` scope when the app serves those dev tools (`devTools` option to force it on or off). The consent screen never ticks it for the person, and Mediated Sign-In can't grant it. The personal-agent consent screen supports opt-in scopes (`optIn`, `descriptionKey` on each scope of `agents/consent`).

- [#488](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/488) [`4bb7e9c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4bb7e9c662f3f6bc7198f1c73201571f73af895c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `oidcBearerGuard({ resource })`: declare the protected resource an API guards (`'https://api.acme.com'`, `{ url }` or `{ path: '/api' }` on the issuer's origin, optional `name`). The 401 then carries `resource_metadata="<origin>/.well-known/oauth-protected-resource<path>"` (RFC 9728 §5.1) next to `error`/`scope`, AuthKit serves that metadata document (with `Access-Control-Allow-Origin: *`), the issuer accepts the resource as an RFC 8707 target even without `mcp`, and the token's `aud` must contain the resource. `mcp.resources` on the issuer's origin get their document too; paths a library serves itself (the agent's MCP) are left alone. Without `resource` nothing changes.

- [#501](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/501) [`b7ec894`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b7ec8944da9530978abc5e7790c45b285356702f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Calls between apps: a service tenant can be granted other apps. Each grant (`apps` on the client: app name → capabilities) lets it get JWT access tokens for `urn:agora:app:<name>`, with its own `partition` and the capabilities of that grant. Grant from the admin console ("Apps it can call"), the Admin API (`PUT`/`DELETE /clients/:id/apps/:app`, or `serviceTenant.apps` on create/update) or the CLI (`authkit:client create --app=billing=invoices:read`, `grant-app`, `revoke-app`). On by default with `serviceTenants` (`serviceTenants: {}` turns on only this); `serviceTenants.apps: false` turns it off, `apps.expiresIn` sets the token lifetime (default 300 s). `serviceTenants.resources` is now optional.

- [#545](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/545) [`1c1e74d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1c1e74dff54da413fee2501c4080c437f26cb241) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The personal-agent consent screen can mark a scope the account already granted (`granted` on `AgentConsentScope`, message `agents.consent.granted_hint`).

- [#467](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/467) [`65dea93`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/65dea936568e24a450f64834cae8d1e5885dde57) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: switch between the `@adonis-agora` consoles. The admin console registers itself in the shared `agora.consoles` registry (title "Identity"); the sidebar brand becomes a menu of the other consoles the viewer may open, the Overview page shows them as a "Consoles" grid, and Ctrl/Cmd-K searches users and organizations plus every other console the viewer may open. New routes `GET {prefix}/api/consoles` and `GET {prefix}/api/consoles/search?q=`. `registerAgoraConsole` is exported for consoles you mount yourself, and `isAgoraProbe(ctx)` tells an auditing `authorize` that another console is only checking access (the structural `ctx.agoraProbe` marker). Nothing to configure.

- [#507](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/507) [`4b676e8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4b676e807574e306d694802c1a92b595187e33f1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Control-plane discovery: apps find where each Agora control plane lives from the IdP instead of one URL env var per control plane.
  
  - `serviceTenants.resources[*].url` in `config/authkit.ts` (absolute `https`, `http` only on localhost, no credentials or fragment) is published in the discovery document as `agora_control_planes` (resource indicator → URL), so a token's audience and the control plane's location live in one table.
  - authkit-client: `discoverControlPlane({ issuer, resource })` returns the URL, and `controlPlaneUrl({ issuer, resource })` is its lazy form for config files (`() => Promise<string>` with `peek()` and `refresh()`). The discovery document is cached per issuer; a resource missing from it triggers one refetch (at most every 10 s) before `ControlPlaneNotFoundError` (`E_CONTROL_PLANE_NOT_FOUND`). `discoverEndpoints()` also returns the map as `controlPlanes`.

- [#529](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/529) [`cd1d2b9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/cd1d2b969e4232c8e221b3b8a97f47e5db3f2509) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Created and updated times everywhere. `AuthAccount` gains optional `createdAt` / `updatedAt`, which the Lucid account store reads from the model's `created_at` / `updated_at` (nothing when the table has no such column). The Admin API and the admin console now send `createdAt` / `updatedAt` (ISO 8601, or `null`) for users, clients, organizations, invitations and roles; clients written by authkit are stamped on create and on every change (a `/reg` client keeps `client_id_issued_at` as its creation time), roles in the catalog are stamped when created or edited, and the app catalog (`auth_app_catalog`) gets a `created_at` column. The console shows a "Created" column on the users list, "Updated" on roles, and "Created · Updated" on the user, client and organization details.
  
  The new `auth_app_catalog.created_at` column is added at boot by `schema.autoManage` (the default). With `autoManage: false`, run `ensureAuthkitSchema(db)` in a migration.
  
  The email-verification grace window (`requireVerifiedEmail` with `graceDays`) now applies: it reads the account's `createdAt`, which the Lucid store did not provide before.

- [#497](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/497) [`96374a5`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/96374a56acd328e8a4322104fb0ea4d73bba566c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Encryption at rest and webhook signatures through the Agora crypto kit (a verbatim copy at `src/crypto-kit/`, the same in every Agora lib), on top of Adonis' own encryption.
  
  **authkit-server**
  - The managed JWKS keystore and the TOTP secrets (`auth_mfa.totp_secret`) are sealed with the app's `encryption` service (`config/encryption.ts`), each bound to its use (`authkit:keystore`, `authkit:account-secrets`) and, for TOTP, to its account. Values written by earlier versions (the app's encryption, no purpose; keystore envelope `aes`) still open — no migration step. New writes use the kit's `agora:v1:` format (keystore envelope `agora`). An older AuthKit instance can't read a keystore rewritten by this version (e.g. after a rotation): upgrade every instance together.
  - New `crypto` option: `keys` (newest first: the first seals, all open), `encryption` (an Adonis encryption instance) or `kms` (envelope encryption).
  - `node ace authkit:crypto:reseal [--dry-run] [--all] [--json]` rewrites values sealed with an older key or in the old format (`--all`: every value, after rotating `config/encryption.ts`). Compare-and-swap writes; exit 1 when a value doesn't open.
  - `authkit.crypto` doctor check (`--deep`): warns on old-format or retired-key values, errors on values that don't open.
  - `AccountSecretEncrypter` may now be async and receives `{ accountId }`; `appKeyEncrypter()` is async (custom sync encrypters keep working).
  - Webhooks are signed with Ed25519 on every delivery: `x-authkit-signature-ed25519: agora:sig1:<kid>:<sig>`. The public keys are in the discovery document as `authkit_webhook_jwks`. The default key is derived from `APP_KEY`; `events.signing: { keys }` gives your own (private Ed25519 JWKs, newest first), `false` turns it off. The HMAC `x-authkit-signature` is still sent when `webhook.secret` is set.
  
  **authkit-client**
  - `registerAuthkitWebhook` / `authkitWebhookHandler` verify the Ed25519 signature with the issuer's discovery keys (`issuer`), or given keys (`jwks`): no shared secret needed. Unknown key ids refetch the discovery (at most every `refreshCooldownMs`, default 30 s). `secret` is now optional; with it, the HMAC header is accepted too. New export: `webhookKeys`.

- [#474](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/474) [`df9e49d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/df9e49d7817c03a7cce4cac1df709c7788d6307c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - AuthKit's tables can live in their own database schema: `schema: { name: 'auth' }` in `defineConfig` puts every table AuthKit owns in `auth` (`"auth"."auth_settings"`) while the app stays in `public`. The schema is written into every statement, so it works on any connection and inside the app's own transaction, with no `searchPath` (which leaks across clients behind PgBouncer in transaction mode).
  
  - The boot creates the schema (`CREATE SCHEMA IF NOT EXISTS`; MySQL: `CREATE DATABASE IF NOT EXISTS`) when `autoManage` is on, and fails with a message naming the schema and the grant when the role cannot create it. `ensureAuthkitSchema(db, { schema })` does the same from a migration.
  - Covers the OIDC adapter table (`adapters.database({ schema })` overrides), the Lucid keystore (`jwks.store: { driver: 'lucid', schema }` overrides), the account store's tables (MFA, password history, organizations), runtime settings, session revocations, the personal-agent tables and agent extensions (`PersonalAgentHost.table(name)`, `AuthkitTable.create(table, { table })`, `ensureAuthkitTables(db, tables, { schema })`; Poppy uses them and `ensurePoppySchema(db, { schema })`).
  - authkit-client: `lucidRevocationStore({ schema })`.
  - SQLite with `schema.name` fails the boot instead of ignoring the option.
  - `agora:doctor` gains `authkit.db-schema`: the schema exists, the tables are in it, the connection can write there. Silent without `schema.name`.
  - The key-rotation lock key includes the schema, so two installs in two schemas of one database do not share it.
  
  Without `schema.name` nothing changes.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - authkit-server serves calls between apps in-process. Without authkit-client in the app (e.g. the Agora Hub), it binds an `authkit.client`-compatible object: `appCallTokens().token(app)`/`reset()` minted by its own token endpoint for this app's service client (new `serviceTenants.apps.client`; default: the service tenant whose `partition` is the package.json name, the same without its npm scope, or AdonisJS `appName`, else the only service tenant granted other apps; a clear error naming the config line when none or several match), with grants checked exactly as for remote tokens; `appCallerVerifier().verifyToken()` with its own keys; `appKey()`/`publishAppKey()` on its own `auth_app_keys` table. authkit-client, when installed, wins. The `/api/apps/*` endpoints never return a stack trace: a missing table answers `503 schema_missing` with the fix, anything else `500 server_error`, both logged. The doctor's missing-tables fix names the migration to add. authkit-client: a failed key publish is logged once, at the first failure, with the HTTP status and what fixes it, then retried quietly.

- [#502](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/502) [`4c91361`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c91361fe209ee76e1cc4a0a3189568f6d4c0558) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Read-only keystore: `jwks: { source: 'managed', store, readOnly: true }` lets a second authkit-server serve the same identity (same keystore, same `auth_settings`) under another issuer while only the first one writes the keys. A read-only instance never runs the scheduled rotation and picks up the writer's rotations through the reload poll. Rotate, generate, retire and reseal throw `KeystoreReadOnlyError` (`E_KEYSTORE_READ_ONLY`): `authkit:key generate|rotate|retire` and `authkit:crypto:reseal` exit 1 (their `--dry-run` still works), the Admin API and the console answer `409 keystore_read_only`, and the console's Keys page hides those actions (`GET /keys` returns `readOnly: true`). The `key_rotation` setting reads but can't be changed there (`409 keystore_read_only`). At boot it reads the keystore and fails with `KeystoreUnavailableError` (`E_KEYSTORE_UNAVAILABLE`) when it's missing or doesn't open: it never creates a key or a table. `agora:doctor` adds the **Keystore read-only** check. `authkit:settings:unset` now exits 1 when it refuses a locked key (it used to print the refusal and exit 0, and for a key locked by `defineConfig` it reported "not set").

- [#505](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/505) [`429a36f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/429a36f25cbd3ef0d8dfd25a42e037df812221f4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Mail hooks now say which app the email is for. `onMagicLink`, `onEmailVerification`, `onOtpUnlock`, `onNewLogin` and `onNewDeviceLogin` receive an optional `client: { clientId, appName? }` when the flow belongs to an OIDC client (`appName` from `branding.clients[clientId].appName`, else the client's `client_name`). The default emails use `branding.clients[clientId]` for the brand name and accent when the client has one, falling back to `branding.default`. Hooks that ignore the field keep working.

- [#489](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/489) [`3c650b1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3c650b1fe176752ad68df7fc061fa8a6dc1a475a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - MCP client login is automatic. It is on whenever an MCP/OAuth resource is registered with AuthKit: the `@adonis-agora/agent` dev tools hub (`/mcp/agora`), `mcpClients.resources`, or an `oidcBearerGuard({ resource })`. The decision is made per request, so a resource registered after the provider is built counts on the next request. With no resource, `/oidc/reg` answers 403, the RFC 8414 metadata has no `registration_endpoint`, and a URL `client_id` is not resolved.
  
  **Breaking (rc):** the `mcp` option is removed, with no alias, and passing it fails at boot. Delete `mcp: true` from `config/authkit.ts`. `mcp: { resources, redirectUris }` becomes `mcpClients: { resources, redirectUris }`. `mcpClients: false` keeps MCP clients out. `mcpClients.metadataDocuments` (`false` or `{ allowHosts, ttl }`) and `mcpClients.dynamicRegistration: false` turn off one mechanism each.
  
  - **Client ID Metadata Documents.** A `client_id` that is an `https:` URL is fetched (SSRF-safe: private and reserved IPs blocked, no redirects, 5 KB, 5 s), validated (`client_id` matches the URL, public client, redirects within the MCP client policy) and cached within TTL bounds. No row is stored per client. When on, the metadata advertises `client_id_metadata_document_supported`. The safe fetch and the document cache moved here from `@adonis-agora/authkit-poppy` and are exported (`safeFetchJson`, `MetadataDocumentCache`, `isClientIdUrl`…).
  - **`mcp_clients` runtime setting** (`{ enabled: 'auto' | false, dynamicRegistration?, metadataDocuments? }`). It is set from the admin console's new **Settings → MCP client login** card, which shows the live state and the registered resources, links to the MCP clients, and requires sudo. It can also be set from the Admin API or `node ace authkit:settings:set mcp_clients '{"enabled":false}'`. Every change is audited as `mcp_clients.updated` (who, from → to). `mcpClients: false` locks it (423).
  - MCP clients (dynamically registered or by metadata document) are never first-party: no `roles` / `org_*` claims.
  - `agora:doctor` check `authkit.mcp-clients`, plus one boot log line when MCP client login turns on.
  - The console's Clients page gets a `dynamic` badge, a `?type=mcp` filter and a **Revoke** action (sudo): the client is disabled and its grants and tokens are cut in every account.
  - New ace commands. `authkit:client` (`list [--mcp]`, `create`, `show`, `update`, `rotate-secret`, `revoke`, `delete`) replaces `authkit:clients:create` (now `authkit:client create`). `authkit:key` (`list`, `generate` = a staged key, `rotate`, `retire <kid>`) replaces `authkit:keys:rotate` (now `authkit:key rotate`, where `--retire` is `--retire-old`). `authkit:purge` removes expired/consumed artifacts and unused dynamically registered clients (`--older-than`, `--dry-run`, per-kind flags). New audit events: `client.revoked`, `keys.generated`, `keys.retired`, `oidc.purged`.

- [#498](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/498) [`295e266`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/295e2662b6d5a4e1cf00c80ca4a61b4d567bf2f4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Access tokens for MCP servers carry the user's roles (always) and email (with the `email` scope), so a
  console gated by role admits callers coming through MCP. MCP servers listed in `mcpClients.resources`
  (another process) now get JWT access tokens they verify from the JWKS; servers registered in-process
  with `registerOAuthResource` keep opaque tokens.

- [#503](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/503) [`017a301`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/017a301f4c6a16a890dbd6de2bdec15806ba825f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `registerOidcClient` now mounts everything a relying party needs so identity stays on the identity server: `GET {prefix}/signup` (same flow as login, with the standard `prompt=create`) and redirects to the issuer's pages, keeping the rest of the path and the query string — `/account` and `/account/*`, `{prefix}/forgot-password`, `{prefix}/reset-password[/*]`, `{prefix}/admin[/*]`. The targets come from the issuer's discovery (`authkit_*_uri`), falling back to the authkit-server defaults on the issuer origin; redirects never leave that origin. When authkit-server runs in the same app the redirects are not mounted. New `oidcClientRoutes(options)` exports the same handlers (`login`, `signup`, `callback`, `logout`, `backchannelLogout`, `account`, `forgotPassword`, `resetPassword`, `admin`) for apps that mount routes themselves.
  
  authkit-server honours `prompt=create`: with no IdP session the interaction opens on the sign-up screen (login screen when public sign-up is closed), and discovery advertises it in `prompt_values_supported`. Discovery also publishes `authkit_account_uri`, `authkit_account_home_uri`, `authkit_admin_uri` (when the admin console is mounted and enabled), `authkit_forgot_password_uri` and `authkit_reset_password_uri`.

- [#506](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/506) [`dee39e2`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dee39e24773bf71b60b869ecf7dd48b4174634e3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - New `onAccountCreated` config hook, called once for every account the IdP creates: sign-up (password, or passwordless by link or code), a social sign-in that creates the account, the admin console / Admin API / dev tools, and `authkit:users:import`. It receives `{ account, source, provider?, client?, actorId? }`, runs after the account is final and before the flow continues, and never fires when a sign-in reuses an existing account. A throwing hook is logged and does not undo the account or break the flow.

- [#465](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/465) [`6bd9575`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/6bd95759752c0fac14a061875abebb38c0e238b7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The active organization is published as the request's tenant in `@adonis-agora/context`: `Context.tenant()` returns `{ id, kind: 'organization', source: 'authkit', slug, role }` (and `tenantId` as before). New client option `tenancy`: `eager` resolves the session at request start (default on when `config/context.ts` enables tenancy and the resolver is `jwt`), `personal` makes the user the tenant when there is no active organization (off by default), and `resolve` maps the session to your own (optionally nested) tenants. A tenant the app sets itself with `Context.setTenant` is never overwritten. authkit-server ships `authkitTenantLabels()`, a label resolver for `config/context.ts` → `tenancy.label` that shows organization names in the consoles, and account stores gain the optional `findOrgsByIds` (implemented by the Lucid store).

- [#460](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/460) [`1858ee8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1858ee837bb4edcf0578f86d224693ac9a86a495) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Service tenants: a client can act as one partition of another service, such as a durable control plane.
  
  - `serviceTenants: { resources: { 'urn:agora:durable': { expiresIn: 600 } } }` in `config/authkit.ts` declares the resources (RFC 8707) that issue service-tenant tokens: JWT access tokens (RFC 9068) with `aud` = the resource and the client's `partition` and `capabilities` as claims.
  - A service-tenant client is confidential, uses only `client_credentials` and has no redirect URIs. Create and edit it from the console (**Service tenant** kind), the Admin API and the SDKs (`serviceTenant: { partition, capabilities? }`), or `node ace authkit:clients:create --partition=acme --capability=reports`.
  - Any client can now be disabled and enabled again (console, `POST /clients/:id/disable|enable`, SDK `clients.disable/enable`): the token endpoint answers `invalid_client` from the next request on.
  - `authkitTenantVerifier()` (authkit-server) verifies those tokens against the local issuer and keys and returns `{ tenant, capabilities }`; `authkitTenantToken({ issuer, clientId, clientSecret, resource })` (authkit-client) fetches, caches and refreshes them on the tenant side. Both fit durable's `verifyTenant` and `tenant.token` as a function or a class, without depending on durable.
  - New audit events: `client.disabled`, `client.enabled`, `service_tenant.token_issued`.
  - Access-token verification (`oidcBearerGuard`, in-process and remote) now refuses a token whose `sub` is a client (a `client_credentials` token), so a service-tenant token never authenticates a user.

- [#511](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/511) [`e63afe9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e63afe9300c26f67454ba479653ce4f2652173f2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console's Sessions page pages by cursor, most recent activity first, and the overview no longer counts the whole audit trail.
  
  - `GET {prefix}/api/sessions?first=&after=` (no `filter[accountId]`) answers `{ data, meta: { nextCursor, prevCursor, hasNext, hasPrev }, supported, truncated, grants }`. On the database adapter each page is one seek on `(expires_at, id)` through the new optional adapter method `listRecent({ limit, after })`, with no total and nothing else loaded. Without `listRecent` (Redis), or with a search, the page walks the bounded listing by position. `page`/`size` keep the offset envelope.
  - `AdminSessionsService.listRecentSessions` / `canListRecent`. `listAllSessions` now keeps the 500 most recent logins when it truncates, instead of the first 500 by id.
  - `authkit-react`: `client.admin.sessions.listRecent({ first, after, search })` and `useRecentSessionsQueryOptions`. The console's Sessions page uses them, keeps the walked cursors in the URL (`?after=…`) and no longer shows a session total.
  - `GET {prefix}/api/overview` and the `authkit_get_overview` dev tool count audit events up to 1,000 through the new optional sink method `countUpTo`. Past that, `auditTotal` is `1000` and `auditTotalCapped` is `true` (shown as "1,000+"). A sink without `countUpTo` reports `null` instead of running a full `COUNT(*)`. The Lucid sink implements it.
  - New opt-in migration `add_authkit_session_list_index` (published by `configure`), plus `createAuthkitSessionListIndex` / `dropAuthkitSessionListIndex`. It indexes `authkit_oidc_payloads` on `(model_name, expires_at, id)`, built `CONCURRENTLY` on Postgres. Run it once on existing installs (see Admin console → Sessions & revocation).

- [#496](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/496) [`3a6c135`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3a6c1350ff8bd7fd3b84360b8e500570cade3a8d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The in-process `authkitTenantVerifier` / `AuthkitTenantVerifier` now return the same shape as authkit-client's verifier: `{ partition, environment?, capabilities, clientId, expiresAt }` (was `{ tenant, capabilities?, environment? }`). `capabilities` is always an array (`[]` when the token has none). The exported types are renamed without alias: `VerifiedTenant` → `VerifiedTenantToken`, `TenantVerifierInput` → `TenantVerifierRequest` (which also takes an advisory `partition`). Needs `@adonis-agora/durable` 1.0.0-rc with the `partition` verifier contract.

### Patch Changes

- [#530](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/530) [`4c2c3b8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c2c3b888e0400dfdffb8137dd9cc862cbd7d08d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The app catalog keeps taking new apps on a table without the new `created_at` column — a server with `schema.autoManage: false` whose identity tables nobody migrates (e.g. a second server sharing them). The insert checks the catalog (`hasColumn`, never a failing statement that would abort a transaction) and writes without the column when it is missing (that entry's `createdAt` is `null`), checking again a minute later.

- [#523](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/523) [`b4be4d9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b4be4d91d98bc5ec2e37419b2d8396cb1958c73b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `defineConfig` provider now describes the infrastructure AuthKit uses (`Symbol.for('@adonis-agora/stack')`): the OIDC and session adapters, the keystore, the Lucid account, PAT and audit stores (which describe themselves), AuthKit's tables when they live apart from the accounts, and a self-describing `crypto.kms`. Telescope's Architecture page shows "authkit: accounts → PostgreSQL" without any app code.

- [#483](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/483) [`dcfbed1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dcfbed164d3d79dae3f37ad70ad07b5450822887) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `authkit.server` service gains `bindBearerAccount(ctx, accountId)`. Code that verified an authkit access token outside `oidcBearerGuard` (for example `@adonis-agora/agent`'s dev MCP endpoint) calls it to put the caller on the request: `getAccountId(ctx)` and `realAccountId(ctx)` then return that account, and `impersonationState(ctx)` reports no impersonation. A console session on the same request still wins.

- [#512](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/512) [`16afcc0`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/16afcc0fe9d945e58dedbb43d32c153d5d9929de) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `authkit:client update` now edits a service tenant, like the console and the Admin API: `--add-capability` / `--remove-capability` change one capability and keep the rest, `--capability` replaces the list, `--environment` sets it (`--environment=` clears it) and `--partition` changes it. The secret is kept, so the apps that already use it keep working.

- [#550](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/550) [`876c9d3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/876c9d3ff1c05828573c8f99ea0f56df6bf7dae7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: switching pages now clears the `after`/`before` cursors too. The Audit Log cursor no longer follows you to Sessions, where it failed with "Invalid cursor.".

- [#494](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/494) [`356b71f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/356b71f81ffc47a19ed76c48a54c6881fb3be5c1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console sidebar matches the old authkit admin console exactly (Agora console kit): nav rows are 32px with no gap between them, section labels and the brand/switcher header use authkit's spacing, the footer role shows as sent (no forced uppercase), and the theme toggle sits left-aligned with a 13px icon next to a 26px sign-out button.

- [#492](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/492) [`96148a9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/96148a91c7fc0efbc3a02f9c49fd23367e8a6e05) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Server: the `agora.consoles` registry accepts the `flags` and `cms` icon keys, so those consoles show their own tile instead of `generic`. Admin console: the console switcher shows the CMS console with its own orange tile and glyph, and the kit gains a 16px `DocumentIcon`; the collapsible nav section toggle has a test pinning its focus ring (Agora console kit round 3).

- [#513](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/513) [`edb6ba5`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/edb6ba51ec9865fc92091b6fb0d2b47d7b9ce011) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Clients, the same on every surface:
  
  - `serviceTenants.resources[x].capabilities` declares the capabilities a control plane checks. The console's capabilities field becomes a picker over them (any other value can still be typed), and "Apps it can call" becomes one row per app with that app's capabilities.
  - Allowed scopes: the console and the Admin API now set them (`scopes`, `null` lifts the restriction); the client shows them as `scope`.
  - The console no longer offers the `implicit` grant (the server refuses it) and offers token-exchange.
  - Admin API: `POST /clients/:id/revoke` (disable + cut grants and tokens), like the console and the CLI.
  - CLI: `authkit:client disable` / `enable`, `--logo-uri` and `--backchannel-logout-session-required`.

- [#476](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/476) [`b9f9119`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b9f9119a4a030b1fb03befd73d018abd88e8bf6c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Default emails (new login / new device alerts, password reset, verification, magic link, sudo link, OTP unlock, email change, security notices, org invitations, `sendAuthkitCodeEmail`) now always use the host's `i18n.locale` and `branding`. They used to read the config through `ctx.containerResolver.app`, which a real request's container resolver does not have, so they silently fell back to English and the "AuthKit" brand. The mailer now uses the resolved config the caller already has, or resolves the `authkit.server` binding, and logs a warning once when it cannot find the config. The header falls back to `branding.company` when `branding.default` is absent.

- [#475](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/475) [`2ebb953`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/2ebb953d1d96eb128febc7cc0c3e6f55a6000cc2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `agora:doctor`'s `authkit.shield` check now reads the app's `config/shield.ts` and only warns when shield's CSRF check would really reject one of authkit's server-to-server POST endpoints (`{mountPath}/token`, `/token/introspection`, `/token/revocation`, `/authkit/pat/introspect`, and the personal-agent OAuth endpoints when enabled). It mirrors shield: CSRF off or a `methods` list without POST passes, an empty `methods` checks every method, and `exceptRoutes` may be a function (probed with a token-less POST) or a route-pattern array. `authkitCsrfExceptions` now matches the pathname anchored (`/oidc` or `/oidc/...`) instead of a substring, so `/admin/oidc/x`, `/oidc-clients` or `?next=/oidc` are no longer exempted.

- [#510](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/510) [`3e66f10`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3e66f1008d59c6aaa23a8d4fe888b6bdcbadbfae) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The keystore and the TOTP encrypter now get the app's `encryption` service from the booted app the provider captured, instead of importing `@adonisjs/core/services/encryption`. When it can't be loaded, the keystore error now carries the real cause (`AuthKit keystore: serviço de encryption (APP_KEY) indisponível: <cause>`, with `error.cause`) instead of only "indisponível", and a failed load is no longer kept for the life of the process.

- [#477](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/477) [`c17adde`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c17addeef2bbc80a1fea41ab5b6848b37fad7f24) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `authkit:accounts:expire-scan --warn` inactivity warning now goes through the default mailer like every other built-in email: the `mail.onAccountExpirationWarning` hook still wins, otherwise it is sent in the host locale with the host branding (new `mail.account_expiration.*` messages, en + pt-BR) instead of a hardcoded English email.
  
  `branding` without `default` (or without `firstParty`) is now resolved once: the default brand falls back to `branding.company`, then `'AuthKit'`, the same precedence the mailer used. Screens without a known client (session expired, throttled, login/consent for an unlisted client) now show the company name and a theme accent instead of the generic fallback, and a missing `firstParty` no longer crashes the consent check. `BrandingConfigInput` makes both fields optional in `defineConfig`.

- [#499](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/499) [`1eb5621`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1eb5621ee9b620a1e492d984a6efa4d71050c50f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console's sign-in and sign-up charts are now drawn with the console kit's TanStack Charts components instead of Recharts (smaller bundle, same tooltip on hover, now also on keyboard focus). The console kit gains charts on TanStack Charts (`agora-kit/charts`: TimeSeriesChart, BarChart, Sparkline, DonutChart) with a themed tooltip on hover and keyboard focus.

- [#514](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/514) [`a4db39f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/a4db39fc94f91daf693ca20cf431aa740199110e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console ⌘K: arrow keys now visibly move the selection. The highlighted item was styled with a bare `data-selected:` (cmdk marks every item `true` or `false`) and with the dialog's own surface color, so moving looked like nothing happened.

- [#518](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/518) [`b976fb1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b976fb1a0574079230e3cf5d02e7af8d27733e6a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console: creatable comboboxes keep the typed text when you leave the field, and server-side suggestions no longer wipe what you are typing.

- [#517](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/517) [`131f5c7`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/131f5c796bffaa1887589b9de1c8ff1ce537bee1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console: fields with autocomplete (kit `ComboSelect`/`ComboMultiSelect`). Org member and invitation roles offer the org's roles (`organizations_policy.roles`, org then global, else the defaults) and still accept a typed role; editing a member's role is no longer a free text box. Settings `list` fields are chips with autocomplete (the social 2FA "required roles" list suggests the roles catalog), and a `select` with more than six options gets autocomplete. The Audit page filters by several event types at once (`?type=a,b`), listing every type the server emits.

- [#500](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/500) [`7bd2748`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7bd274895a0f86dad254195f4cf51bb5b6d7663e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - ⌘K now navigates: it lists every page of the console's sidebar and every other Agora console you can open ("Go to Workflows", found by "durable" too), matched case- and accent-insensitively, before the console's own commands and the cross-console search hits. ⌘K opens even without a search endpoint, and shows the pages and consoles before anything is typed.

- [#524](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/524) [`63eb330`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/63eb33026ffd18440835b717d1409b8b29131b41) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: going to another console (switcher, ⌘K, search results, sidebar links) keeps this page's `?app=` and `?tenant=`, so the picked app and organization follow you. The console kit copy is updated from the canonical kit (shared `ScopeMenu` / `ScopeChip` header picker, `app-mode` block, `globalThis.fetch` in console data).

- [#525](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/525) [`d3ed248`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d3ed248c154f8ea04e18443ca1bc09c1b8c93817) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console UI: the app/scope picker button now announces "noun: label" instead of the two spans run together, its search also matches the option hint, the highlight stays on a real option when the list shrinks, and focus returns to the button after a pick (console kit sync).

- [#491](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/491) [`e342c1f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e342c1f8ff875a9d6539c5e4a882249534439946) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console ⌘K shows its loading state: a spinner in the search box while a request is in flight, skeleton rows until the first answer, earlier hits kept but dimmed during a re-search, "Nothing found" only after an empty answer, and a quiet "didn't answer" line with Retry when the search fails. Synced with the shared console kit (DataTable `rowClassName`/`subRow`, ⌘K console-local `commands`, collapsible nav sections).

- [#473](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/473) [`427c4a3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/427c4a301907dc78d8e7c5405d4e73e29b8a2be4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Every table AuthKit owns now uses one Lucid connection: `schema.connection` (default: the primary connection). Before, some of them followed other connections, so with the account model on a named connection the boot created a table on one connection and the code read it on another:
  
  - `auth_settings` (runtime settings, the settings CLI, `authkit:expire-scan`, the SDK's embedded driver) followed the account model's connection.
  - `auth_mfa` and `auth_password_history` used the account model's connection.
  - The built-in organization models had no connection, so they always used the primary one.
  - `adapters.database()` and the `lucid` keystore without their own `connection` used the primary connection.
  
  They all use `schema.connection` now; `adapters.database({ connection })` and `jwks.store: { driver: 'lucid', connection }` still win when set. The app's account table stays on the account model's connection, and the boot adds the `login_methods` column there. If your app had `schema.connection` unset and the account model on a named connection, those tables move to the primary connection: set `schema.connection` to the connection where they already are.

- [#543](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/543) [`fcbf854`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/fcbf8545df7b5c6cb89edbc66111b01ae1946af3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - MCP resource registered in this process wins over the same URL declared in `mcpClients.resources`, and the access token stays opaque.
  
  An app that is its own IdP registers its MCP endpoint at boot (`registerOAuthResource`, what `@adonis-agora/agent` does for `/mcp/agora`) and may also name its own public URL in `mcpClients.resources`. The declared list used to win, so the token came out JWT (RFC 9068) — self-contained, never persisted by the oidc-provider — while the endpoint verifying it ran in the same process and looked it up with `provider.AccessToken.find`, which reads the adapter. Every call answered `401 unauthenticated`, with nothing in the config to say why.
  
  `findMcpResource` now returns which side the resource came from (`inProcess`) and checks the runtime registration first, and `getResourceServerInfo` keys the token format on that instead of on the declared list. A URL that only exists in `mcpClients.resources` keeps getting a JWT: that server lives in another process and only ever sees the token.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Security: on `/account/orgs` and `/account/api/orgs`, an org member can only remove or change the role of a member whose role is below their own. An `admin` can no longer demote or remove an `owner` (or another `admin`); only an owner acts on an owner. Refusals answer 403 with a message saying to ask an owner. The admin console and Admin API are unchanged.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy's default in-memory rate limiter now has a hard cap (100 000 windows, oldest evicted first) and drops expired windows as it goes, so a stream of new identifiers on Mediated Sign-In can no longer grow it without bound.
  
  The unauthenticated OAuth endpoints agents call server-to-server now sit behind a per-IP throttle by default (new `agentToken` bucket, 120/min, plain 429; off with the existing `rateLimit: { enabled: false }`): Poppy's `{prefix}/oauth/token`, `oauth/device`, `oauth/par` and `oauth/revoke`, and authkit-server's personal-agents `{personalAgents.prefix}/oauth/token` and `oauth/device_authorization`. Personal-agent extensions get the bucket as `kit.throttle.token(route)`.
  
  The OIDC provider's own machine endpoints get the same treatment: inside the `${mountPath}/*` catch-all, only the POSTs to token, dynamic registration, device authorization, PAR, revocation, introspection and CIBA (paths read from the provider via `pathFor`, so custom `routes` and the issuer mount apply; disabled features are skipped) go through a new per-IP `oidcToken` bucket (120/min, plain 429). Authorize, userinfo, JWKS, discovery, end-session and the device code screen are never throttled. Poppy's `POST {prefix}/browser-session` now uses the login bucket, like its page. All of it is off with `rateLimit: { enabled: false }`.

- [`8981f69`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/8981f6970271ae96bf302463816008c6bf256413) Thanks [@github-actions[bot]](https://github.com/github-actions%5Bbot%5D)! - fix(deps): update dependency jose to v6.2.16 ([#454](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/454))

- [`02e6878`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/02e68788a46d3e5a7dba2f8f34d25c5100bf0bf4) Thanks [@github-actions[bot]](https://github.com/github-actions%5Bbot%5D)! - fix(deps): update dependency jose to v6.2.18 ([#535](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/535))
- Updated dependencies [[`66ccc36`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/66ccc365dbbd7d9d5bf22dba7aad196aff9f5d4b), [`4830805`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4830805039c3f0e978c403d3062275a892704eb7), [`df9e49d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/df9e49d7817c03a7cce4cac1df709c7788d6307c), [`4c91361`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c91361fe209ee76e1cc4a0a3189568f6d4c0558), [`c942fe3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c942fe30483346217c9c89112e13db0d4a65c647)]:
  - @adonis-agora/authkit-core@1.0.0

## 1.0.0-rc.54

### Minor Changes

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App key directory, so Agora apps share public keys without copying them. authkit-server: `PUT /api/apps/keys` (`{ keys: [{ purpose, jwk }] }`, an app publishes its own public OKP keys with its service client id and secret; a key with `d`, an invalid `purpose` or too many keys get 422; audited as `app.keys_published`) and `GET /api/apps/:app/keys?purpose=` (any authenticated service client; 404 when none). Same credentials, CSRF exemption and throttle as the catalog; stored in the new lib-owned table `auth_app_keys`; listed at `GET …/api/apps/keys` (console) and `GET …/apps/keys` (Admin API). `registerAuthHost({ appKeys: false })` turns it off. authkit-client: `manager.publishAppKey({ purpose, jwk })` (background, retried, never rejects) and `manager.appKey({ app, purpose })` (cached 5 min, `null` when none); type `OkpJwk`.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - authkit-server serves calls between apps in-process. Without authkit-client in the app (e.g. the Agora Hub), it binds an `authkit.client`-compatible object: `appCallTokens().token(app)`/`reset()` minted by its own token endpoint for this app's service client (new `serviceTenants.apps.client`; default: the service tenant whose `partition` is the package.json name, the same without its npm scope, or AdonisJS `appName`, else the only service tenant granted other apps; a clear error naming the config line when none or several match), with grants checked exactly as for remote tokens; `appCallerVerifier().verifyToken()` with its own keys; `appKey()`/`publishAppKey()` on its own `auth_app_keys` table. authkit-client, when installed, wins. The `/api/apps/*` endpoints never return a stack trace: a missing table answers `503 schema_missing` with the fix, anything else `500 server_error`, both logged. The doctor's missing-tables fix names the migration to add. authkit-client: a failed key publish is logged once, at the first failure, with the HTTP status and what fixes it, then retried quietly.

### Patch Changes

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Security: on `/account/orgs` and `/account/api/orgs`, an org member can only remove or change the role of a member whose role is below their own. An `admin` can no longer demote or remove an `owner` (or another `admin`); only an owner acts on an owner. Refusals answer 403 with a message saying to ask an owner. The admin console and Admin API are unchanged.

- [`0c4c958`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/0c4c95895572969cd6dc915a3a2b862a75c834fb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy's default in-memory rate limiter now has a hard cap (100 000 windows, oldest evicted first) and drops expired windows as it goes, so a stream of new identifiers on Mediated Sign-In can no longer grow it without bound.
  
  The unauthenticated OAuth endpoints agents call server-to-server now sit behind a per-IP throttle by default (new `agentToken` bucket, 120/min, plain 429; off with the existing `rateLimit: { enabled: false }`): Poppy's `{prefix}/oauth/token`, `oauth/device`, `oauth/par` and `oauth/revoke`, and authkit-server's personal-agents `{personalAgents.prefix}/oauth/token` and `oauth/device_authorization`. Personal-agent extensions get the bucket as `kit.throttle.token(route)`.
  
  The OIDC provider's own machine endpoints get the same treatment: inside the `${mountPath}/*` catch-all, only the POSTs to token, dynamic registration, device authorization, PAR, revocation, introspection and CIBA (paths read from the provider via `pathFor`, so custom `routes` and the issuer mount apply; disabled features are skipped) go through a new per-IP `oidcToken` bucket (120/min, plain 429). Authorize, userinfo, JWKS, discovery, end-session and the device code screen are never throttled. Poppy's `POST {prefix}/browser-session` now uses the login bucket, like its page. All of it is off with `rateLimit: { enabled: false }`.

## 1.0.0-rc.53

### Patch Changes

- [#550](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/550) [`876c9d3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/876c9d3ff1c05828573c8f99ea0f56df6bf7dae7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: switching pages now clears the `after`/`before` cursors too. The Audit Log cursor no longer follows you to Sessions, where it failed with "Invalid cursor.".

## 1.0.0-rc.52

### Minor Changes

- [#545](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/545) [`1c1e74d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1c1e74dff54da413fee2501c4080c437f26cb241) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The personal-agent consent screen can mark a scope the account already granted (`granted` on `AgentConsentScope`, message `agents.consent.granted_hint`).

## 1.0.0-rc.51

### Patch Changes

- [#543](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/543) [`fcbf854`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/fcbf8545df7b5c6cb89edbc66111b01ae1946af3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - MCP resource registered in this process wins over the same URL declared in `mcpClients.resources`, and the access token stays opaque.
  
  An app that is its own IdP registers its MCP endpoint at boot (`registerOAuthResource`, what `@adonis-agora/agent` does for `/mcp/agora`) and may also name its own public URL in `mcpClients.resources`. The declared list used to win, so the token came out JWT (RFC 9068) — self-contained, never persisted by the oidc-provider — while the endpoint verifying it ran in the same process and looked it up with `provider.AccessToken.find`, which reads the adapter. Every call answered `401 unauthenticated`, with nothing in the config to say why.
  
  `findMcpResource` now returns which side the resource came from (`inProcess`) and checks the runtime registration first, and `getResourceServerInfo` keys the token format on that instead of on the declared list. A URL that only exists in `mcpClients.resources` keeps getting a JWT: that server lives in another process and only ever sees the token.

## 1.0.0-rc.50

### Patch Changes

- fix(deps): update dependency jose to v6.2.18 ([#535](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/535))

## 1.0.0-rc.49

### Patch Changes

- [#530](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/530) [`4c2c3b8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c2c3b888e0400dfdffb8137dd9cc862cbd7d08d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The app catalog keeps taking new apps on a table without the new `created_at` column — a server with `schema.autoManage: false` whose identity tables nobody migrates (e.g. a second server sharing them). The insert checks the catalog (`hasColumn`, never a failing statement that would abort a transaction) and writes without the column when it is missing (that entry's `createdAt` is `null`), checking again a minute later.

## 1.0.0-rc.48

### Minor Changes

- [#529](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/529) [`cd1d2b9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/cd1d2b969e4232c8e221b3b8a97f47e5db3f2509) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Created and updated times everywhere. `AuthAccount` gains optional `createdAt` / `updatedAt`, which the Lucid account store reads from the model's `created_at` / `updated_at` (nothing when the table has no such column). The Admin API and the admin console now send `createdAt` / `updatedAt` (ISO 8601, or `null`) for users, clients, organizations, invitations and roles; clients written by authkit are stamped on create and on every change (a `/reg` client keeps `client_id_issued_at` as its creation time), roles in the catalog are stamped when created or edited, and the app catalog (`auth_app_catalog`) gets a `created_at` column. The console shows a "Created" column on the users list, "Updated" on roles, and "Created · Updated" on the user, client and organization details.
  
  The new `auth_app_catalog.created_at` column is added at boot by `schema.autoManage` (the default). With `autoManage: false`, run `ensureAuthkitSchema(db)` in a migration.
  
  The email-verification grace window (`requireVerifiedEmail` with `graceDays`) now applies: it reads the account's `createdAt`, which the Lucid store did not provide before.

## 1.0.0-rc.47

### Patch Changes

- [#525](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/525) [`d3ed248`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d3ed248c154f8ea04e18443ca1bc09c1b8c93817) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console UI: the app/scope picker button now announces "noun: label" instead of the two spans run together, its search also matches the option hint, the highlight stays on a real option when the list shrinks, and focus returns to the button after a pick (console kit sync).

## 1.0.0-rc.46

### Patch Changes

- [#524](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/524) [`63eb330`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/63eb33026ffd18440835b717d1409b8b29131b41) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: going to another console (switcher, ⌘K, search results, sidebar links) keeps this page's `?app=` and `?tenant=`, so the picked app and organization follow you. The console kit copy is updated from the canonical kit (shared `ScopeMenu` / `ScopeChip` header picker, `app-mode` block, `globalThis.fetch` in console data).

## 1.0.0-rc.45

### Patch Changes

- [#523](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/523) [`b4be4d9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b4be4d91d98bc5ec2e37419b2d8396cb1958c73b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `defineConfig` provider now describes the infrastructure AuthKit uses (`Symbol.for('@adonis-agora/stack')`): the OIDC and session adapters, the keystore, the Lucid account, PAT and audit stores (which describe themselves), AuthKit's tables when they live apart from the accounts, and a self-describing `crypto.kms`. Telescope's Architecture page shows "authkit: accounts → PostgreSQL" without any app code.

## 1.0.0-rc.44

### Minor Changes

- [#520](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/520) [`38a25b1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/38a25b1f29f37f44c2241f3a11a10b2152fff1b3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App graph for other Agora libs. authkit-server publishes a reader on a global slot (`AUTHKIT_APP_GRAPH_SLOT`). The reader lists each service-tenant app once, merging its clients: their ids (`clientIds`), whether every client is disabled, their environments, and the apps it may call with which capabilities. It also returns the catalogs the apps published. Each snapshot is cached for 30 s. Telescope's Architecture page reads it without importing authkit.

## 1.0.0-rc.43

### Minor Changes

- [#519](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/519) [`7c06b48`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7c06b48c00ab8a9d4ca4a216eb084c1d4e698089) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - App permission catalog. Each app publishes what it accepts from the other apps when its web server starts. authkit-client's `service.catalog` controls the source:
  - `authz.permissionCatalog()` by default, when `@adonis-agora/authz` is in the app;
  - a function of your own;
  - `false`, to publish nothing.
  
  The app sends it to `PUT /api/apps/catalog` with its service tenant's id and secret. The server stores it in `auth_app_catalog`, and the CSRF helper exempts that path. The console's "Apps it can call" offers the apps and their capabilities. The catalogs are also listed by `node ace authkit:apps` and by the Admin API at `GET /apps/catalog`.

## 1.0.0-rc.42

### Patch Changes

- [#518](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/518) [`b976fb1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b976fb1a0574079230e3cf5d02e7af8d27733e6a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console: creatable comboboxes keep the typed text when you leave the field, and server-side suggestions no longer wipe what you are typing.

## 1.0.0-rc.41

### Patch Changes

- [#517](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/517) [`131f5c7`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/131f5c796bffaa1887589b9de1c8ff1ce537bee1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console: fields with autocomplete (kit `ComboSelect`/`ComboMultiSelect`). Org member and invitation roles offer the org's roles (`organizations_policy.roles`, org then global, else the defaults) and still accept a typed role; editing a member's role is no longer a free text box. Settings `list` fields are chips with autocomplete (the social 2FA "required roles" list suggests the roles catalog), and a `select` with more than six options gets autocomplete. The Audit page filters by several event types at once (`?type=a,b`), listing every type the server emits.

## 1.0.0-rc.40

### Patch Changes

- [#514](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/514) [`a4db39f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/a4db39fc94f91daf693ca20cf431aa740199110e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console ⌘K: arrow keys now visibly move the selection. The highlighted item was styled with a bare `data-selected:` (cmdk marks every item `true` or `false`) and with the dialog's own surface color, so moving looked like nothing happened.

## 1.0.0-rc.39

### Patch Changes

- [#513](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/513) [`edb6ba5`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/edb6ba51ec9865fc92091b6fb0d2b47d7b9ce011) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Clients, the same on every surface:
  
  - `serviceTenants.resources[x].capabilities` declares the capabilities a control plane checks. The console's capabilities field becomes a picker over them (any other value can still be typed), and "Apps it can call" becomes one row per app with that app's capabilities.
  - Allowed scopes: the console and the Admin API now set them (`scopes`, `null` lifts the restriction); the client shows them as `scope`.
  - The console no longer offers the `implicit` grant (the server refuses it) and offers token-exchange.
  - Admin API: `POST /clients/:id/revoke` (disable + cut grants and tokens), like the console and the CLI.
  - CLI: `authkit:client disable` / `enable`, `--logo-uri` and `--backchannel-logout-session-required`.

## 1.0.0-rc.38

### Patch Changes

- [#512](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/512) [`16afcc0`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/16afcc0fe9d945e58dedbb43d32c153d5d9929de) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `authkit:client update` now edits a service tenant, like the console and the Admin API: `--add-capability` / `--remove-capability` change one capability and keep the rest, `--capability` replaces the list, `--environment` sets it (`--environment=` clears it) and `--partition` changes it. The secret is kept, so the apps that already use it keep working.

## 1.0.0-rc.37

### Minor Changes

- [#511](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/511) [`e63afe9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e63afe9300c26f67454ba479653ce4f2652173f2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console's Sessions page pages by cursor, most recent activity first, and the overview no longer counts the whole audit trail.
  
  - `GET {prefix}/api/sessions?first=&after=` (no `filter[accountId]`) answers `{ data, meta: { nextCursor, prevCursor, hasNext, hasPrev }, supported, truncated, grants }`. On the database adapter each page is one seek on `(expires_at, id)` through the new optional adapter method `listRecent({ limit, after })`, with no total and nothing else loaded. Without `listRecent` (Redis), or with a search, the page walks the bounded listing by position. `page`/`size` keep the offset envelope.
  - `AdminSessionsService.listRecentSessions` / `canListRecent`. `listAllSessions` now keeps the 500 most recent logins when it truncates, instead of the first 500 by id.
  - `authkit-react`: `client.admin.sessions.listRecent({ first, after, search })` and `useRecentSessionsQueryOptions`. The console's Sessions page uses them, keeps the walked cursors in the URL (`?after=…`) and no longer shows a session total.
  - `GET {prefix}/api/overview` and the `authkit_get_overview` dev tool count audit events up to 1,000 through the new optional sink method `countUpTo`. Past that, `auditTotal` is `1000` and `auditTotalCapped` is `true` (shown as "1,000+"). A sink without `countUpTo` reports `null` instead of running a full `COUNT(*)`. The Lucid sink implements it.
  - New opt-in migration `add_authkit_session_list_index` (published by `configure`), plus `createAuthkitSessionListIndex` / `dropAuthkitSessionListIndex`. It indexes `authkit_oidc_payloads` on `(model_name, expires_at, id)`, built `CONCURRENTLY` on Postgres. Run it once on existing installs (see Admin console → Sessions & revocation).

## 1.0.0-rc.36

### Patch Changes

- [#510](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/510) [`3e66f10`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3e66f1008d59c6aaa23a8d4fe888b6bdcbadbfae) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The keystore and the TOTP encrypter now get the app's `encryption` service from the booted app the provider captured, instead of importing `@adonisjs/core/services/encryption`. When it can't be loaded, the keystore error now carries the real cause (`AuthKit keystore: serviço de encryption (APP_KEY) indisponível: <cause>`, with `error.cause`) instead of only "indisponível", and a failed load is no longer kept for the life of the process.

## 1.0.0-rc.35

### Minor Changes

- [#507](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/507) [`4b676e8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4b676e807574e306d694802c1a92b595187e33f1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Control-plane discovery: apps find where each Agora control plane lives from the IdP instead of one URL env var per control plane.
  
  - `serviceTenants.resources[*].url` in `config/authkit.ts` (absolute `https`, `http` only on localhost, no credentials or fragment) is published in the discovery document as `agora_control_planes` (resource indicator → URL), so a token's audience and the control plane's location live in one table.
  - authkit-client: `discoverControlPlane({ issuer, resource })` returns the URL, and `controlPlaneUrl({ issuer, resource })` is its lazy form for config files (`() => Promise<string>` with `peek()` and `refresh()`). The discovery document is cached per issuer; a resource missing from it triggers one refetch (at most every 10 s) before `ControlPlaneNotFoundError` (`E_CONTROL_PLANE_NOT_FOUND`). `discoverEndpoints()` also returns the map as `controlPlanes`.

## 1.0.0-rc.34

### Minor Changes

- [#506](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/506) [`dee39e2`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dee39e24773bf71b60b869ecf7dd48b4174634e3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - New `onAccountCreated` config hook, called once for every account the IdP creates: sign-up (password, or passwordless by link or code), a social sign-in that creates the account, the admin console / Admin API / dev tools, and `authkit:users:import`. It receives `{ account, source, provider?, client?, actorId? }`, runs after the account is final and before the flow continues, and never fires when a sign-in reuses an existing account. A throwing hook is logged and does not undo the account or break the flow.

## 1.0.0-rc.33

### Minor Changes

- [#505](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/505) [`429a36f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/429a36f25cbd3ef0d8dfd25a42e037df812221f4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Mail hooks now say which app the email is for. `onMagicLink`, `onEmailVerification`, `onOtpUnlock`, `onNewLogin` and `onNewDeviceLogin` receive an optional `client: { clientId, appName? }` when the flow belongs to an OIDC client (`appName` from `branding.clients[clientId].appName`, else the client's `client_name`). The default emails use `branding.clients[clientId]` for the brand name and accent when the client has one, falling back to `branding.default`. Hooks that ignore the field keep working.

## 1.0.0-rc.32

### Minor Changes

- [#503](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/503) [`017a301`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/017a301f4c6a16a890dbd6de2bdec15806ba825f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `registerOidcClient` now mounts everything a relying party needs so identity stays on the identity server: `GET {prefix}/signup` (same flow as login, with the standard `prompt=create`) and redirects to the issuer's pages, keeping the rest of the path and the query string — `/account` and `/account/*`, `{prefix}/forgot-password`, `{prefix}/reset-password[/*]`, `{prefix}/admin[/*]`. The targets come from the issuer's discovery (`authkit_*_uri`), falling back to the authkit-server defaults on the issuer origin; redirects never leave that origin. When authkit-server runs in the same app the redirects are not mounted. New `oidcClientRoutes(options)` exports the same handlers (`login`, `signup`, `callback`, `logout`, `backchannelLogout`, `account`, `forgotPassword`, `resetPassword`, `admin`) for apps that mount routes themselves.
  
  authkit-server honours `prompt=create`: with no IdP session the interaction opens on the sign-up screen (login screen when public sign-up is closed), and discovery advertises it in `prompt_values_supported`. Discovery also publishes `authkit_account_uri`, `authkit_account_home_uri`, `authkit_admin_uri` (when the admin console is mounted and enabled), `authkit_forgot_password_uri` and `authkit_reset_password_uri`.

## 1.0.0-rc.31

### Minor Changes

- [#502](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/502) [`4c91361`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c91361fe209ee76e1cc4a0a3189568f6d4c0558) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Read-only keystore: `jwks: { source: 'managed', store, readOnly: true }` lets a second authkit-server serve the same identity (same keystore, same `auth_settings`) under another issuer while only the first one writes the keys. A read-only instance never runs the scheduled rotation and picks up the writer's rotations through the reload poll. Rotate, generate, retire and reseal throw `KeystoreReadOnlyError` (`E_KEYSTORE_READ_ONLY`): `authkit:key generate|rotate|retire` and `authkit:crypto:reseal` exit 1 (their `--dry-run` still works), the Admin API and the console answer `409 keystore_read_only`, and the console's Keys page hides those actions (`GET /keys` returns `readOnly: true`). The `key_rotation` setting reads but can't be changed there (`409 keystore_read_only`). At boot it reads the keystore and fails with `KeystoreUnavailableError` (`E_KEYSTORE_UNAVAILABLE`) when it's missing or doesn't open: it never creates a key or a table. `agora:doctor` adds the **Keystore read-only** check. `authkit:settings:unset` now exits 1 when it refuses a locked key (it used to print the refusal and exit 0, and for a key locked by `defineConfig` it reported "not set").

### Patch Changes

- Updated dependencies [[`4c91361`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4c91361fe209ee76e1cc4a0a3189568f6d4c0558)]:
  - @adonis-agora/authkit-core@1.0.0-rc.4

## 1.0.0-rc.30

### Minor Changes

- [#501](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/501) [`b7ec894`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b7ec8944da9530978abc5e7790c45b285356702f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Calls between apps: a service tenant can be granted other apps. Each grant (`apps` on the client: app name → capabilities) lets it get JWT access tokens for `urn:agora:app:<name>`, with its own `partition` and the capabilities of that grant. Grant from the admin console ("Apps it can call"), the Admin API (`PUT`/`DELETE /clients/:id/apps/:app`, or `serviceTenant.apps` on create/update) or the CLI (`authkit:client create --app=billing=invoices:read`, `grant-app`, `revoke-app`). On by default with `serviceTenants` (`serviceTenants: {}` turns on only this); `serviceTenants.apps: false` turns it off, `apps.expiresIn` sets the token lifetime (default 300 s). `serviceTenants.resources` is now optional.

## 1.0.0-rc.29

### Patch Changes

- [#500](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/500) [`7bd2748`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7bd274895a0f86dad254195f4cf51bb5b6d7663e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - ⌘K now navigates: it lists every page of the console's sidebar and every other Agora console you can open ("Go to Workflows", found by "durable" too), matched case- and accent-insensitively, before the console's own commands and the cross-console search hits. ⌘K opens even without a search endpoint, and shows the pages and consoles before anything is typed.

## 1.0.0-rc.28

### Patch Changes

- [#499](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/499) [`1eb5621`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1eb5621ee9b620a1e492d984a6efa4d71050c50f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console's sign-in and sign-up charts are now drawn with the console kit's TanStack Charts components instead of Recharts (smaller bundle, same tooltip on hover, now also on keyboard focus). The console kit gains charts on TanStack Charts (`agora-kit/charts`: TimeSeriesChart, BarChart, Sparkline, DonutChart) with a themed tooltip on hover and keyboard focus.

## 1.0.0-rc.27

### Minor Changes

- [#498](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/498) [`295e266`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/295e2662b6d5a4e1cf00c80ca4a61b4d567bf2f4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Access tokens for MCP servers carry the user's roles (always) and email (with the `email` scope), so a
  console gated by role admits callers coming through MCP. MCP servers listed in `mcpClients.resources`
  (another process) now get JWT access tokens they verify from the JWKS; servers registered in-process
  with `registerOAuthResource` keep opaque tokens.

## 1.0.0-rc.26

### Minor Changes

- [#497](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/497) [`96374a5`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/96374a56acd328e8a4322104fb0ea4d73bba566c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Encryption at rest and webhook signatures through the Agora crypto kit (a verbatim copy at `src/crypto-kit/`, the same in every Agora lib), on top of Adonis' own encryption.
  
  **authkit-server**
  - The managed JWKS keystore and the TOTP secrets (`auth_mfa.totp_secret`) are sealed with the app's `encryption` service (`config/encryption.ts`), each bound to its use (`authkit:keystore`, `authkit:account-secrets`) and, for TOTP, to its account. Values written by earlier versions (the app's encryption, no purpose; keystore envelope `aes`) still open — no migration step. New writes use the kit's `agora:v1:` format (keystore envelope `agora`). An older AuthKit instance can't read a keystore rewritten by this version (e.g. after a rotation): upgrade every instance together.
  - New `crypto` option: `keys` (newest first: the first seals, all open), `encryption` (an Adonis encryption instance) or `kms` (envelope encryption).
  - `node ace authkit:crypto:reseal [--dry-run] [--all] [--json]` rewrites values sealed with an older key or in the old format (`--all`: every value, after rotating `config/encryption.ts`). Compare-and-swap writes; exit 1 when a value doesn't open.
  - `authkit.crypto` doctor check (`--deep`): warns on old-format or retired-key values, errors on values that don't open.
  - `AccountSecretEncrypter` may now be async and receives `{ accountId }`; `appKeyEncrypter()` is async (custom sync encrypters keep working).
  - Webhooks are signed with Ed25519 on every delivery: `x-authkit-signature-ed25519: agora:sig1:<kid>:<sig>`. The public keys are in the discovery document as `authkit_webhook_jwks`. The default key is derived from `APP_KEY`; `events.signing: { keys }` gives your own (private Ed25519 JWKs, newest first), `false` turns it off. The HMAC `x-authkit-signature` is still sent when `webhook.secret` is set.
  
  **authkit-client**
  - `registerAuthkitWebhook` / `authkitWebhookHandler` verify the Ed25519 signature with the issuer's discovery keys (`issuer`), or given keys (`jwks`): no shared secret needed. Unknown key ids refetch the discovery (at most every `refreshCooldownMs`, default 30 s). `secret` is now optional; with it, the HMAC header is accepted too. New export: `webhookKeys`.

## 1.0.0-rc.25

### Minor Changes

- [#496](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/496) [`3a6c135`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3a6c1350ff8bd7fd3b84360b8e500570cade3a8d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The in-process `authkitTenantVerifier` / `AuthkitTenantVerifier` now return the same shape as authkit-client's verifier: `{ partition, environment?, capabilities, clientId, expiresAt }` (was `{ tenant, capabilities?, environment? }`). `capabilities` is always an array (`[]` when the token has none). The exported types are renamed without alias: `VerifiedTenant` → `VerifiedTenantToken`, `TenantVerifierInput` → `TenantVerifierRequest` (which also takes an advisory `partition`). Needs `@adonis-agora/durable` 1.0.0-rc with the `partition` verifier contract.

## 1.0.0-rc.24

### Minor Changes

- [#495](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/495) [`4830805`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4830805039c3f0e978c403d3062275a892704eb7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Separate servers: every piece of an Agora deployment can run without authkit-server in its process.
  
  - `authkitTenantVerifier({ issuer, resource, environment? })` (authkit-client) verifies service-tenant tokens on any server against the issuer's discovered JWKS and returns `{ partition, environment?, capabilities, clientId, expiresAt }` or `null`. `authkitTenantToken` now takes the token endpoint only from discovery (no guessed path).
  - Service tenants get an optional `environment` (console, Admin API, SDK, `--environment`), emitted as the `environment` claim. Both verifiers take `environment` and, when it is set, accept only tokens claiming exactly that environment (fail closed); authkit-server's in-process verifier also returns `environment`. One service-tenant client gets tokens for every `urn:agora:*` resource declared.
  - `registerOidcClient` announces `POST /auth/logout` as `account.signOut` on the `agora.consoles` registry (skipped when authkit-server runs in the app), so every console shows a sign-out.
  - `Identity.actor` (`{ sub, email? }`) from the RFC 8693 `act` claim of an impersonated token (`deriveActor` in authkit-core).
  - Org labels: authkit-server serves `GET /api/orgs/labels?ids=` (first-party confidential clients, Basic auth) and emits `org_name` for the active org; authkit-client installs a cached `Context.setTenantLabeler` (`orgLabels` option, `authkitOrgLabels`).
  - Webhooks: the body carries `id` and `actorId`, `events.webhook` accepts a list; authkit-client's `registerAuthkitWebhook` / `authkitWebhookHandler` verify the HMAC, the `ts` window and the id, and re-emit on the diagnostics bus as `agora:authkit:<type>` with the in-process payload.
  - `identityFromAccessToken`, `bindAuthkitIdentity` and `bridgeAuthkitToken` put a verified authkit bearer token on `ctx.authkit`.

### Patch Changes

- Updated dependencies [[`4830805`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4830805039c3f0e978c403d3062275a892704eb7)]:
  - @adonis-agora/authkit-core@1.0.0-rc.3

## 1.0.0-rc.23

### Patch Changes

- [#494](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/494) [`356b71f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/356b71f81ffc47a19ed76c48a54c6881fb3be5c1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console sidebar matches the old authkit admin console exactly (Agora console kit): nav rows are 32px with no gap between them, section labels and the brand/switcher header use authkit's spacing, the footer role shows as sent (no forced uppercase), and the theme toggle sits left-aligned with a 13px icon next to a 26px sign-out button.

## 1.0.0-rc.22

### Patch Changes

- [#492](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/492) [`96148a9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/96148a91c7fc0efbc3a02f9c49fd23367e8a6e05) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Server: the `agora.consoles` registry accepts the `flags` and `cms` icon keys, so those consoles show their own tile instead of `generic`. Admin console: the console switcher shows the CMS console with its own orange tile and glyph, and the kit gains a 16px `DocumentIcon`; the collapsible nav section toggle has a test pinning its focus ring (Agora console kit round 3).

## 1.0.0-rc.21

### Patch Changes

- [#491](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/491) [`e342c1f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e342c1f8ff875a9d6539c5e4a882249534439946) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Console ⌘K shows its loading state: a spinner in the search box while a request is in flight, skeleton rows until the first answer, earlier hits kept but dimmed during a re-search, "Nothing found" only after an empty answer, and a quiet "didn't answer" line with Retry when the search fails. Synced with the shared console kit (DataTable `rowClassName`/`subRow`, ⌘K console-local `commands`, collapsible nav sections).

## 1.0.0-rc.20

### Minor Changes

- [#489](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/489) [`3c650b1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3c650b1fe176752ad68df7fc061fa8a6dc1a475a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - MCP client login is automatic. It is on whenever an MCP/OAuth resource is registered with AuthKit: the `@adonis-agora/agent` dev tools hub (`/mcp/agora`), `mcpClients.resources`, or an `oidcBearerGuard({ resource })`. The decision is made per request, so a resource registered after the provider is built counts on the next request. With no resource, `/oidc/reg` answers 403, the RFC 8414 metadata has no `registration_endpoint`, and a URL `client_id` is not resolved.
  
  **Breaking (rc):** the `mcp` option is removed, with no alias, and passing it fails at boot. Delete `mcp: true` from `config/authkit.ts`. `mcp: { resources, redirectUris }` becomes `mcpClients: { resources, redirectUris }`. `mcpClients: false` keeps MCP clients out. `mcpClients.metadataDocuments` (`false` or `{ allowHosts, ttl }`) and `mcpClients.dynamicRegistration: false` turn off one mechanism each.
  
  - **Client ID Metadata Documents.** A `client_id` that is an `https:` URL is fetched (SSRF-safe: private and reserved IPs blocked, no redirects, 5 KB, 5 s), validated (`client_id` matches the URL, public client, redirects within the MCP client policy) and cached within TTL bounds. No row is stored per client. When on, the metadata advertises `client_id_metadata_document_supported`. The safe fetch and the document cache moved here from `@adonis-agora/authkit-poppy` and are exported (`safeFetchJson`, `MetadataDocumentCache`, `isClientIdUrl`…).
  - **`mcp_clients` runtime setting** (`{ enabled: 'auto' | false, dynamicRegistration?, metadataDocuments? }`). It is set from the admin console's new **Settings → MCP client login** card, which shows the live state and the registered resources, links to the MCP clients, and requires sudo. It can also be set from the Admin API or `node ace authkit:settings:set mcp_clients '{"enabled":false}'`. Every change is audited as `mcp_clients.updated` (who, from → to). `mcpClients: false` locks it (423).
  - MCP clients (dynamically registered or by metadata document) are never first-party: no `roles` / `org_*` claims.
  - `agora:doctor` check `authkit.mcp-clients`, plus one boot log line when MCP client login turns on.
  - The console's Clients page gets a `dynamic` badge, a `?type=mcp` filter and a **Revoke** action (sudo): the client is disabled and its grants and tokens are cut in every account.
  - New ace commands. `authkit:client` (`list [--mcp]`, `create`, `show`, `update`, `rotate-secret`, `revoke`, `delete`) replaces `authkit:clients:create` (now `authkit:client create`). `authkit:key` (`list`, `generate` = a staged key, `rotate`, `retire <kid>`) replaces `authkit:keys:rotate` (now `authkit:key rotate`, where `--retire` is `--retire-old`). `authkit:purge` removes expired/consumed artifacts and unused dynamically registered clients (`--older-than`, `--dry-run`, per-kind flags). New audit events: `client.revoked`, `keys.generated`, `keys.retired`, `oidc.purged`.

## 1.0.0-rc.19

### Minor Changes

- [#488](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/488) [`4bb7e9c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4bb7e9c662f3f6bc7198f1c73201571f73af895c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `oidcBearerGuard({ resource })`: declare the protected resource an API guards (`'https://api.acme.com'`, `{ url }` or `{ path: '/api' }` on the issuer's origin, optional `name`). The 401 then carries `resource_metadata="<origin>/.well-known/oauth-protected-resource<path>"` (RFC 9728 §5.1) next to `error`/`scope`, AuthKit serves that metadata document (with `Access-Control-Allow-Origin: *`), the issuer accepts the resource as an RFC 8707 target even without `mcp`, and the token's `aud` must contain the resource. `mcp.resources` on the issuer's origin get their document too; paths a library serves itself (the agent's MCP) are left alone. Without `resource` nothing changes.

## 1.0.0-rc.18

### Minor Changes

- [#486](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/486) [`46e2f7e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/46e2f7e4e3306a971d943f3617f4855557f9f990) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The admin console is rebuilt on the Agora console kit: Tailwind 4, the kit's tokens and vendored shadcn components, with the same look as before. Sora and JetBrains Mono now ship inside the bundle (no Google Fonts request), the sidebar collapses to a drawer on phones, every page and data region has its own skeleton and error boundary, and the console switcher, Ctrl/Cmd-K search and sidebar footer are the kit's, shared with the other consoles.
  
  The admin shell's data block gains `viewer` (the signed-in admin) and `signOut` (`POST` to the account logout route with the CSRF token). When it mounts the account login screen, authkit also announces that sign-out on the `agora.consoles` registry (`account.signOut`), so durable, telescope and the other consoles show a working sign-out in their footer. Apps that sign out elsewhere can announce their own route first with the new `announceAgoraSignOut(app, '/logout')`.

## 1.0.0-rc.17

### Major Changes

- [#484](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/484) [`4a9eeb4`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4a9eeb46782e78ad06ad0c2955e49398ab21bc7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Lists use the `@adonis-agora/filter` wire format: `filter[field]=…`, `search`, `sort=-field`, then `page`/`size` or a cursor. A filter field, operator or sort a list does not support answers `400 { error: { code: 'invalid_list_query' } }`.
  
  `@adonis-agora/authkit-server`:
  
  - `GET {admin}/api/users` and Admin API `GET /users`: `?search&sort&page&size` (`sort` accepts `email` only) → `{ data, meta: { total, perPage, currentPage, lastPage, firstPage } }` (was `meta: { page, size, total }`).
  - `GET {admin}/api/clients` and `GET /clients`: page with `?search&sort&page&size` (`sort`: `clientId`, `clientName`) → `{ data, meta, canList }`.
  - `GET {admin}/api/orgs` and `GET /organizations`: page with `?search&sort&page&size` (`sort`: `name`, `slug`, `createdAt`, `memberCount`) → `{ data, meta }`.
  - `GET {admin}/api/audit` and `GET /audit`: newest first, by cursor. `?filter[type]` (one or more), `?filter[subject]`, `after` / `before` + `first` / `last` → `{ data, meta: { nextCursor, prevCursor, hasNext, hasPrev } }`. `?type`, `?subject`, `page` and `size` are gone.
  - `GET {admin}/api/sessions`: `?filter[accountId]&search&sort&page&size` (`sort`: `loginTs`, `email`; default `-loginTs`) → `{ data, meta, supported, truncated, grants }` (was `{ supported, truncated, sessions, grants }` with `?accountId`).
  - `GET {admin}/api/personal-agents/connections`: `filter[protocol]`, `filter[clientId]`, `filter[accountId]` (were flat `?protocol=`…) → `{ data, meta }` with the offset meta above.
  - `GET {admin}/api/overview`: `auditTotal` is `null` when the audit sink cannot count.
  - `AuditSink.list` pages by cursor: it takes `{ type?: string | string[], subject?, size?, after?, before? }` and returns `{ data, nextCursor, prevCursor, hasNext, hasPrev }` (newest first). New optional `AuditSink.count({ type?, subject? })`. `lucidAuditSink` implements both (keyset on `createdAt`, `id`). Custom sinks with `list` must follow the new shape.
  - The `authkit_list_audit` dev tool takes `cursor` (the previous result's `next`) instead of `page`, and no longer returns `total`.
  - The `authkit_get_overview` dev tool returns `auditTotal: null` when the audit sink cannot count.
  - Removed exports: `ListMeta`, `PaginatedResponse`, `parseListPage`, `parseListSize`. New exports: `listAccountsPage`, `listAuditPage`, `listClientsPage`, `listOrgsPage`, the list filter classes and `CountAuditParams`.
  - Depends on `@adonis-agora/filter`.
  
  `@adonis-agora/authkit-react`:
  
  - `client.admin.users.list({ search?, sort?, page?, size? })`, `clients.list(params?)`, `orgs.list(params?)` return `OffsetPage<T>` (`meta: { total, perPage, currentPage, lastPage, firstPage }`).
  - `client.admin.sessions.list({ accountId?, search?, sort?, page?, size? })` (was `list(accountId?)`) returns `AdminSessionListResult` (`data` instead of `sessions`).
  - `client.admin.audit.list({ type?, subject?, after?, before?, first?, last? })` returns `CursorPageResponse<AuditEventEntry>`; `page` / `size` are gone.
  - `useSessionsQueryOptions(params?)`, `useClientsQueryOptions(params?)` and `useOrgsQueryOptions(params?)` take the list params; `authkitKeys.admin.sessions/clients/orgs` take them too.
  - `ListMeta` is removed; `OffsetPage`, `OffsetPageMeta`, `CursorPageResponse`, `CursorPageMeta`, `AdminListParams`, `CursorListParams`, `AdminSessionListParams` and `AdminSessionListResult` are exported. `AdminOverview.auditTotal` is `number | null`.
  
  `@adonis-agora/authkit-sdk`:
  
  - `users.list`, `clients.list` and `organizations.list` take `{ search?, sort?, page?, size? }` and return `OffsetPage<T>` (`clients.list` adds `canList`).
  - `audit.list({ type?, subject?, after?, before?, first?, last? })` returns `CursorPageResponse<AuthkitAuditEvent>`.
  - `ListMeta` is removed; `OffsetPage`, `CursorPageResponse`, `OffsetListParams`, `CursorListParams`, `ListClientsParams` and `ListOrganizationsParams` are exported.

## 1.0.0-rc.16

### Patch Changes

- [#483](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/483) [`dcfbed1`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dcfbed164d3d79dae3f37ad70ad07b5450822887) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `authkit.server` service gains `bindBearerAccount(ctx, accountId)`. Code that verified an authkit access token outside `oidcBearerGuard` (for example `@adonis-agora/agent`'s dev MCP endpoint) calls it to put the caller on the request: `getAccountId(ctx)` and `realAccountId(ctx)` then return that account, and `impersonationState(ctx)` reports no impersonation. A console session on the same request still wins.

## 1.0.0-rc.15

### Patch Changes

- [#477](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/477) [`c17adde`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c17addeef2bbc80a1fea41ab5b6848b37fad7f24) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The `authkit:accounts:expire-scan --warn` inactivity warning now goes through the default mailer like every other built-in email: the `mail.onAccountExpirationWarning` hook still wins, otherwise it is sent in the host locale with the host branding (new `mail.account_expiration.*` messages, en + pt-BR) instead of a hardcoded English email.
  
  `branding` without `default` (or without `firstParty`) is now resolved once: the default brand falls back to `branding.company`, then `'AuthKit'`, the same precedence the mailer used. Screens without a known client (session expired, throttled, login/consent for an unlisted client) now show the company name and a theme accent instead of the generic fallback, and a missing `firstParty` no longer crashes the consent check. `BrandingConfigInput` makes both fields optional in `defineConfig`.

## 1.0.0-rc.14

### Patch Changes

- [#476](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/476) [`b9f9119`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b9f9119a4a030b1fb03befd73d018abd88e8bf6c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Default emails (new login / new device alerts, password reset, verification, magic link, sudo link, OTP unlock, email change, security notices, org invitations, `sendAuthkitCodeEmail`) now always use the host's `i18n.locale` and `branding`. They used to read the config through `ctx.containerResolver.app`, which a real request's container resolver does not have, so they silently fell back to English and the "AuthKit" brand. The mailer now uses the resolved config the caller already has, or resolves the `authkit.server` binding, and logs a warning once when it cannot find the config. The header falls back to `branding.company` when `branding.default` is absent.

## 1.0.0-rc.13

### Patch Changes

- [#475](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/475) [`2ebb953`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/2ebb953d1d96eb128febc7cc0c3e6f55a6000cc2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `agora:doctor`'s `authkit.shield` check now reads the app's `config/shield.ts` and only warns when shield's CSRF check would really reject one of authkit's server-to-server POST endpoints (`{mountPath}/token`, `/token/introspection`, `/token/revocation`, `/authkit/pat/introspect`, and the personal-agent OAuth endpoints when enabled). It mirrors shield: CSRF off or a `methods` list without POST passes, an empty `methods` checks every method, and `exceptRoutes` may be a function (probed with a token-less POST) or a route-pattern array. `authkitCsrfExceptions` now matches the pathname anchored (`/oidc` or `/oidc/...`) instead of a substring, so `/admin/oidc/x`, `/oidc-clients` or `?next=/oidc` are no longer exempted.

## 1.0.0-rc.12

### Minor Changes

- [#474](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/474) [`df9e49d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/df9e49d7817c03a7cce4cac1df709c7788d6307c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - AuthKit's tables can live in their own database schema: `schema: { name: 'auth' }` in `defineConfig` puts every table AuthKit owns in `auth` (`"auth"."auth_settings"`) while the app stays in `public`. The schema is written into every statement, so it works on any connection and inside the app's own transaction, with no `searchPath` (which leaks across clients behind PgBouncer in transaction mode).
  
  - The boot creates the schema (`CREATE SCHEMA IF NOT EXISTS`; MySQL: `CREATE DATABASE IF NOT EXISTS`) when `autoManage` is on, and fails with a message naming the schema and the grant when the role cannot create it. `ensureAuthkitSchema(db, { schema })` does the same from a migration.
  - Covers the OIDC adapter table (`adapters.database({ schema })` overrides), the Lucid keystore (`jwks.store: { driver: 'lucid', schema }` overrides), the account store's tables (MFA, password history, organizations), runtime settings, session revocations, the personal-agent tables and agent extensions (`PersonalAgentHost.table(name)`, `AuthkitTable.create(table, { table })`, `ensureAuthkitTables(db, tables, { schema })`; Poppy uses them and `ensurePoppySchema(db, { schema })`).
  - authkit-client: `lucidRevocationStore({ schema })`.
  - SQLite with `schema.name` fails the boot instead of ignoring the option.
  - `agora:doctor` gains `authkit.db-schema`: the schema exists, the tables are in it, the connection can write there. Silent without `schema.name`.
  - The key-rotation lock key includes the schema, so two installs in two schemas of one database do not share it.
  
  Without `schema.name` nothing changes.

### Patch Changes

- Updated dependencies [[`df9e49d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/df9e49d7817c03a7cce4cac1df709c7788d6307c)]:
  - @adonis-agora/authkit-core@1.0.0-rc.2

## 1.0.0-rc.11

### Patch Changes

- [#473](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/473) [`427c4a3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/427c4a301907dc78d8e7c5405d4e73e29b8a2be4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Every table AuthKit owns now uses one Lucid connection: `schema.connection` (default: the primary connection). Before, some of them followed other connections, so with the account model on a named connection the boot created a table on one connection and the code read it on another:
  
  - `auth_settings` (runtime settings, the settings CLI, `authkit:expire-scan`, the SDK's embedded driver) followed the account model's connection.
  - `auth_mfa` and `auth_password_history` used the account model's connection.
  - The built-in organization models had no connection, so they always used the primary one.
  - `adapters.database()` and the `lucid` keystore without their own `connection` used the primary connection.
  
  They all use `schema.connection` now; `adapters.database({ connection })` and `jwks.store: { driver: 'lucid', connection }` still win when set. The app's account table stays on the account model's connection, and the boot adds the `login_methods` column there. If your app had `schema.connection` unset and the account model on a named connection, those tables move to the primary connection: set `schema.connection` to the connection where they already are.

## 1.0.0-rc.10

### Minor Changes

- [#471](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/471) [`66ccc36`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/66ccc365dbbd7d9d5bf22dba7aad196aff9f5d4b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Account console extensions from another app. An app that signs in through an authkit IdP can now add pages to the IdP's account console:
  
  - authkit-client binds the same `authkit.accountExtensions` registry, so packages register their pages the same way in both setups. With `accountConsole: { remote: true }` the app serves them at `/.well-known/agora-account-extensions` (mounted by `registerOidcClient`, or `registerAccountExtensionsEndpoint(router)`), only to requests the IdP signed for its client id with the scope `authkit:account-extensions`. `accountConsole.subject` maps the IdP account to the app's user.
  - authkit-server: `accountConsole.remote: [{ clientId, url }]` lists those apps; their pages show in the console next to the in-process ones, with the same sign-in, sudo, confirmation, rate limit and audit rules.
  - The contract types and validation now live in authkit-core (still exported from `@adonis-agora/authkit-server/account-extension`).

### Patch Changes

- Updated dependencies [[`66ccc36`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/66ccc365dbbd7d9d5bf22dba7aad196aff9f5d4b)]:
  - @adonis-agora/authkit-core@1.0.0-rc.1

## 1.0.0-rc.9

### Minor Changes

- [#470](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/470) [`d8ee87a`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d8ee87abd875e8c141cde051023f1035d8274513) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Account console extensions: other packages (and your app) can add pages to `/account/*`.
  
  - New subpath `@adonis-agora/authkit-server/account-extension` with the stable contract (`AccountExtension`, blocks, actions) and the `authkit.accountExtensions` registry binding. Contributors register from their provider's `boot()`; AuthKit renders the pages (Edge or your Inertia page) behind the account sign-in, with CSRF, sudo for sensitive actions, a per-account rate limit, and audit of external redirects.
  - Blocks: `notice`, `keyValue`, `list`, `table`, `meter`, `actions`, `link`, `toolPreview` (approve/reject previews) and `component` (a provider's card fields, scripts loaded with the response's CSP nonce, with a link fallback).
  - `accountConsole` in `config/authkit.ts`: one `subject(account, { activeOrg, tenant })` mapping shared by every extension, host overrides to disable, rename or reorder pages, and `loadTimeoutMs`.
  - The account screens share one navigation (`accountNav`) that lists the mounted screens and the extension pages; `AuthHostRouteMap.account.extensions` lists the pages.
  - JSON API: `GET {prefix}/api/extensions`, `GET {prefix}/api/x/:pageId`, `POST {prefix}/api/x/:pageId/actions/:action`.
  - authkit-react: `<AccountExtensionPage>`, `useAccountExtensions()`, the page/action query options and `client.account.extensions.*`.

## 1.0.0-rc.8

### Minor Changes

- [#467](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/467) [`65dea93`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/65dea936568e24a450f64834cae8d1e5885dde57) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: switch between the `@adonis-agora` consoles. The admin console registers itself in the shared `agora.consoles` registry (title "Identity"); the sidebar brand becomes a menu of the other consoles the viewer may open, the Overview page shows them as a "Consoles" grid, and Ctrl/Cmd-K searches users and organizations plus every other console the viewer may open. New routes `GET {prefix}/api/consoles` and `GET {prefix}/api/consoles/search?q=`. `registerAgoraConsole` is exported for consoles you mount yourself, and `isAgoraProbe(ctx)` tells an auditing `authorize` that another console is only checking access (the structural `ctx.agoraProbe` marker). Nothing to configure.

## 1.0.0-rc.7

### Minor Changes

- [#465](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/465) [`6bd9575`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/6bd95759752c0fac14a061875abebb38c0e238b7) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The active organization is published as the request's tenant in `@adonis-agora/context`: `Context.tenant()` returns `{ id, kind: 'organization', source: 'authkit', slug, role }` (and `tenantId` as before). New client option `tenancy`: `eager` resolves the session at request start (default on when `config/context.ts` enables tenancy and the resolver is `jwt`), `personal` makes the user the tenant when there is no active organization (off by default), and `resolve` maps the session to your own (optionally nested) tenants. A tenant the app sets itself with `Context.setTenant` is never overwritten. authkit-server ships `authkitTenantLabels()`, a label resolver for `config/context.ts` → `tenancy.label` that shows organization names in the consoles, and account stores gain the optional `findOrgsByIds` (implemented by the Lucid store).

## 1.0.0-rc.6

### Minor Changes

- [#464](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/464) [`3250c35`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/3250c35eee328e8e3780df32001323be45fe1bae) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Developer tools over MCP. When the app runs `@adonis-agora/agent`'s dev tools endpoint (`/mcp/agora`), the admin console's data is served there with no config: `authkit_get_overview`, `authkit_list_users`, `authkit_get_user`, `authkit_list_user_sessions`, `authkit_list_user_grants`, `authkit_list_orgs`, `authkit_get_org`, `authkit_list_clients`, `authkit_list_audit`, and the destructive actions `authkit_revoke_user_sessions` and `authkit_disable_user` (hidden until the endpoint allows actions; audited with `mcp:<caller>` as actor). Access follows `admin.authorize`; when it allows the MCP request, `admin.roles` is not checked. Without `admin.authorize`, production refuses and other environments need an AuthKit sign-in holding one of `admin.roles`.
  
  `@adonis-agora/authkit-poppy` offers the `agora:dev` scope when the app serves those dev tools (`devTools` option to force it on or off). The consent screen never ticks it for the person, and Mediated Sign-In can't grant it. The personal-agent consent screen supports opt-in scopes (`optIn`, `descriptionKey` on each scope of `agents/consent`).

## 1.0.0-rc.5

### Minor Changes

- [#463](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/463) [`e9f02d8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e9f02d8e6858f9ec8e5cdb2b77409fd0c31cb13d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `node ace agora:doctor`: one health check for every installed `@adonis-agora` lib. authkit registers its checks (every `authkit:doctor` finding under a stable id such as `authkit.issuer`, plus `authkit.signing-key-age`, `authkit.console-gate`, `authkit.peers` and `authkit.agora-siblings`). Flags: `--json`, `--strict`, `--deep`, `--lib`, `--only`, `--verbose`, `--no-boot`; exit `0` / `1` (error, or warning with `--strict`) / `2` (the doctor could not run). New `@adonis-agora/authkit-server/doctor` entry exports the checks for `--no-boot`. `authkit:doctor` is unchanged.

## 1.0.0-rc.4

### Patch Changes

- fix(deps): update dependency jose to v6.2.16 ([#454](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/454))

## 1.0.0-rc.3

### Minor Changes

- [#460](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/460) [`1858ee8`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1858ee837bb4edcf0578f86d224693ac9a86a495) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Service tenants: a client can act as one partition of another service, such as a durable control plane.
  
  - `serviceTenants: { resources: { 'urn:agora:durable': { expiresIn: 600 } } }` in `config/authkit.ts` declares the resources (RFC 8707) that issue service-tenant tokens: JWT access tokens (RFC 9068) with `aud` = the resource and the client's `partition` and `capabilities` as claims.
  - A service-tenant client is confidential, uses only `client_credentials` and has no redirect URIs. Create and edit it from the console (**Service tenant** kind), the Admin API and the SDKs (`serviceTenant: { partition, capabilities? }`), or `node ace authkit:clients:create --partition=acme --capability=reports`.
  - Any client can now be disabled and enabled again (console, `POST /clients/:id/disable|enable`, SDK `clients.disable/enable`): the token endpoint answers `invalid_client` from the next request on.
  - `authkitTenantVerifier()` (authkit-server) verifies those tokens against the local issuer and keys and returns `{ tenant, capabilities }`; `authkitTenantToken({ issuer, clientId, clientSecret, resource })` (authkit-client) fetches, caches and refreshes them on the tenant side. Both fit durable's `verifyTenant` and `tenant.token` as a function or a class, without depending on durable.
  - New audit events: `client.disabled`, `client.enabled`, `service_tenant.token_issued`.
  - Access-token verification (`oidcBearerGuard`, in-process and remote) now refuses a token whose `sub` is a client (a `client_credentials` token), so a service-tenant token never authenticates a user.

## 1.0.0-rc.2

### Major Changes

- [#456](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/456) [`9c12ef9`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/9c12ef9c1c49db9d54a7da6d241264499ad76e18) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy (the Personal Agent Protocol) moves out of `@adonis-agora/authkit-server` into the new `@adonis-agora/authkit-poppy` package, and authkit-server gains a stable extension surface for personal-agent protocols. See [Install `@adonis-agora/authkit-poppy` for Poppy](https://github.com/DavideCarvalho/adonis-agora-authkit/blob/main/apps/docs/content/docs/migrating-to-1-0.mdx#install-adonis-agoraauthkit-poppy-for-poppy).
  
  Breaking changes (`@adonis-agora/authkit-server`):
  
  - `personalAgents.poppy` is removed: install `@adonis-agora/authkit-poppy` and use `personalAgents: { extensions: [poppy({ ... })] }` with the same options. A config that still has `personalAgents.poppy` fails at boot. Routes, tables, tokens and sessions are unchanged, so no data migration is needed.
  - Every Poppy export (`PoppyConfigInput` and the other `Poppy*` types, `poppyEmailCodeSignIn`, `verifyPoppyRequest`, `poppyAuth`, `poppyOf`, `poppyWebSession`, `poppyWebSessionOf`, `installPoppySlots`, `POPPY_AUTHENTICATE_SLOT`, `POPPY_WEB_SESSION_KEY`, `PoppyError`, `verifyDpopProof`, `accessTokenHash`, `hmacNonceSource`, `databaseReplayStore`, `memoryReplayStore`, `redisReplayStore`, `safeFetchJson`, `isBlockedAddress`, `SafeFetchError`, `maskEmail`) now comes from `@adonis-agora/authkit-poppy`.
  - `mail.onPoppySignInCode` is removed: pass `sendCode` to `poppyEmailCodeSignIn()`.
  - `authkitCsrfExceptions` no longer takes `poppyPrefix`; extensions' endpoints are exempted from the config (`personalAgentExtensions: false` turns that off).
  - `ensureAuthkitSchema()` no longer creates the `auth_poppy_*` tables (the extension's tables are ensured at boot; `ensurePoppySchema()` for migrations).
  - Admin console API: an extension's `protocols` entry is `{ label, requireRegistration, hostResolver, allowHttpIdentifiers, identifierLabel, identifierPlaceholder }`.
  
  New, stable for 1.x: `personalAgents.extensions` and the types `PersonalAgentExtension`, `PersonalAgentExtensionDefinition`, `PersonalAgentExtensionContext`, `PersonalAgentRouteKit`, `PersonalAgentHost`, `PersonalAgentGrantLedger`, `PersonalAgentGrant`, `PersonalAgentRefreshToken`, `PersonalAgentAccessTokens`, `PersonalAgentProtocolRuntime`, `PersonalAgentGrantSummary`, `PersonalAgentConsoleSummary`, `ResolvedPersonalAgentExtension`, `AuthkitTable`; the functions `personalAgentExtensionRuntime`, `ensureAuthkitTables`, `sendAuthkitCodeEmail`, `signInAccountSession` and `signOutAccountSession`; and the `tables` option of `ensureAuthkitSchema`.
  
  Breaking changes (`@adonis-agora/authkit-react`):
  
  - `PersonalAgentProtocol` is `'pact'` or any extension id, and `PersonalAgentsOverview.protocols` has one entry per extension (`PersonalAgentExtensionOverview`) instead of a fixed `poppy` key. `AccountAgentGrant.protocol` uses `PersonalAgentProtocol`.

## 1.0.0-rc.1

### Major Changes

- [#451](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/451) [`1162aee`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1162aeeee00d4706b8515d89e37f93d172cec44a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The account and admin consoles now sign in through the IdP login by default.
  
  - `accountSession.acceptIdpSession` defaults to `true`. Without a console session, `/account/*` and the admin console send the visitor to the IdP login (`/auth/console/sso`) and come back with the console open; a user already signed in to an app opens them directly.
  - `/account/login` redirects to the IdP login. The password form stays at `/account/login?method=password` while password login is on.
  - The console's idle timeout now also ends the IdP session the console was opened from, like "Sign out" already did.
  - `accountSession: { acceptIdpSession: false }` with `authMethods: { password: false }` and no `accountLoginUrl` (passed to `registerAuthHost` or set in `routes`) now fails at boot when the routes are registered, since the consoles would have no way in. `authkit:doctor` warns about it, and when SSO is off.
  - The client id `authkit-console` is reserved for the consoles' internal client (`response_type=none`, never listed in the console) and cannot be registered.
  - New `admin.authorize`, the access check every `@adonis-agora` console takes: an inline function, an authorizer class (built through the container, so `@inject()` works) or a lazy import (`() => import('#policies/console_access')`). It runs after `admin.roles` (both must pass) on the shell and on every `{prefix}/api/*` route. An account without one of the roles still goes to `accountHome`.
  - **Breaking:** without `admin.authorize`, the admin console is open outside production and answers 403 to every request in production. The app logs `[@adonis-agora/authkit-server] console has no \`authorize\` configured: …` once at boot, and `authkit:doctor` warns. To keep letting every admin in, set `admin: { enabled: true, roles: ['ADMIN'], authorize: () => true }`.
  - An `authorize` denial answers 403 (an access-denied page, or `{ error: 'forbidden' }` for JSON); `reason: 'unauthenticated'` answers 401 (`{ error: 'unauthenticated' }`); `{ redirectTo }` redirects page navigations and answers 401 `{ error: 'unauthenticated', redirectTo }` to JSON calls; a thrown error is a 403.
  - New `authorizeByToken({ token })`: a `ConsoleAuthorize` that allows `Authorization: Bearer <token>` (timing-safe compare) and answers 401 otherwise. An empty token throws when the config loads.
  - The types `ConsoleAuthorize`, `ConsoleAuthorizer`, `ConsoleAuthorizerClass` and `ConsoleAuthorizeResult` are exported, next to `authorizeByToken`.

## 1.0.0-rc.0

### Major Changes

- [#436](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/436) [`c942fe3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c942fe30483346217c9c89112e13db0d4a65c647) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - AuthKit 1.0. See the [Migrating to 1.0](https://github.com/DavideCarvalho/adonis-agora-authkit/blob/main/apps/docs/content/docs/migrating-to-1-0.mdx) guide.
  
  Breaking changes (`@adonis-agora/authkit-server`):
  
  - `withMfa` is removed. MFA state lives in the lib-owned `auth_mfa` table, so drop the mixin from your `AuthUser` model's `compose(...)`.
  - `markSudo` is no longer exported. Grant sudo with `completeSudo(sudoContextFrom(ctx), methodId)`, which also writes the `sudo.confirmed` audit event, remembers the method and redirects to the validated `return_to`.
  - The email-change confirmation link is sent through `mail.onEmailChangeConfirm` only. Without it, AuthKit sends its built-in email; `onEmailVerification` no longer receives email-change confirmations.
  - The `clients` option of `defineConfig` is removed. Create clients in the admin console, through the Admin API or with `node ace authkit:clients:create` (new `--client-secret` flag keeps an existing secret). `buildImpersonationPanel(cfg, targetId, clients)` now requires `clients`, and the impersonation curl always shows the `<CLIENT_SECRET>` placeholder.
  - `inertiaRenderer({ prefix, views })`: `views` is required. Screens not listed render with the built-in Edge view. `AuthkitScreen` is now the exact union of the screens AuthKit renders (adds `throttled`, `agents/consent`, `agents/done`; no arbitrary strings), and every screen's props are exported: `AuthkitScreenProps['<view>']` plus named types (`LoginProps`, `SessionExpiredProps`, …). The controllers are checked against them. Hosts declare screens of their own by augmenting `AuthkitScreenProps` (`declare module '@adonis-agora/authkit-server'`).
  - The Admin API client body reads `grantTypes` only; the `grants` alias is gone (responses still return `grants`).
  - `lucidAccountStore` always mounts password history over the model's connection (`auth_password_history`).
  - `/account/orgs/json`, `/account/orgs/invitations/json` and `/account/orgs/:id/json` are removed; use `/account/api/orgs/*`.
  - `GET /account/api/apps` entries gain `name` and `logoUrl`.
  
  - The admin console reads its config from a `<script type="application/json" id="authkit-admin-config">` data block (CSP-safe) instead of an inline `window.__AUTHKIT__` script; the dev fallback is gone.
  - The admin client DTO returns `grantTypes` (was `grants`), plus `clientName` and `logoUri`, which the console and the Admin API can now set (`null` removes them, as it does `backchannelLogoutUri`). `GET {admin}/api/clients/:id` exists.
  - Anonymous JSON callers of the admin and account JSON APIs get `401` (and `403` without an admin role) instead of a redirect to the login page.
  - Fixes: the Redis adapter's `list()` honours the connection `keyPrefix` (sessions, apps and admin lists were empty); a password login posted without a password is an invalid-credentials answer, not a 500.
  
  Breaking changes (`@adonis-agora/authkit-core`):
  
  - `ClientConfig` and `ResolvedAuthServerConfig.clients` are removed.
  
  Breaking changes (`@adonis-agora/authkit-client`):
  
  - `@adonisjs/auth` is a required peer. `ctx.auth` is `@adonisjs/auth`, backed by the AuthKit session through `authkitClientGuard`; `ctx.authkit` (from `authkit_context_middleware`) carries the AuthKit-only data (identity, `hasGlobalRole`, active org, `toSharedProps`).
  - `authkit_middleware`, `auth_middleware` and `silent_auth_middleware` (and their subpaths) are removed: `ctx.auth` comes from `@adonisjs/auth`, and `middleware.auth()` / `silentAuth` are the `#middleware/auth_middleware` / `#middleware/silent_auth_middleware` files `node ace configure` publishes. `require_org_middleware` stays. `@adonis-agora/authkit-client/types` no longer declares `HttpContext.auth`; type `ctx.authkit.getUser()` through the `AuthkitUserType` interface.
  - `node ace configure @adonis-agora/authkit-client` installs `@adonisjs/auth` when missing (`--no-install` prints the command), writes `config/auth.ts` with `authkitClientGuard` + `sessionUserProvider` (`--model`, default `#models/user`; an existing file is left alone and the guard to add is printed), registers `@adonisjs/auth/auth_provider`, `initialize_auth_middleware` + `authkit_context_middleware`, and publishes the named `auth` / `silentAuth` middleware.
  - `authkitClientGuard` takes its user from `resolveUser` when one is configured (so `lucidMirror` provisions the row on first login, and what it loads is on `ctx.auth.user`, the same instance as `ctx.authkit.getUser()`), with the provider as the fallback.
  - New `authkitIdentityProvider()`: a user provider with no database; `ctx.auth.user` is the AuthKit `Identity`.
  - New `authkitClientGuard({ provider, resolver })` option: a per-guard resolver for API routes (bearer JWT, opaque, PAT).
  - `resolvers.jwt({ tokenSource: 'bearer' })` accepts `Authorization: DPoP <jwt>` with a valid `DPoP` proof for `cnf.jkt`-bound tokens, and refuses DPoP-bound tokens sent as `Bearer`.
  - `UnauthorizedAccessConstructor` is no longer exported, and `AuthkitClientGuard` no longer takes an exception class; it always throws `@adonisjs/auth`'s `E_UNAUTHORIZED_ACCESS`.
  
  Breaking changes (`@adonis-agora/authkit-sdk`):
  
  - `clients.*` return `grantTypes` (was `grants`), plus `clientName` and `logoUri`.
  
  Breaking changes (`@adonis-agora/authkit-react`):
  
  - `createAuthkitClient()` no longer reads `window.__AUTHKIT__`: pass `baseUrl` for `client.admin.*` and `csrfToken`.
  - Admin response types match the server: `users.remove` / `clients.remove` → `{ ok, deleted }`, `users.resetPassword` → `{ ok, email }`, `users.disable` / `enable` → the user, `SettingListResult.locked`; `AdminClient.grants` → `grantTypes` (+ `clientName`, `logoUri`); `UpdateUserInput` is `{ globalRoles? }`, `CreateUserInput` takes no `null`.
  - New: `client.account.agents.list()` / `revoke()`, `useAccountAgentsQueryOptions`, `useRevokeAccountAgentMutationOptions`.
  - Peers: `react` / `react-dom` `^19.0.0`, `@inertiajs/react` `^2.0.0 || ^3.0.0`.
  
  - `useProfile`, `useSessions`, `useAuthorizedApps`, `useOrganizations`, `useOrganization`, `useOrgInvitations`, `useSwitchOrganization` and their types are removed, with the `profile`, `sessions`, `apps`, `orgs` and `orgInvitations` keys of `endpoints`. Use the query options (`useMeQueryOptions`, `useAccountSessionsQueryOptions`, `useAppsQueryOptions`, `useAccountOrgsQueryOptions`, …).
  - `UserProfile`, `AuthorizedApps`, `OrganizationSwitcher` and `OrganizationProfile` need `QueryClientProvider` and `AuthkitClientProvider`.
  
  All packages:
  
  - `@adonis-agora/*` peer ranges accept 1.x and its release candidates (`<2.0.0 || >=1.0.0-rc.0 <2.0.0`): `durable`, `media`, `telescope` (authkit-server), `resilience` (authkit-client), `authkit-server` (authkit-sdk).
  - Node.js `>=24` is required (tested on 24 and 26).

### Patch Changes

- Updated dependencies [[`c942fe3`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c942fe30483346217c9c89112e13db0d4a65c647)]:
  - @adonis-agora/authkit-core@1.0.0-rc.0

## 0.90.2

### Patch Changes

- fix(deps): update dependency @simplewebauthn/server to v14.1.0 ([#444](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/444))

## 0.90.1

### Patch Changes

- fix(deps): update dependency jose to v6.2.15 ([#405](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/405))

## 0.90.0

### Minor Changes

- [#404](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/404) [`1208413`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/120841300b97182e1b287e744e8c84c2a7860e0d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `authkit.identities`: API pública para o host ligar uma conta a um provider (Google, GitHub, …) fora do login social, sem tocar no account store cru nem na tabela. `link()` faz o upsert na chave `(provider, providerUserId)`, mudando a identidade de conta se preciso, e devolve `previousAccountId`; `find`/`list`/`unlinkAll` completam. Store sem account linking: `supported === false` e os métodos lançam `ProviderIdentitiesUnsupportedError`.

## 0.89.0

### Minor Changes

- [#403](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/403) [`d1d375b`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d1d375bf23732861dc836b73120c31e7ebab8065) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - New `mail.onNewLogin` hook for the new-IP login alert, so a host can send that email in its own template the same way `onNewDeviceLogin` already allows for the new-device alert.
  
  It receives `{ account, ip, userAgent, timestamp }` and fires only when the IP was never seen for the account and `notifications.newLoginEmail` is on. Without the hook the bundled email goes out as before. `login.new_ip_notified` is audited either way, and an error thrown by the hook is logged without skipping the new-device alert that follows.

## 0.88.1

### Patch Changes

- fix(deps): update dependency jose to v6.2.14 ([#388](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/388))

## 0.88.0

### Minor Changes

- [#381](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/381) [`787ea9f`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/787ea9f644fc3499f08ad7bd8a0e9f8955095758) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Passwordless signup also sends a code when `login.otp` is on, so a person can finish in the same browser instead of opening the link in another one.
  
  The account still isn't created until the code or the link is confirmed. The code is bound to the interaction and the browser session, and a correct one leads to the same confirmation link. `mail.onMagicLink` now receives `code` with `kind: 'signup'`, and an e-mail that already has an account gets a login code too, so the response stays the same either way.

## 0.87.0

### Minor Changes

- [#380](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/380) [`2e1a39a`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/2e1a39a7fbd44807ac719ee80c09c7a618a11b63) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy: update to Personal Agent Protocol Draft 0.3, without compatibility with Draft 0.1 (experimental API).
  
  Sessions now come from the `Poppy-Session` header, a JWT signed with a delegated key, and account access is plain OAuth. Sign-in no longer knows the Session, and DPoP is optional. Discovery adds protected resource metadata and `protected_resources`, and scopes are defined by the app. Browsers join through a one-time code, and Mediated Sign-In is now an OAuth extension grant.
  
  Breaking: `POPPY_READ`/`POPPY_WRITE`, `broadScopes`, `sessionTokenTtl`/`accountTokenTtl` (now `accessTokenTtl`/`refreshTokenTtl`) and the `/poppy/sign-in` routes are gone; `signIn.mediated.scopes` and `poppyEmailCodeSignIn({ scopes })` are required; `www.` is no longer ignored in `organization.domain`; the authenticate slot returns `invalid_session` (400) and a code-less 401 instead of `sign_in_required`.

## 0.86.0

### Minor Changes

- [`9e8665d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/9e8665d3605706242ed15362f18767d31df94cfd) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Throttle no `/identifier` e escape hatch para o host cuidar das rotas do login.
  
  **Throttle nos passos anônimos do login.** `POST /auth/interaction/:uid/identifier` e
  `POST /auth/interaction/:uid/passkey/options` eram as duas rotas do fluxo sem rate-limit: o
  `/magic` (envio do e-mail) já tinha, os passos anteriores não. O fluxo é passwordless, então o risco não é força bruta nem enumeração (a resposta é
  uniforme) — é criação ilimitada de estado de interaction por um anônimo. Os dois agora
  consomem o bucket `login` (por IP), o mesmo do `magic`: um login normal gasta 2 a 3 dos 10
  pontos por minuto.
  
  **Rotas exportadas.** `registerAuthHost()` passou a devolver, no `AuthHostRouteMap`:
  
  - `routes`: handle do AdonisJS de cada rota do fluxo (`identifier`, `magic`, `consent`, …),
    para pendurar middleware depois do registro;
  - `urls`: o pattern de cada uma, e `interactionUrl(key, uid)` para a URL concreta;
  - `extraMiddleware`: opção para declarar middleware por rota (aplicado **depois** do
    throttle da lib), sem precisar de fork.
  
  ```ts
  registerAuthHost(router, {
    extraMiddleware: {
      identifier: [throttle({ limit: 5, window: '1 minute' })],
    },
  })
  ```
  
  Não é opção de política: não é travada pelo `defineConfig` e não substitui o limite
  padrão — soma-se a ele.

## 0.85.1

### Patch Changes

- [#371](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/371) [`380e058`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/380e0589a0c34cad2c7e05484b95a1b3516f9a36) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - The console's "Save roles" button returned 404. It calls `client.admin.users.update`, which sends `PATCH {console}/api/users/:id` with `{ globalRoles }`, and the console only had `PATCH /api/users/:id/roles`. That route now exists and goes through the same checks as `/roles`: 404, 409 when roles are managed outside authkit, last admin, self-demotion, and validation against the catalog.

## 0.85.0

### Minor Changes

- [#370](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/370) [`77362ee`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/77362ee015873271808a688c6010bf8553e4d39f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(settings): the social login second factor is a console setting, locked by the config file.
  
  `social.secondFactor` (0.83.0) only existed in `defineConfig`, unlike the other policies. It now follows the config-locks rule: declared in the file it wins and locks the setting; omitted, the new runtime setting `social_second_factor` decides, editable in the admin console (Settings → "Login social: 2º fator") and via the Admin API / `authkit:settings` CLI:
  
  - `policy`: `'enrolled'` (default) | `'required'` | `'never'`.
  - `requiredRoles`: roles that always require the factor, whatever the policy (e.g. `['ADMIN', 'COORDINATOR']`). Roles come from `resolveAccountRoles`, so they follow `resolveTokenRoles` (e.g. `@adonis-agora/authz`).
  
  Without the setting nothing changes (`'enrolled'`). The console's settings fields gain `select` and `list` types.

## 0.84.0

### Minor Changes

- [#369](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/369) [`431e9aa`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/431e9aa99fb1b28e4f0d9ceeac1f3d15f9f7106e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - "Last used" badge on the login screen. The server remembers, in a cookie on the device (`authkit_last_login`, httpOnly, no identity in it), the primary method the last login used — password, magic link, email code, passkey, a social provider or a custom method — and passes it as `lastUsedLoginMethod` to every `login` render. The built-in Edge screen marks the matching button; Inertia hosts use the new `<LastUsedBadge>` / `isLastUsedLoginMethod()` from authkit-react. It is per device on purpose: a per-account hint would tell anyone who types an email how that account signs in. Opt out with `login: { lastUsedMethod: false }`.
  
  Also fixes cookies written during the final login request being dropped: `interactionFinished` ends the raw response before AdonisJS flushes its headers, so `completeLogin` now relays pending `Set-Cookie` headers first. This affected the "trust this device" cookie set after a successful second factor.

## 0.83.0

### Minor Changes

- [#368](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/368) [`b7870c2`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b7870c2bbd0fbdc347b91eb585f70e76a7c27143) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(admin): roles are read-only in the console and the Admin API when they come from outside authkit.
  
  With `resolveTokenRoles` configured (roles kept in `@adonis-agora/authz` or the host's own table), `globalRoles` decides nothing, but the console and `PATCH /users/:id` still wrote to it and answered "saved". Now:
  
  - User DTOs (console and Admin API) carry `roles`: the effective roles from `resolveAccountRoles`, the same source as the `roles` claim. Without the hook it equals `globalRoles`. `globalRoles` keeps meaning the stored column.
  - Editing roles answers `409 roles_managed_externally` (console `PATCH /api/users/:id/roles`, Admin API `PATCH /users/:id` with `globalRoles`). Other fields stay editable.
  - The console shows the effective roles as read-only, with a note that the application manages them (`features.rolesManagedExternally` in the injected config).
  - `AdminUser.roles?: string[]` in `@adonis-agora/authkit-react`.
  
  Hosts without `resolveTokenRoles` keep editing `globalRoles` as before.

- [#367](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/367) [`7903c64`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7903c64b500377cfaf772c40674675d97d8419c4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(signup): passwordless signup no longer creates the account before the e-mail is confirmed.
  
  The signup POST used to create the account, then send the magic link. A failed send left an account behind, and anyone could create an account (and fire `account.created`) for someone else's e-mail. Now, for an e-mail without an account, the POST only sends a confirmation link carrying e-mail + name in a token encrypted with the app's APP_KEY (15 min, its own purpose). The account is created by the new `GET /auth/interaction/:uid/signup/confirm` when the owner opens the link, with `emailVerified: true`, and the login continues through the existing magic link flow (status, maintenance and second-factor gates). If the account already exists when the link is opened, the link is refused, which makes it single-use without database state. E-mails that already have an account still get a login magic link, and the response stays the same either way.
  
  `mail.onMagicLink` receives `kind: 'signup'` for the confirmation link; hosts that ignore it keep working. The `signup` audit event and `account.created` now fire on confirmation.
  
  Password signup: when the login right after creating the account fails, the new account is deleted (stores with `deleteAccount`), instead of leaving an "e-mail already registered" account nobody logged into.

- [#366](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/366) [`e235133`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e235133c00cc28a671b882e8fe21c33dec8ad03e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(social): social login now honors the account's second factor, and no longer links or creates accounts from an e-mail the provider reports as unverified.
  
  - The social callback used to call `completeLogin` right after the provider, so an account with TOTP or a passkey skipped it on "Continue with Google" while password, magic link and OTP went through `secondFactorGate`. When the account owes a factor, the callback now stores a one-shot pending login and redirects to the new `GET /auth/interaction/:uid/social/continue`, which runs the same gate (`amr: ['fed', ...]`).
  - New `social.secondFactor` option: `'enrolled'` (default: challenge when a factor is enrolled), `'required'` (always; accounts without a factor see the "set up MFA" screen) or `'never'` (previous behavior), or a function per account that receives `{ id, email, roles }`, where `roles` comes from `resolveTokenRoles` when configured (e.g. `@adonis-agora/authz`), else `account.globalRoles`.
  - When the provider reports `emailVerificationState: 'unverified'`, the callback no longer links the identity to an existing account by e-mail nor creates a new one. New accounts are created with `emailVerified` only when the provider confirmed the address (previously always `true`).
  
  Accounts without an enrolled factor log in exactly as before.

### Patch Changes

- [#366](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/366) [`e235133`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e235133c00cc28a671b882e8fe21c33dec8ad03e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(roles): every role gate reads the host's role authority. When `resolveTokenRoles` is configured (e.g. roles kept in `@adonis-agora/authz`), the `roles` claim and the admin console already used it, but other gates read `account.globalRoles` directly: the maintenance-mode admin bypass (an admin whose role lives in authz was locked out during maintenance), PAT introspection (`/authkit/pat/introspect`) and the Admin API `POST /tokens/verify` returned the stored column. They now go through `resolveAccountRoles`; opaque access-token introspection passes the token's `clientId` to the hook, as at mint time. Without the hook nothing changes.

## 0.82.3

### Patch Changes

- [#364](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/364) [`8b6dae4`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/8b6dae4dc88e0a3841c28f8feeba1de6c7020e49) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - perf(admin): list organizations in a bounded number of queries. The admin org list (`AdminOrgsService.listOrgs`, console + Admin REST API) used to walk every account and query its orgs and each org's members, so the query count grew with the account base. The Lucid store now answers it in 3 queries via a new optional `listAllOrgsWithMemberCount` store capability, returning exactly the same list in the same order; custom stores without it keep the previous path.

## 0.82.2

### Patch Changes

- [#363](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/363) [`5656057`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/5656057d3b2a701eea5515004fcd000086c38f25) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Load `@simplewebauthn/server` on the first passkey ceremony instead of at import time. Importing the package no longer evaluates it (~290 modules, ~4.5 MB of heap per process), which most processes — queue workers, ace commands, apps without passkeys — never need. The `webauthnCeremonies` override seam and every public export are unchanged.

## 0.82.1

### Patch Changes

- [#361](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/361) [`1b9c90c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1b9c90ced4356d2c754e850e307954455ddeeb3a) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Performance: fewer queries and round trips on several paths.
  
  - `listOrgsForAccount` (Lucid store) loads every org of the account in one query instead of one query per membership. It runs on the account orgs page, `GET /account/api/orgs`, the account export and the admin org list. The result and its order are unchanged.
  - With `acceptIdpSession`, the RP guard no longer renews the IdP session (an UPDATE plus a `Set-Cookie`) on every request. A linked session that was renewed with the current TTL less than 60 s ago is left as it is. The session lookup, the account checks and revocation still run on every request. A session that would outlive the current TTL is still renewed, which shortens it, and a restore always renews.
  - `RedisAdapter.consume` reads the payload and its TTL in one pipelined round trip instead of two.
  - `DatabaseAdapter.upsert` checks whether the row exists without reading its payload back.
- Updated dependencies [[`1b9c90c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/1b9c90ced4356d2c754e850e307954455ddeeb3a)]:
  - @adonis-agora/authkit-core@0.10.1

## 0.82.0

### Minor Changes

- [#349](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/349) [`5512d90`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/5512d907f1a1960f7387651616c2a12d25abfa14) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Per-account session operations no longer read the whole OIDC store. `authkit_oidc_payloads` gains an indexed `account_id` column and an `expires_at` index (added by `ensureAuthkitSchema`, which runs on boot with `schema.autoManage`; with `autoManage: false`, run `ensureAuthkitSchema` in a migration to get them). Each index is checked by name and created when missing, independently of the column, so a table whose `account_id` was added by hand still gets both; `ensureAuthkitSchema`'s report lists the indexes it created under `indexed`. The database adapter answers the new optional `listByAccount`/`listByGrantIds` adapter methods in SQL, so single-session login, the account sessions page and `revokeAll` read only the account's rows; rows written before the column existed are still found and get classified on read. Expired rows are pruned every 10 minutes. The Redis adapter reads each `SCAN` page with one `MGET`.
  
  The runtime-settings cache now actually caches across requests: the account and admin guards no longer query `auth_settings` on every request. Writes through any `RuntimeSettings` instance invalidate the shared cache.
  
  `lucidPatStore` writes a token's `lastUsedAt` at most once a minute instead of on every request.
  
  Fix: the database adapter now works on MySQL. It wrote and compared `expires_at` as an ISO-8601 string ending in `Z`, which MySQL rejects for `TIMESTAMP` columns ("Incorrect datetime value"), so every write failed. It now binds a `Date` (serialized by the driver in the database's own format) on every dialect except SQLite, which keeps the ISO text it already stores.
  
  Fix: `ensureAuthkitSchema` inside a host migration. It checked whether each table and column existed by selecting from it, and on Postgres a SELECT on a missing table (such as an absent account table) aborts the migration's transaction, so every later statement failed. Existence is now read from the catalog (`to_regclass`/`pg_attribute` on Postgres, `information_schema` on MySQL, `sqlite_master`/`pragma_table_info` on SQLite). It also accepts the migration's own client (`ensureAuthkitSchema(this.db)`, as documented), not only the `Database` manager.

## 0.81.3

### Patch Changes

- [#326](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/326) [`e9c1987`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/e9c19871f238a1c9cef9dcf5918cc848a2352cf1) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Durable account-lifecycle runs are now attributed to `@adonis-agora/authkit-server` (`WorkflowRun.origin`), so the durable console's ORIGIN facet separates them from the app's own runs. `enqueueAccountDeletion` / `enqueueAccountExport` stamp the origin at start, and `defineAccountDeletionWorkflow` / `defineAccountExportWorkflow` now also return `options: { origin }` to pass as the fourth `engine.register` argument. Engines older than `@adonis-agora/durable` 0.36 ignore it.

## 0.81.2

### Patch Changes

- fix(deps): update dependency jose to v6.2.13 ([#323](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/323))

## 0.81.1

### Patch Changes

- fix(deps): update dependency @simplewebauthn/server to v14.0.3 ([#305](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/305))

## 0.81.0

### Minor Changes

- [#269](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/269) [`b0ca480`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b0ca4802419aba93a9f913775f697cc4075cff88) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Drop Node 20, which reached end-of-life on 2026-04-30, and Node 22, which AdonisJS 7 does not support (it requires Node >=24): `engines.node` is now `>=24`. The supported Node lines are 24 and 26, and CI runs the test suite on each of them.

### Patch Changes

- Updated dependencies [[`b0ca480`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/b0ca4802419aba93a9f913775f697cc4075cff88)]:
  - @adonis-agora/authkit-core@0.10.0

## 0.80.2

### Patch Changes

- [#260](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/260) [`f374913`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/f37491386d6b7a5ce6874b8b3cd5740eceb05872) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `node ace configure @adonis-agora/authkit-server --ui=react` works again ([#194](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/194)). The React pages the preset publishes went through the stub template engine, which broke on the backticks of their template literals, and their `{{{ exports() }}}` frontmatter had been rewritten by the formatter into `{ exports() }`. The pages are now plain TSX copied byte for byte (a small `ui/react/page.stub` only sets the destination), and a new test runs the real `configure` hook against a scratch app for every preset.

## 0.80.1

### Patch Changes

- [#255](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/255) [`481051c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/481051c86c67b2bf5026f7a49028d260236667c9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Publish peer dependencies as ranges again (`^7.5.0` instead of `7.5.0`, etc.). A Renovate pinning pass had turned the peer catalogs into exact versions, so any upstream patch release (e.g. `@adonisjs/core` 7.5.1) fell outside the accepted peer range.

## 0.80.0

### Minor Changes

- [#250](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/250) [`c2188ab`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/c2188ab8422f731de7508cb0d549d7339cd4c084) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Poppy: `poppyEmailCodeSignIn()`, a ready-made Mediated Sign-In. The agent asks for the account's
  email, AuthKit emails a 6-digit code (new `mail.onPoppySignInCode` hook, or the default mailer with
  branding and en/pt-BR copy) and the agent submits it — no `verify` to write. No account
  enumeration (same answer for unknown, disabled, ineligible or rate-limited emails, email sent
  without awaiting), per-email hourly cap, `eligible` filter.

## 0.79.0

### Minor Changes

- [#247](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/247) [`eba2f4d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/eba2f4dc886cf9596a451539cff9ecce5bf6830c) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Admin console: a **Personal agents** page (PACT and Poppy). Lists every agent with its live
  connection count, lists and revokes connections across all accounts, and allows or blocks agents
  at runtime on top of `defineConfig` (lib-owned `auth_agent_registry` table). Blocking also revokes
  every connection and ends the agent's Poppy sessions. Writes need sudo and are audited.
  `@adonis-agora/authkit-react` gets the matching `client.admin.personalAgents.*` methods and query
  options.

## 0.78.0

### Minor Changes

- [#245](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/245) [`42f9b00`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/42f9b00b540a320ec3b3903f5d710c0f3b8c7eb4) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - **Experimental:** Personal Agent Protocol ("Poppy", Draft 0.1 — https://personalagentprotocol.org/docs/spec) as a second personal-agent protocol next to PACT, under `personalAgents.poppy`. The spec is a draft in development: this config and its exports (`verifyPoppyRequest`, `poppyAuth`, `poppyOf`, `poppyWebSession`, `verifyDpopProof`, the `@adonis-agora/poppy:*` global slots…) track it and WILL change, possibly in breaking ways outside semver majors, while the spec is a draft.
  
  - Discovery (`/.well-known/poppy.json`, per company domain) and RFC 8414 metadata with `poppy_domains`.
  - Agent identity by Client ID Metadata Document (SSRF-safe fetch, cache, validation, registration/blocklist) and `private_key_jwt` with `jti` replay protection.
  - Sessions via the JWT bearer grant, opaque DPoP-bound Session Tokens (RFC 9449, nonces, replay store: database/memory/redis), Account Tokens as refresh tokens (reusing the personal-agent grants), scope/resource narrowing and the spec's error codes.
  - Direct (PKCE + RFC 9207 `iss`), Device (RFC 8628) and pluggable Mediated Sign-In (off by default).
  - Resource-server verification (`verifyPoppyRequest`/`poppyAuth`) with `invalid_token`/`sign_in_required`/`insufficient_scope`; MCP Bearer tokens minted as oidc-provider access tokens so the existing MCP integration accepts them.
  - Global slots for `@adonis-agora/agent`: `Symbol.for('@adonis-agora/poppy:authenticate')` (request authentication) and `Symbol.for('@adonis-agora/poppy:endpoints')` (conversation endpoint fallback for `poppy.json`).
  - Browser session endpoint (signed assertion → app session cookie, 303), `poppyWebSession()` to follow the session state, RFC 7009 revocation and disconnect from the account console.
  - `personalAgents.audience` is now optional when only Poppy is configured.

## 0.77.0

### Minor Changes

- [#242](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/242) [`7e22bc6`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7e22bc6d092aa8ad2d0d97c7463b8ab1f0a258a5) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Support host-defined primary login methods as dependency-injected classes or instances. Add beginCustomLogin, authenticateCustomLogin, and trusted completeCustomLogin APIs, preserving account policies, maintenance, MFA, audit and OIDC authentication method claims.
  
  Support verified phone identity in the Lucid account DTO and account deletion confirmation for accounts without email. Omit absent email claims and report actual email verification state.

- [#242](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/242) [`279d08c`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/279d08c297a66fe18b7fc2137f512602e1d13c96) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Support provider-neutral custom MFA classes or instances, explicit enrollment checks, distinct factor groups and policies requiring two or more factors. Extend shared login gates, protected challenge routes, Edge and generated React forms, while preserving native behavior when the extension is not configured.

- [#242](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/242) [`56bce87`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/56bce878bec9fc09bec7a6c5aad682ef36c2671f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Support opt-in same-host RP session restoration and rolling remembered-session renewal directly in AuthKit. Database and Redis adapters renew existing persistent sessions atomically without recreating expired or revoked records. RP logout revokes the signed IdP credential, and bridged console login preserves its IdP session association after synchronizing the host guard.

- [#242](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/242) [`688025b`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/688025bcd31305120adf595646af261bf78396d3) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Add extensible WhatsApp OTP delivery contracts, class/instance sender registration through whatsapp.sender, dependency-injected sender resolution, and native Meta Cloud API authentication template and Whatsmiau text adapters. Code generation, verification and account signup remain host-owned.

## 0.76.0

### Minor Changes

- [#240](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/240) [`d25b30a`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/d25b30a4a2fd5e68fbec23aa05c70703c3634a16) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `mcp: true` makes AuthKit the authorization server of your MCP servers, so `claude mcp add <url>` (and Claude, ChatGPT, VS Code, Cursor) signs users in with their own accounts and no app code:
  
  - Dynamic registration opens, restricted to the redirects of the known MCP clients (loopback, claude.ai/claude.com, ChatGPT, VS Code, Cursor); `mcp.redirectUris` adds more. A declared `dynamicRegistration` still wins.
  - Clients registered through `/reg` with the `refresh_token` grant get `offline_access` and `prompt=consent` on their authorize, so they stay connected. Static and console/CLI clients are untouched.
  - Tokens are bound to the MCP server (`resource`, RFC 8707) declared in `mcp.resources` or registered at runtime with `registerOAuthResource()`, which `@adonis-agora/agent`'s MCP server does on its own.
  - The RFC 8414 metadata is also served at the root path (`/.well-known/oauth-authorization-server/oidc`).
  
  The consent screen now names the client that asks (its registered `client_name`, escaped) instead of the IdP's own app name, and lists the scopes it asked for; the Connected apps page (and `GET /account/api/apps`, as `name`) shows clients by that name.

- [#239](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/239) [`dbfac1e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dbfac1e0fe60f448eba8b05056044fb18c67db7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Personal agents: assistentes de IA (ChatGPT, Meta AI, um agente próprio…) que falam com o app em nome de um usuário, com o PACT 1.0 (https://openpactprotocol.org) como protocolo embutido.
  
  Desligado por default; liga com `personalAgents` no `defineConfig`.
  
  - **Identidade do agente**: JWT assinado pela chave do agente e verificado pelo JWKS dele, sem segredo compartilhado (ES256/RS256, vida ≤ 300 s, 30 s de relógio, `aud` único). Os agentes vêm de uma lista estática, de uma função (registro no banco) ou, com `open: true`, de qualquer `iss` com OIDC discovery.
  - **Delegação** (`personalAgents.delegation`): device flow RFC 8628 em que o cliente OAuth é o agente. O usuário loga NESTE app e aprova os scopes do app em checkboxes que pode desmarcar. A tela recusa durante impersonation. O agente recebe um token assinado pelo keystore do IdP, preso ao agente e ao usuário do agente, com refresh rotativo. Aprovar de novo (step-up) soma scopes ao grant existente.
  - **Revogação imediata** no console de conta (`/account/apps`) e na JSON API (`/account/api/agents`). Apagar ou desabilitar a conta corta a delegação do mesmo jeito, assim como toda revogação total (sair de todas as sessões, reset de senha, revogação pelo admin) — o `RevokeResult` ganha `agentGrants`. Reusar um refresh token já gasto revoga o grant (RFC 9700). Auditoria: `agent.delegation_approved`, `agent.delegation_denied`, `agent.grant_revoked`.
  - **Tela de consentimento** protegida por CSRF, com rate limit por IP (bucket do OTP) e sem poder ser emoldurada (`X-Frame-Options: DENY`). Delegação com keystore sem chave ES256/RS256 falha no boot.
  - **Rotas do app**: `personalAgentAuth()` protege o endpoint que os agentes chamam e `personalAgentOf(ctx)` devolve o agente e a delegação. `personalAgentSecurity`, `personalAgentStepUp` e `personalAgentReceipt` geram o bloco do Agent Card, o metadata de step-up e o recibo assinado.
  - **Protocolo plugável** (`personalAgents.protocol`): o núcleo não depende do fio. `'pact'` é o default; o esquema de identidade do card se chama `platformJwt`, como na implementação de referência e na suíte de conformidade do PACT (o texto da spec diz `paJwt`; `pact({ identitySchemeName: 'paJwt' })` troca), e o `pactProtocol` exportado serve de modelo para um adapter próprio.
  - **Schema**: três tabelas novas da lib no `ensureAuthkitSchema`: `auth_agent_device_codes`, `auth_agent_grants` e `auth_agent_refresh_tokens`.
  - **CSRF**: `authkitCsrfExceptions` isenta `{prefix}/oauth/*` sozinho quando `personalAgents` está ligado. A opção nova `personalAgentsPrefix` sobrepõe isso; `false` desliga.

### Patch Changes

- [#239](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/239) [`dbfac1e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dbfac1e0fe60f448eba8b05056044fb18c67db7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - O config que não resolve no `boot()` do provider é tentado de novo no `booted`, em vez de ser descartado em silêncio.
  
  Num host com keystore criptografado, o `jwks` precisa do serviço de encryption, que pode ainda não estar pronto durante o boot dos providers. A resolução falhava, o catch engolia o erro, e nada derivado do config valia: os locks de settings, o stash que o `registerAuthHost` lê (`sudo.methods`, headless, personal agents) e o `config.routes`. Agora a resolução é refeita no `booted`, depois de todos os providers e antes do preload `start/routes.ts`. Se falhar de novo, vira um warning.

- [#239](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/239) [`dbfac1e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dbfac1e0fe60f448eba8b05056044fb18c67db7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Os redirects que a lib monta com query (`return_to` do login e do sudo, convite de organização) saíam quebrados em apps com `redirect.forwardQueryString: true`, o default do starter do AdonisJS.
  
  O `response.redirect(url)` colava a query da request atual no fim da URL que já tinha a dela: `/login?return_to=%2Fx%3Fa%3D1?a=1`. Agora esses redirects vão exatamente como a lib os monta (`redirect().clearQs().toPath(url)`). O argumento `forwardQueryString = false` do `redirect()` não bastava, porque não desliga o que vem do config.

- [#239](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/239) [`dbfac1e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/dbfac1e0fe60f448eba8b05056044fb18c67db7e) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - O redirect para o login (e para a confirmação de sudo) perdia a query string do `return_to` no AdonisJS 7.
  
  O código lia `request.parsedUrl.search`, que o AdonisJS 7 não tem mais (`parsedUrl` virou `{ pathname, query }`). Quem caía no login a partir de `/admin/users?page=3` voltava para `/admin/users`. Agora o destino vem de `request.url(true)`, a API que inclui a query.

## 0.75.0

### Minor Changes

- [#235](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/235) [`574d243`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/574d243bc88f3fd3663f8ab44a35df5867f9ebaa) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - A impersonation passa a valer também para o access token (app nativo), não só para a sessão do console.
  
  O token-exchange (RFC 8693) punha o ator (`act`) só no `id_token`. O ACCESS token trocado saía idêntico a um token do próprio alvo, então num resource server com `oidcBearerGuard` (ex.: app nativo) nenhuma regra "negado durante impersonation" funcionava: `impersonationState` e `realAccountId` só olhavam a sessão.
  
  - O access token trocado carrega `extra.act = { sub: <admin> }` (via `extraTokenClaims` do provider; sai no JWT e na introspecção). A resposta do token endpoint também traz `act`, o que finalmente preenche o `actSub` que o `startImpersonation` grava na sessão.
  - `VerifiedAccessToken.actor` expõe o ator (in-process, JWT e introspecção remota). O `oidcBearerGuard` grava a impersonation na request e recusa o token se a conta do ator não existe mais.
  - `impersonationState(ctx)` e `realAccountId(ctx)` entendem a impersonation pelo bearer (`source: 'bearer'`, `impersonatorId` = o admin, `expiresAt` = `exp` do token). Sessão de console logada continua mandando.
  - O token-exchange recusa: impersonation encadeada (token que já é de impersonation como `subject_token`) e impersonar a si mesmo.
  - Nova opção `admin.impersonateAdmins` (default `true`, back-compat): com `false`, alvo que também é admin vira `invalid_grant`.

## 0.74.0

### Minor Changes

- [#233](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/233) [`94644e6`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/94644e6b1d8d10e0fd3c4b57706cce46b70412cb) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Clientes nativos (RFC 8252) e guard de access token (`oidcBearerGuard`)
  
  **Clientes nativos.** Um client pode ser `applicationType: 'native'` (config estática,
  Admin API/console — select "Application Type" — e `node ace authkit:clients:create --native`).
  Antes todo client virava `application_type: 'web'` e o oidc-provider recusava redirect de app
  mobile. Um client nativo aceita redirect de esquema privado (`com.example.app:/oauth`), https
  "claimed" e loopback `http://127.0.0.1/…` com qualquer porta; é sempre público (sem secret,
  `tokenEndpointAuthMethod: 'none'`, sem `client_credentials`) e o PKCE continua obrigatório.
  O `AdminClientsService` valida a metadata pelo tipo antes de gravar (`ClientMetadataError`,
  422 `invalid_client_metadata` na API); client web continua só com http/https e o payload dele
  não muda. `offline_access` + rotação de refresh token valem igual para clients públicos
  (reusar um RT já rotacionado revoga o grant), e o consent é pulado para o client nativo
  listado em `branding.firstParty`, como para os web.
  
  **`oidcBearerGuard`.** Guard de `@adonisjs/auth` para APIs chamadas com
  `Authorization: Bearer <access token>` — app nativo, SPA, serviço. Verifica in-process contra
  o issuer embarcado (token opaco pelo adapter, JWT RFC 9068 pelo JWKS do provider) ou, com
  `remote`, como resource server (JWKS do issuer e introspecção RFC 7662 com client
  credentials). Aplica `scopes`/`audience`/`clientIds`, recusa token expirado, revogado,
  refresh token e sender-constrained, e responde `E_UNAUTHORIZED_ACCESS` (401 com
  `WWW-Authenticate: Bearer …`, nunca redirect). `authenticateAsClient` emite um token real
  (`loginAs` nos testes). Os verificadores também são exportados
  (`inProcessAccessTokenVerifier`, `remoteAccessTokenVerifier`).
  
  `getAccountId(ctx)` passa a devolver, quando não há conta na sessão, a conta que o
  `oidcBearerGuard` autenticou na request — basta pôr o guard em `auth.guards` e usar
  `middleware.auth({ guards: ['web', 'api'] })`, sem reescrever as chamadas. A sessão sempre
  ganha, e quem não usa o guard bearer não vê diferença. `realAccountId` segue a mesma regra;
  `hasAccountSession` continua olhando só a sessão.
  
  Guia novo: "Native apps (React Native / Expo)".

### Patch Changes

- Updated dependencies [[`94644e6`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/94644e6b1d8d10e0fd3c4b57706cce46b70412cb)]:
  - @adonis-agora/authkit-core@0.9.0

## 0.73.0

### Minor Changes

- [#231](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/231) [`244b9d2`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/244b9d29efe9ed1b4301ca9b1d34e0f05ae3590b) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - O login com segundo fator passa a emitir `amr` com o fator primário
  
  Quando o login passava pelo desafio do segundo fator, `mfaVerify` só passava acr/amr ao
  `completeLogin` no step-up. Fora dele o `id_token` saía **sem `amr` nenhum** (o relying
  party não tinha como saber que houve MFA), e o fator primário (senha `pwd` ou e-mail
  `email`) se perdia até no step-up, que emitia só `['mfa', <método>]`.
  
  O `secondFactorGate`, ponto de entrada comum dos quatro caminhos (senha, link mágico,
  código por e-mail, troca forçada de senha), passa a guardar o fator primário na sessão
  junto do accountId pendente. TOTP, recovery code e passkey como segundo fator completam
  com `amr: [primário, 'mfa', método]` (ex.: `['pwd', 'mfa', 'totp']`,
  `['email', 'mfa', 'webauthn']`). O step-up continua carimbando o `acr`. Passkey-first
  continua `['webauthn']`.
  
  Quem comparava `amr` do step-up por igualdade exata (`['mfa', 'totp']`) deve passar a
  checar pertinência (`amr.includes('mfa')`).

- [#230](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/230) [`4e424bf`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/4e424bf18f8c0cea30ae1352056b2017f661510d) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - O claim de organização passa a refletir a membership atual, e remover um membro revoga o acesso na hora
  
  O `org_id`/`org_slug`/`org_role` do token vinha do `activeOrg` gravado no `Grant` no
  consent, e o refresh o reemitia **sem perguntar se a conta ainda era membro** da org,
  nem se a org ainda existia. Com refresh token de 30 dias, quem era removido da equipe
  seguia recebendo token com o claim da org por até um mês — e um rebaixado seguia com
  o papel antigo.
  
  - **Emissão/refresh:** antes de emitir `org_*`, a lib confere no account store que a
    conta ainda é membro da org (`getOrgMembership`) e que a org existe (`findOrgById`).
    Se não for, o token sai **sem** claims de org. `org_role` é sempre o papel **atual**
    da membership e `org_slug` o slug atual — nunca o retrato do consent. O
    `resolveTokenRoles` recebe o `activeOrg` já conferido.
  - **Remoção:** sair da org, remover um membro (form `/account/orgs`, `/account/api/orgs`,
    console admin e Admin API) ou apagar a org revoga os grants que carregam aquela org
    para aquela conta (ou para todas, no `deleteOrg`), com os access/refresh tokens deles,
    e grava a revogação por `sub` para clients cookie-based. Grants de outras orgs e sem
    org ficam intactos. Novo método `AdminSessionsService.revokeOrgGrants(orgId, accountId?)`.
    O driver embedded do `@adonis-agora/authkit-sdk` (`organizations.delete`,
    `organizations.members.remove`) revoga do mesmo jeito.
  
  Mudança de comportamento: um store sem `findOrgById`/`getOrgMembership` não tem como
  conferir a membership, então deixa de emitir `org_*` (antes emitia o que viesse do
  cookie/grant). As rotas que gravam o cookie de org só existem com a capacidade.

## 0.72.0

### Minor Changes

- [#228](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/228) [`74b64d0`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/74b64d0f34c29f57ce2d2b74d828eaa14b7a6993) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - O segundo fator passa a valer no login por link mágico e por código de e-mail
  
  Só o login por senha passava pelo gate de MFA. O link mágico e o código por e-mail
  chamavam `completeLogin(..., { amr: ['email'] })` direto, então uma conta com TOTP
  confirmado ou passkey registrada entrava apresentando **só o e-mail** — quem tinha
  ligado o segundo fator achava ter endurecido a conta, e na prática o link continuava
  sendo uma porta de fator único.
  
  Os quatro caminhos de login (senha, link, código e troca forçada de senha) agora
  passam pelo mesmo `secondFactorGate`.
  
  No mesmo movimento, a decisão deixou de ser `mfa.enabled` e passou a ser "existe um
  fator que esta pessoa consegue apresentar agora?": TOTP confirmado ou ao menos uma
  passkey. `enabled` também liga ao registrar uma passkey e **não** desliga ao remover
  a última — pela regra antiga, quem registrava uma passkey e depois a removia, sem
  nunca ter enrolado TOTP, caía num desafio de código de 6 dígitos impossível de
  responder. `getMfaState` ganhou `totp?: boolean` para sustentar a distinção; stores
  que não reportam a chave caem no `enabled`, o comportamento de antes.
  
  A tela de desafio recebe `totpAvailable` e esconde o campo de código (e a seção de
  códigos de recuperação) quando a conta só tem passkey.
  
  **Quem usa MFA vai notar:** contas com segundo fator que antes entravam direto pelo
  link agora veem o desafio. É a correção, não uma regressão.

## 0.71.0

### Minor Changes

- [#226](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/226) [`35195ae`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/35195ae7b60a7c165c61ae5068c74f05937db254) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(authkit-server)!: a ponte de compatibilidade de e-mail sai; entra a migração `authkit:users:normalize-emails`
  
  **PASSO OBRIGATÓRIO DE UPGRADE.** Quem tem contas criadas antes da 0.69 precisa rodar
  `node ace authkit:users:normalize-emails --apply` ao subir esta versão. Sem isso, **toda
  conta gravada com o endereço mutilado (ou com maiúsculas) fica inalcançável** — e, por o
  login ser à prova de enumeração, sem nenhuma mensagem de erro para o dono dela.
  
  **O que saiu.** A ponte `login.legacyEmailFallback` (0.70), que no login tentava o endereço
  exatamente como digitado e a normalização legada do validator.js quando a forma normalizada
  não achava conta. Saíram com ela: a opção de config, `legacyNormalizeEmailIdentifier`,
  `resolveEmailIdentifier`, os tipos `EmailIdentifierLookup` e `ResolvedEmailIdentifier`, a
  segunda chave de sessão do login (`authkit_login_email_lookup`) e o `options.legacyFallback`
  de `importUsers`. Um `login: { legacyEmailFallback: ... }` no config vira uma chave
  desconhecida (ignorada) — apague-a. Fica **uma** normalização, `normalizeEmailIdentifier`
  (`trim` + `toLowerCase`), e a busca direta por ela.
  
  **O que entrou.** `authkit:users:normalize-emails`: varre as contas, calcula a forma
  normalizada e, por padrão, **só relata** — quantas mudariam, quais, e as **colisões** (duas
  contas que colapsam no mesmo endereço). Com `--apply` grava, **recusando-se a tocar em
  qualquer conta envolvida numa colisão** e listando-as para decisão humana: a migração nunca
  funde contas nem escolhe vencedor. Sai com código != 0 quando sobram colisões. A escrita
  usa a capacidade nova `AccountEmailRewriteCapability` (`rewriteAccountEmail`, presente no
  store Lucid; probe por `supportsAccountEmailRewrite`) — que não manda e-mail, não pede
  confirmação e **não mexe em `email_verified_at`**, porque a caixa postal é a mesma, só a
  grafia gravada muda. Store sem a capacidade: o relatório funciona e o `--apply` recusa.
  
  **Por quê.** A ponte eram ~120 linhas de compatibilidade, uma opção de config, uma segunda
  chave de sessão e uma chamada em cada ponto que resolve e-mail (login, cadastro, social,
  admin, import) para um problema que se resolve UMA vez, no banco. E ela cobrava caro no pior
  lugar: buscas extras a cada e-mail desconhecido no login, que é o caminho de ataque.
  
  **Anti-enumeração intacta** — na verdade, mais apertada: o passo de identificador agora não
  consulta o account store nenhuma vez (a ponte consultava), então não há nem diferença de
  tempo entre "achei" e "não achei". A tela continua mostrando o que a pessoa digitou e o
  passo 1 continua respondendo o mesmo redirect incondicional.

## 0.70.0

### Minor Changes

- [#223](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/223) [`6adae6d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/6adae6dff8cf9d81892a0377ee25395bf36b632f) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(authkit-server): escritas de organização e de segundo fator em JSON (`/account/api/*`)
  
  Um host que desenha as PRÓPRIAS telas de conta não tinha como criar org, convidar, trocar
  papel, remover membro, revogar/aceitar convite nem gerenciar TOTP/passkeys sem mandar o
  usuário ao console `/account/*`: essas operações só existiam como POST de formulário, com
  redirect. As leituras já eram JSON; faltava o outro lado.
  
  - **Orgs**: `POST /account/api/orgs`, `/orgs/deactivate`, `/orgs/invitations/:token/accept`,
    `/orgs/:id/{activate,leave,invitations}`, `DELETE /orgs/:id/invitations/:invId`,
    `PATCH|DELETE /orgs/:id/members/:accountId`. Mesmos guards do formulário (escopo por
    conta, owner/admin na org do path, catálogo de papéis, `owner` só por owner) e a MESMA
    política efetiva — o resolver saiu para `host/org_policy.ts`, compartilhado com o console.
  - **Segundo fator**: `POST /account/api/mfa/totp/{enroll,confirm,disable}`,
    `/mfa/recovery-codes` e a cerimônia de passkey em JSON
    (`/mfa/passkeys/{options,verify}`) — a clássica responde 302 e não cabe numa SPA. Mesmos
    gates de sudo do console; a recusa vira `403 sudo_required` em vez de um redirect.
    `requireSudo` passa a delegar a decisão ao novo `isSudoSatisfied`, que é o que o caminho
    JSON consome — uma política só, duas formas de recusar. O `confirm` leva o throttle do
    bucket de sudo (o form não tem; o JSON fica mais apertado, nunca mais frouxo).
  - **`MfaCapability`** ganha `countRecoveryCodes` e `regenerateRecoveryCodes` OPCIONAIS
    (capability-probe via `supportsRecoveryCodeCount` / `supportsRecoveryCodeRegeneration`),
    implementados no `lucidAccountStore`. `GET /account/api/mfa` passa a devolver
    `recovery.remaining` e `recovery.regenerable`. Novo evento de auditoria
    `mfa.recovery_codes_regenerated`.
  
  Compatível: o console HTML não muda: rota nova, resposta nova. As rotas JSON são montadas
  mesmo com as telas `orgs`/`mfa` desligadas — é justamente o host com telas próprias que
  precisa delas.

- [#224](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/224) [`db70f9d`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/db70f9d27a5c5226a6bc74d927cc294069efa5e2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): uma normalização só para a identidade por e-mail (cadastro e login)
  
  O cadastro validava o e-mail com `.normalizeEmail()` do VineJS — os defaults do
  validator.js, que no gmail **removem os pontos e o sub-endereço `+tag`** — enquanto o passo
  de identificador do login não normalizava nada e buscava por igualdade exata. Quem se
  cadastrou com `davi.carvalho96@gmail.com` teve a conta gravada como
  `davicarvalho96@gmail.com` e, ao tentar entrar com o endereço certo, nunca recebia e-mail;
  por a tela ser à prova de enumeração, sem nenhuma mensagem de erro. E, por o login ser
  sensível a maiúsculas, nem `Davi@x.com` achava `davi@x.com`.
  
  Agora há UMA normalização, conservadora e exportada — `normalizeEmailIdentifier`
  (`trim` + `toLowerCase`, nada além disso) —, aplicada no cadastro (com e sem senha), no
  "esqueci a senha", na troca de e-mail, na criação de usuário por admin, no convite de
  organização, no import de usuários, no cadastro social e **no passo de identificador do
  login**, que antes não usava nenhuma.
  
  **Mudança de comportamento observável:** o cadastro passa a gravar o endereço que a pessoa
  digitou. `davi.carvalho96@gmail.com` e `davi.carvalho96+lastro@gmail.com` deixam de colapsar
  em `davicarvalho96@gmail.com` — são identidades distintas, como em qualquer outro provedor.
  Contas já gravadas não são alteradas.
  
  **Compatibilidade:** `login.legacyEmailFallback` (default `true`) é uma ponte temporária —
  quando o endereço normalizado não acha conta, o login (OIDC e console de conta) e o
  "esqueci a senha" tentam a forma exatamente como digitada e a normalização legada, e só
  aceitam se apontarem para **exatamente uma** conta; empate é tratado como "não achei". O
  cadastro, o "Continuar com o Google", a criação de usuário por admin e o
  `authkit:users:import` usam a mesma resolução para não criar uma SEGUNDA conta para quem já
  tem uma gravada mutilada (`importUsers` recebe o flag por `options.legacyFallback`). Nada
  disso muda a tela, a mensagem ou o comportamento à prova de enumeração. Migre os endereços
  gravados e desligue a ponte.

## 0.69.0

### Minor Changes

- [#221](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/221) [`7a56652`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7a566522678cf4ab8136e0e4e7124ee8f686b0e9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(authkit-server): área de conta aceita a sessão do IdP (SSO) — `accountSession.acceptIdpSession`
  
  O console de conta (`/account/*`, admin) só aceitava a própria sessão
  (`ACCOUNT_SESSION_KEY`, criada pelo `POST /account/login`); o login da interaction OIDC
  cria só a sessão do oidc-provider. Resultado: quem acabou de entrar num app OIDC (ou no
  próprio host, quando ele é IdP e RP) levava um segundo pedido de login ao abrir
  `/account/*`.
  
  Com `accountSession: { acceptIdpSession: true }`, os guards do console (e o
  `AccountAuthMiddleware`/aceite de convite de org) abrem o console para a conta de uma
  sessão do IdP válida (cookie assinado, não expirada, conta existente e habilitada). O
  console aberto assim fica amarrado a essa sessão: termina quando ela termina, e o "Sair"
  do console encerra também a sessão do IdP. Novo helper público `ensureConsoleSession(ctx)`
  para guards do host. Default `false` — nada muda para quem não liga.

- [#221](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/221) [`7a56652`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7a566522678cf4ab8136e0e4e7124ee8f686b0e9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(authkit-server): política de redirect URI no registro dinâmico (RFC 7591/7592)
  
  O `/reg` aceitava qualquer redirect sintaticamente válido (qualquer `https://`): com
  registro aberto, qualquer um registrava um client com callback no próprio domínio e
  usava a tela de consent do IdP como isca. Nova opção
  `dynamicRegistration.redirectUriPolicy` (`loopback`, `exact`, `appSchemes`, `anyHttps`),
  aplicada antes do provider no `POST /reg` e no `PUT /reg/:id`, que também restringe o
  client ao fluxo de código (`authorization_code` + `refresh_token`, `response_type=code`)
  e registra clientes só-loopback/app instalado como `application_type: native`. Gancho
  `dynamicRegistration.validateRegistration` para regras do host (`RegistrationPolicyError`
  → `400`).
  
  **Mudança de default:** registro **aberto** (sem `initialAccessToken`) passa a aceitar só
  redirects loopback (`http://localhost|127.0.0.1|[::1]`, qualquer porta). Callbacks web de
  fornecedores e esquemas de app precisam ser listados em `exact`/`appSchemes`
  (`anyHttps: true` ou `redirectUriPolicy: false` restauram o comportamento anterior).
  Registro com `initialAccessToken` não muda.

- [#221](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/221) [`7a56652`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7a566522678cf4ab8136e0e4e7124ee8f686b0e9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - feat(authkit-server): resource indicators (RFC 8707) com access tokens opacos
  
  A feature `resourceIndicators` do oidc-provider só era montada quando algum AT era JWT;
  com tokens opacos, um `resource` no authorize (clientes MCP sempre mandam) era recusado
  com `invalid_target`. Agora `accessTokens.resources` também liga a feature com tokens
  opacos: o `resource` declarado (tolerando barra final) é concedido no consent e amarrado
  ao AT (`aud`), que continua opaco, encontrável por `AccessToken.find` e introspecionável.
  Pedidos sem `resource` não mudam (AT opaco sem `aud`, userinfo funciona).
  
  `resource` fora da lista declarada (chaves de `resources` + o `audience` no modo JWT)
  passa a ser recusado com `invalid_target` também no modo JWT — antes, um resource
  desconhecido saía como token opaco com `aud` arbitrário.

### Patch Changes

- [#221](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/221) [`7a56652`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/7a566522678cf4ab8136e0e4e7124ee8f686b0e9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): política de organizations (`allowSelfCreate`, `roles`, `invitationTtlHours`) volta a valer
  
  Desde a remoção da config de política legada, `resolveOrganizations` fixava
  `allowSelfCreate: false` (e roles/TTL no default), e o `AccountOrgsController` lia só
  esse valor estático — nunca a setting `organizations_policy` que a doc manda usar. Pior:
  declarar `organizations` no `defineConfig` **trava** a setting, então um host com
  `organizations: { enabled: true }` não tinha jeito nenhum de ligar o self-create
  (`POST /account/orgs` → 403).
  
  - `OrganizationsConfigInput` aceita de novo `allowSelfCreate`, `roles` e
    `invitationTtlHours` — com a setting travada, eles são a política efetiva.
  - `/account/orgs` (tela, criação e convites) e o TTL dos convites do admin/Admin API
    resolvem a política **efetiva**: setting da org → setting global → config → default.

## 0.68.4

### Patch Changes

- [#219](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/219) [`9279596`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/927959666d4e0fd809371b5611417cd20a7a5359) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): cookie de org assinado chega URL-encoded no contexto Koa
  
  Complemento do fix anterior (0.68.3). A verificação da assinatura checava
  `startsWith('s:')` no valor **cru**, mas o jar Koa do oidc-provider devolve o valor
  como está no header — **sem URL-decode** — e o browser reenvia o cookie exatamente
  como o host o escreveu. Na prática chega `s%3A<b64>.<hmac>`, então a checagem nunca
  casava e a org continuava sendo descartada: o `loadExistingGrant` seguia sem
  reconciliar o `activeOrg`.
  
  O leitor agora **normaliza antes de decidir o formato** (tenta `decodeURIComponent`
  e só então checa o prefixo assinado). Confirmado contra o cookie real do app, com a
  `APP_KEY` real:
  
  ```
  raw (como no header): s%3AeyJtZXNzYWdlIjoib3JnLWZtby1kZW1v…
  SEM appKey : null
  COM appKey : { orgId: 'org-fmo-demo', orgSlug: 'demo', orgRole: 'owner' }
  ```
  
  O teste ganhou o caso da forma URL-encoded, que é a que o browser de fato envia.

## 0.68.3

### Patch Changes

- [#217](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/217) [`927c70b`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/927c70bc95df414dfec0862ee3efcf3b6cafc360) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): cookie de org assinado não era verificado no contexto Koa
  
  O host grava o cookie `authkit_active_org` via `ctx.response.cookie`, e o AdonisJS
  o **assina** (`s:<base64url>.<hmac>`, `MessageVerifier`). As duas leituras no
  contexto do oidc-provider liam o valor cru e só tentavam URL-decode, então o
  envelope assinado não parseava e a org era descartada:
  
  - `readActiveOrgFromKoaCtx` — usada por `loadExistingGrant` no authorize.
  - `readActiveOrgFromHostCtx` — no caminho Koa (o caminho Adonis já desassina sozinho).
  
  Efeito: `loadExistingGrant` nunca reconciliava o `activeOrg` do Grant. Como o
  consent só roda **uma vez por grant**, quem ativava a organização **depois** do
  primeiro login não recebia `org_id`/`org_slug`/`org_role` no token — e
  `/o/:orgSlug/...` (protegida pelo `requireOrg`) redirecionava de volta para a
  escolha de organização, indefinidamente.
  
  O leitor agora **verifica a assinatura** com a `appKey` antes de aceitar o valor:
  HMAC-SHA256 sobre o payload, `purpose` = nome do cookie, comparação em tempo
  constante. Sem a chave o valor assinado é recusado — este cookie decide a claim de
  organização, e aceitar um valor não verificado deixaria o usuário trocar de tenant
  forjando o cookie. As formas crua e URL-encoded continuam aceitas para hosts que
  não assinam.

## 0.68.2

### Patch Changes

- [#211](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/211) [`035f277`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/035f27788dc5b759d227c880bc4260a473162303) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): formulários de organizações sem token CSRF
  
  `account/orgs.edge` era a **única** view da lib que renderizava formulários POST
  sem `<input name="_csrf">` (ativar, desativar, sair, aceitar convite e criar org),
  e o `accountOrgsController.index` não passava `csrfToken` no contexto de render —
  ao contrário de todos os outros controllers, que passam
  `csrfToken: ctx.request.csrfToken`.
  
  Com CSRF ligado (o padrão de um app Adonis com `@adonisjs/shield`), **todo POST de
  organização falhava com "Invalid or expired CSRF token"**: ativar ou trocar de
  organização nunca funcionou. O usuário ficava preso no seletor de organização e,
  como o token de sessão nunca ganhava a claim de org, **nenhuma rota de tenant
  (`/o/:orgSlug/...`, protegida pelo `requireOrg`) abria** — mesmo o fluxo de código
  já emitindo as claims de org corretamente.
  
  O teste de `_csrf` em `edge_views` tinha a lista de views escrita à mão, e
  `account/orgs.edge` não estava nela, então a falha passou despercebida. Ele agora
  **varre o diretório de views** e exige `_csrf` em qualquer view que tenha form
  POST, para que uma view nova não escape do mesmo jeito.

## 0.68.1

### Patch Changes

- [#209](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/209) [`73f6723`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/73f672323431e56b52b0765dccb23a9b632bd1cf) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - fix(authkit-server): claims de organização no fluxo authorization code
  
  As claims `org_id`/`org_slug`/`org_role` nunca eram emitidas no fluxo `response_type=code`: a org ativa tem uma única fonte — o cookie do browser — e o `id_token` desse fluxo é emitido no `/oidc/token`, uma requisição **server-a-servidor** do app, sem os cookies do usuário. O `findAccount` lia apenas o cookie, `activeOrg` era `null` e as três claims (opcionais) sumiam em silêncio — o `requireOrg` do `authkit-client` então recusava toda rota de tenant.
  
  A correção persiste a org no **Grant** durante o consent (aí a request é do browser, com o cookie presente) e a lê no mint via `ctx.oidc.entities.Grant.activeOrg`, com o cookie como fallback para fluxos em que o `id_token` sai no próprio authorize. Como o modelo `Grant` do oidc-provider filtra o payload por `IN_PAYLOAD`, a lib estende `IN_PAYLOAD` com `activeOrg` e injeta a subclasse na instância do provider (o oidc-provider v9 não expõe a opção `models`). Grants reaproveitados (consent já lembrado) são reconciliados com o cookie no authorize, para que uma troca de org não fique presa na org antiga até o grant expirar. O leitor do cookie via jar Koa também passou a URL-decodificar o valor, que o `cookies` devolve como está no header.

## 0.68.0

### Minor Changes

- [#206](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/206) [`84c62dc`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/84c62dc69e40a14e740e59539022e4e0891cfdc9) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Organizations passa a existir por padrão: a `OrganizationsCapability` não some mais em silêncio quando o host esquece `organizationModels`.
  
  O `lucidAccountStore(Model, options)` só anexava a capability quando `options.organizationModels` era `true` ou o trio explícito:
  
  ```ts
  ...(OrgModels ? buildOrganizations({...}) : {})
  ```
  
  Consequência: um host que já tinha dito `organizations: { enabled: true }` — e cujas rotas `/account/orgs*` **já eram montadas por default** (`register_auth_host`, bloco `if (mountOrgs)`, controller capability-probed) — recebia a tela respondendo 403 em vez de funcionar, sem nenhum erro de boot. O `authkit:doctor` avisava, mas só para quem o rodasse.
  
  Agora `organizationModels` é **opcional**:
  
  - **Ausente (novo default)** → usa os models default da lib (`defaultOrganizationModels`, as três tabelas lib-owned criadas pelo `ensureAuthkitSchema`). A capability existe; a mesma tela que já estava montada passa a funcionar.
  - `true` → idêntico ao default. É o atalho explícito que apps existentes já usam e continua valendo.
  - `{ OrgModel, MemberModel, InvitationModel }` → escape hatch inalterado, para quem guarda as tabelas de auth numa conexão/schema próprios.
  - **`false` (novo opt-out explícito)** → capability ausente. Preserva o comportamento antigo para quem hoje depende de `supportsOrganizations === false`.
  
  **Como migrar:** se você dependia da ausência da capability sem declarar nada, passe `organizationModels: false`. Se quer conexão/schema próprios, continue passando o trio. Caso contrário, nada a fazer — a feature que você já habilitava agora funciona.
  
  O `authkit:doctor` (`checkOrganizations`) acompanha: o `warn` de "enabled=true sem capability" passa a ser inalcançável no caminho default e menciona o `false`; a mensagem de `ok` diz de onde vêm os models (default da lib ou trio explícito). O `lucidStores` também aceita `organizations: false` para o mesmo opt-out.
  
  Cobertura em `tests/organizations/organizations_store.spec.ts`: `lucidAccountStore(Model)` sem options liga a capability e roda CRUD de ponta a ponta; `organizationModels: false` desliga mesmo com as tabelas presentes; `true` e o trio explícito seguem iguais; e o `lucidStores` cobre default + opt-out. O teste "sem tabelas org → supportsOrganizations false" foi removido porque a premissa dele era exatamente o contrato que deixou de valer.

## 0.67.0

### Minor Changes

- [#200](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/200) [`f250d6e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/f250d6e73aff029854d7815dbb5d2c4be1f484d2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Garante a coluna `login_methods` na tabela da **conta** em vez de assumir `users`, e faz o boot avisar quando não deu para garantir.
  
  O `ensureAuthkitSchema` adicionava a coluna numa tabela de nome fixo `users`. Como o nome da tabela da conta é decisão do host, isso errava nos dois sentidos: com a conta em `auth_users` (o nome que o próprio scaffold da lib usa) e uma tabela `users` qualquer no banco — o starter do AdonisJS cria uma — o `ALTER` acertava a tabela errada e **passava**; sem nenhuma `users`, nada acontecia. Nos dois casos a `LoginMethodsPreferenceCapability` ficava sem a coluna, sem erro e sem aviso.
  
  Agora o `lucidAccountStore` expõe `accountTable` (de `Model.table` e, se o model ainda não bootou, da naming strategy — a mesma função que o Lucid usa), o provider repassa em `EnsureSchemaOptions.accountTable`, e o `ensure` usa esse nome. Store próprio que não exponha o metadado continua no `users` de antes, então nada muda para quem já estava certo.
  
  O `EnsureSchemaReport` passa a trazer `loginMethods: { table, ensured }`: quando a tabela da conta não existe, o provider loga um warning — antes o sintoma só aparecia longe da causa, como login/callback OIDC quebrado por "column ...login_methods does not exist".
  
  Cobertura em `tests/schema/ensure_schema.spec.ts`: o caso da tabela homônima (a coluna vai para `auth_users` e **não** para `users`), o back-compat sem `accountTable`, o `ensured: false` e a derivação do nome pelo store. Reverter só o `ensure.ts` derruba três desses casos.
  
  E o `catch` do bloco não mente mais: o re-probe passou a ser da **coluna**, não da tabela. Antes, um `ALTER` que falhasse (permissão, lock, DDL) virava `ensured: true` — o report dizia sucesso com a coluna ausente e o boot não avisava nada, que é exatamente o silêncio que este bloco existe para acabar. Agora só o caso de corrida (a coluna já existe porque outra instância a criou) é engolido; qualquer outra falha propaga para o provider, que já sabe degradar logando warning. Dois testes cobrem os dois lados.

- [#200](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/200) [`f250d6e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/f250d6e73aff029854d7815dbb5d2c4be1f484d2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - `organizationModels: true` passa a usar models default das tabelas de organizations — sem o host precisar escrever model nenhum.
  
  As três tabelas (`auth_organizations`, `auth_organization_members`, `auth_organization_invitations`) são **lib-owned**: quem as cria e evolui é o `ensureAuthkitSchema`. Ainda assim, para ligar a `OrganizationsCapability` cada host tinha que transcrever à mão os models que espelham essas colunas. Isso rendia duas coisas ruins: boilerplate sem nenhuma decisão do host, e drift silencioso — uma coluna nova chega pelo `autoManage` e o model escrito à mão no host não sabe dela, sem erro nenhum. Foi o que aconteceu no próprio fixture de teste deste pacote: ele criava `auth_organization_members` sem `updated_at`, que existe na tabela real.
  
  Agora `lucidAccountStore(Model, { organizationModels: true })` usa os models default da lib (exportados como `defaultOrganizationModels`, junto de `AuthOrganization`, `AuthOrganizationMember` e `AuthOrganizationInvitation`). O caminho explícito `{ OrgModel, MemberModel, InvitationModel }` continua valendo como escape hatch — é para quem guarda as tabelas de auth numa conexão/schema próprios, que os defaults não declaram (`static connection`).
  
  A mensagem do `authkit:doctor` para o caso "organizations.enabled: true sem capability" passa a apontar o `organizationModels: true` primeiro.
  
  Cobertura em `tests/organizations/organizations_store.spec.ts`: `organizationModels: true` liga a capability e roda `createOrg`/`findOrgBySlug`/`getOrgMembership`/`listOrgsForAccount` de ponta a ponta contra as tabelas reais; o escape hatch explícito continua funcionando; e ficou registrado o comportamento de desenho — sem as tabelas, a capability está ligada e o erro é alto no uso (barulhento de propósito: o silêncio era o problema).
  
  O mesmo vale no caminho do `lucidStores`, que tem tipo próprio: `organizations: true` também é aceito lá — sem isso o atalho não chegava no wiring "declarado uma vez", que é o recomendado em app maior.
  
  A documentação foi atualizada junto (`organizations.mdx`, `account-store.mdx`): o `true` aparece como caminho recomendado, o objeto explícito fica como escape hatch, e a linha do `enabled` deixou de dizer que ele "detecta tabelas" — ele é sinal de intenção para o `authkit:doctor`, e quem monta as rotas é a capability.

### Patch Changes

- [#200](https://github.com/DavideCarvalho/adonis-agora-authkit/pull/200) [`f250d6e`](https://github.com/DavideCarvalho/adonis-agora-authkit/commit/f250d6e73aff029854d7815dbb5d2c4be1f484d2) Thanks [@DavideCarvalho](https://github.com/DavideCarvalho)! - Conserta o `node ace configure`, que quebrava em **todos** os presets, e o `config/authkit.ts` ejetado pelo preset React, que vinha com a API de identidade antiga.
  
  O `configure` gerava os arquivos com `codemods.makeUsingStub`, e o gerador de stubs compila o `.stub` como template delimitado por crase. Qualquer crase **dentro** do stub fecha o template mais cedo e o texto seguinte passa a ser parseado como JavaScript — daí os `SyntaxError` que apareciam com o nome de um identificador qualquer do comentário (`Unexpected identifier 'views'` no stub do React, `Unexpected identifier 'id'` no do model, `Invalid or unexpected token` no da migration). Só `stubs/config/authkit.stub` compilava, e é justamente o único sem crase: era ele que fazia o `--ui=edge` avançar até o stub da migration antes de estourar.
  
  Isso derrubava o caminho documentado de instalação (`pnpm add` → `node ace configure --ui=...`) para todo consumidor, que passava a ter que reconstruir os arquivos ejetados à mão a partir de `stubs/`.
  
  As crases saíram dos comentários dos três stubs afetados. Junto, o `stubs/config/authkit_react.stub` deixou de declarar `findAccount`/`verifyCredentials`: essas chaves não existem no `AuthServerConfigInput` (que aceita `accountStore`) e a lib as deriva do store — o preset React ejetava um config sem `accountStore`, ou seja, sem verificação de credenciais e sem o resto do store (MFA, capabilities). Agora usa o mesmo `accountStore: lucidAccountStore(AuthUser)` do stub sem preset.
  
  A lacuna que deixou isso passar foi de teste: nenhum spec chamava o `makeUsingStub`. O e2e da migration lê o stub direto e remove o frontmatter `{{{ ... }}}`, então o stub nunca era compilado como template. Entra `tests/stubs_compile.spec.ts`, que compila todos os `.stub` do build pelo mesmo mecanismo e falha listando os que quebram — com um caso separado para a crase, que é a causa raiz.

## 0.66.3

### Patch Changes

- fix(deps): update dependency @simplewebauthn/server to v14.0.2 ([#197](https://github.com/DavideCarvalho/adonis-agora-authkit/issues/197))

## 0.66.2

### Patch Changes

- d787b52: Restore the file-level docblock in `host/augmentations.ts` to the top of the file, above the imports it documents

## 0.66.1

### Patch Changes

- 8c5f617: Migra o CSS das views do host (login/consent/signup/account/*) do Tailwind 3 para o Tailwind 4 e regenera o `partials/styles.edge` commitado.
  
  O `tailwindcss` estava travado em `3.4.19` neste pacote enquanto todo o resto do repo já tinha subido: o v4 tirou o binário `tailwindcss` do pacote principal (agora é `@tailwindcss/cli`) e derrubou a flag `-c <config>` que o `scripts/build_host_css.mjs` usava para apontar um config JS gerado em tempo de build. A configuração agora é CSS-first, num arquivo commitado (`src/host/host.css`): `@import "tailwindcss" source(none)` + `@source "./views/**/*.edge"` é o equivalente exato do `content` do config v3. O `source(none)` é o que impede a detecção automática de varrer o pacote inteiro (e arrastar para o CSS server-rendered os utilitários do SPA React em `ui/`).
  
  Duas classes renomeadas no v4 foram traduzidas nas views, porque no v4 elas mudaram de significado em vez de sumir — trocariam o visual em silêncio:
  
  - `shadow-sm` → `shadow-xs` (16 ocorrências). No v4 `shadow-sm` passou a valer o que o v3 chamava de `shadow`, ou seja, os cards de `account/*` e `otp-unlock` ganhariam uma sombra maior.
  - `outline-none` → `outline-hidden` (20 ocorrências). No v4 `outline-none` virou `outline-style: none`; `outline-hidden` é que mantém o outline transparente do v3, inclusive o fallback de `forced-colors`.
  
  O Preflight do v4 também deixou de aplicar `cursor: pointer` em `button`/`[role=button]`. Como todas as telas do host são formulários, isso é restaurado numa `@layer base` do `host.css` em vez de classe por classe nas views.
  
  Renderizando as 18 views que incluem o partial lado a lado com a versão anterior, a geometria é idêntica (236 elementos, zero diferença de posição/tamanho). O que muda de fato é o que o v4 muda por padrão: a paleta passa a ser declarada em `oklch` (cinzas com desvio ≤ 3/255 em sRGB; acentos saturados como `red-600` e `green-700` ficam mais vivos), a stack de fonte sans default do v4.3 não é mais a do v3, `::placeholder` passa a ser `currentColor` a 50% em vez de `gray-400` fixo, `hover:*` agora só vale sob `@media (hover: hover)`, e `input`/`select`/`textarea` ganham fundo transparente no Preflight (sem efeito aqui: todo input das views está sobre um card `bg-white`).
  
  O `@source` também passou a excluir o próprio `partials/styles.edge`. Ele mora dentro de `views/`, então o extrator vinha lendo os seletores do CSS gerado como se fossem classes em uso e o build se auto-alimentava: ~50 utilitários que nenhuma view referencia estavam presos no arquivo commitado se perpetuando a cada regeneração.

## 0.66.0

### Minor Changes

- 9231887: **BREAKING (0.x minor):** todas as listagens paginadas do authkit passam a usar `{ page, size }` no lugar de `{ page, limit }` (e de `perPage`, na API do console), alinhando a interface de paginação com `@adonis-agora/filter` e com o restante do ecossistema `@adonis-agora/*`. `page` continua **1-based** com default `1`; `limit` foi apenas **renomeado** para `size` — a semântica (itens por página) não mudou. O casamento com `@adonis-agora/filter` é **estrutural** de propósito: nenhum pacote passa a depender dele.
  
  Na **resposta**, as mesmas listagens passam a devolver o envelope `{ meta, data }` — com `page`, `size` e `total` dentro de `meta` — no lugar do antigo shape achatado `{ data, total, page, size }`. `meta` é a convenção do próprio `.paginate()` do Lucid (`{ meta, data }`), que é onde o caminho por offset de `@adonis-agora/filter` desemboca, e agora é o envelope de TODAS as listagens paginadas do ecossistema `@adonis-agora/*`.
  
  Junto vem um **teto de `size`** que antes não existia de forma unificada: toda borda HTTP (Admin REST API e API JSON do console) agora corta `size` em `ADMIN_LIST_MAX_SIZE` (200), e as varreduras internas usam `ADMIN_LIST_DEFAULT_SIZE` (100) em vez de um `100` hardcoded por serviço.
  
  ### O que mudou
  
  - **Wire HTTP** — `GET {adminApi}/users`, `GET {adminApi}/audit`, `GET {consolePrefix}/api/users` e `GET {consolePrefix}/api/audit` leem `?page=&size=` (antes `?page=&limit=`; o de usuários do console lia `?perPage=`) e respondem `{ meta: { page, size, total }, data }` (antes `{ data, total, page, size }` achatado). Endpoints de listagem NÃO paginados (`/clients`, `/settings`, `/organizations`, `/roles`, `/sessions`) continuam como estão — eles nunca tiveram metadados de paginação e não ganham envelope agora.
  - **Tipos do servidor** — `ListAccountsParams.limit` → `.size` e `ListAuditParams.limit` → `.size`. Stores de conta e sinks de auditoria customizados precisam ler o novo campo.
  - **SDK** (`@adonis-agora/authkit-sdk`) — `ListUsersParams` e `ListAuditParams` passam a usar `size`; `ListUsersResult` e `ListAuditResult` viram `{ meta: ListMeta; data: T[] }` (novo tipo `ListMeta` exportado), nos dois drivers (remoto e embedded).
  - **React** (`@adonis-agora/authkit-react`) — `client.admin.users.list()`, `client.admin.audit.list()`, `useUsersQueryOptions()`, `useAuditQueryOptions()` e as query keys `authkitKeys.admin.users/audit` passam a usar `size`; `AdminUserListResult` e `AuditListResult` viram `{ meta: ListMeta; data: T[] }` (novo tipo `ListMeta` exportado). Efeito colateral: o console admin enviava `limit=` para um endpoint que lia `perPage`, então o tamanho de página pedido pela UI era silenciosamente ignorado — agora vale.
  - **Novas constantes exportadas** — `LIST_FIRST_PAGE`, `ADMIN_LIST_DEFAULT_SIZE` (100), `ADMIN_LIST_HTTP_DEFAULT_SIZE` (20), `ADMIN_LIST_MAX_SIZE` (200), mais os helpers `resolveListPage`, `normalizeListSize`, `clampListSize`, `parseListPage` e `parseListSize` (o SDK reexporta as três primeiras constantes com os mesmos nomes).
  - **Novos tipos exportados** — `ListMeta` (`{ page, size, total }`) e `PaginatedResponse<T>` (`{ meta, data }`) em `@adonis-agora/authkit-server`; `ListMeta` também em `@adonis-agora/authkit-sdk` e `@adonis-agora/authkit-react`.
  - **Inalterado** — o contrato INTERNO dos stores continua `Paginated<T> = { data, total }`: `AccountStore.listAccounts()` e `AuditSink.list()` NÃO ganham envelope `meta` (quem monta o `meta` é a borda HTTP/SDK). Implementações customizadas de store/sink só precisam da renomeação `limit` → `size`.
  
  ### Migração
  
  ```diff
    // HTTP
  - GET /api/authkit/v1/users?page=2&limit=50
  + GET /api/authkit/v1/users?page=2&size=50
  
    // HTTP — resposta
  - { "data": [...], "total": 137, "page": 2, "size": 50 }
  + { "meta": { "page": 2, "size": 50, "total": 137 }, "data": [...] }
  
    // SDK
  - const { data, total, page, limit } = await authkit.users.list({ page: 2, limit: 50 })
  + const { data, meta } = await authkit.users.list({ page: 2, size: 50 })
  + // meta.page / meta.size / meta.total
  
    // React
  - useUsersQueryOptions({ search, page, limit: 20 })
  + useUsersQueryOptions({ search, page, size: 20 })
  - const total = data?.total ?? 0
  + const total = data?.meta.total ?? 0
  
    // AccountStore / AuditSink customizados
  - async listAccounts({ search, page = 1, limit = 20 }: ListAccountsParams) {
  -   return { data: rows.slice((page - 1) * limit, page * limit), total }
  + async listAccounts({ search, page = 1, size = 20 }: ListAccountsParams) {
  +   return { data: rows.slice((page - 1) * size, page * size), total }
    }
  ```
  
  Callers que pediam `limit > 200` via HTTP passam a receber 200 itens por página — pagine com `page` para cobrir o resto.

### Patch Changes

- bc32ea4: Bump runtime dependencies to their latest releases.
  
  - `@simplewebauthn/server` and `@simplewebauthn/browser` go to `14.x`. The committed
    `src/host/assets/webauthn.js` bundle was regenerated from the new `@simplewebauthn/browser`
    (the `check:webauthn-bundle` guard would have caught the drift otherwise). The `authkit-react`
    peer was **widened** to `^13.3.0 || ^14.0.0` instead of moved, so apps still on 13 keep
    installing cleanly.
  - `oidc-provider` 9.12.0 → 9.12.2 and `jose` 6.2.10 → 6.2.12 (patch releases on the token/JWT path).
  
  No API change on our side: typecheck, tests, packaging smoke and the WebAuthn bundle check all pass.

## 0.65.3

### Patch Changes

- dcb3408: O `AuthUser` publicado por `node ace configure @adonis-agora/authkit-server` (`models/auth_user.stub`) — e o modelo mínimo mostrado em getting-started/quickstart/account-store — produzia contas quebradas. Dois problemas compunham: (a) nem `withAuthUser()` nem `withCredentials()` geram o `id`, então sem um hook `@beforeCreate` o Lucid insere `NULL` na coluna string `id` e a conta volta com o rowid interno do banco em vez de um id real, tornando-a inalcançável na request seguinte; (b) a tela de signup embutida sempre coleta um campo "Nome" que o Lucid store passa direto para `AuthUser.create({ fullName, ... })`, e sem essa coluna o primeiro signup quebra.
  
  O stub agora inclui `@beforeCreate() assignUuid` (gera um `randomUUID()`) e a coluna `fullName: string | null`. Os docs (`starter.mdx`, `account-store.mdx`) foram atualizados para mostrar o mesmo modelo completo, com uma nota explicando por que cada peça é necessária.
- 837027f: Completa o fix do `AuthUser` scaffoldado (ver changeset anterior, "auth-user-stub-id-fullname"): mesmo com o stub do model corrigido, um host seguindo o getting-started ao pé da letra ainda batia em `SqliteError: no such table: auth_users` (ou o equivalente Postgres) no primeiro signup/login, porque `node ace configure` nunca publicava uma migration para essa tabela — só o model.
  
  - `node ace configure @adonis-agora/authkit-server` agora também scaffolda `database/migrations/<timestamp>_create_auth_users_table.ts`, com exatamente as colunas que `models/auth_user.stub` e os mixins `withAuthUser`/`withCredentials` esperam (`id` string não auto-increment, `email` único, `password`, `global_roles`, as quatro colunas de `withCredentials`, `full_name`).
  - Corrigido um segundo bug, descoberto pelo novo teste e2e desta mudança: o stub do model tinha o hook `@beforeCreate` que atribui o `randomUUID()`, mas faltava `static selfAssignPrimaryKey = true` — sem essa flag o Lucid sobrescrevia silenciosamente o id atribuído pelo hook com o retorno bruto do INSERT (o rowid interno do SQLite) assim que a linha era salva, reproduzindo exatamente a mesma falha ("conta inalcançável pelo id real na request seguinte") que o hook deveria ter resolvido.
  - `docs/starter.mdx` e `docs/account-store.mdx` agora mostram a migration completa lado a lado com o model, e o texto do model foi atualizado com a flag `selfAssignPrimaryKey`.
  - Novos testes: `tests/configure.spec.ts` passa a asserir o conteúdo da migration scaffoldada (e o `selfAssignPrimaryKey` no model), e `tests/e2e/scaffolded_auth_users_migration.spec.ts` roda a migration real contra um SQLite em memória e exercita signup → login, reset de senha e verificação de e-mail de ponta a ponta pelo `lucidAccountStore`.
- dcb3408: As telas built-in de login/consent/signup crashavam com `TypeError: Cannot read properties of undefined (reading 'clients')` quando o host não declarava `branding` no `defineConfig` — a config MÍNIMA que getting-started, quickstart e reference documentam. `branding` é tipado opcional, mas o interaction controller (e o registration controller) liam `cfg.branding!.clients`/`cfg.branding!.default` incondicionalmente, sem nenhum default aplicado na resolução do config.
  
  Adicionado `resolveBranding` (`src/host/branding.ts`), seguindo o mesmo padrão já usado para as demais seções opcionais do config (`resolveRateLimit`, `resolveLockout`, `resolveAdmin`, etc.): quando o host não declara `branding`, `defineConfig` agora resolve um `BrandingConfig` default neutro (`clients: {}`, `firstParty: []`, um `default` de tema genérico) em vez de deixar o campo `undefined`. `ResolvedServerConfig.branding` deixou de ser opcional — está sempre presente após a resolução.
- dcb3408: Hosts montando `registerAuthHost` atrás do `@adonisjs/shield` (CSRF ligado por default no `web` starter kit) tomavam a negação HTML de CSRF em `POST {mountPath}/token` em vez da resposta JSON — `exchangeCode()` no client quebrava com `SyntaxError: Unexpected token '<' ... is not valid JSON`. O helper exportado `authkitCsrfExceptions` (que resolve exatamente essa isenção, acompanhando o `mountPath` real) já existia, mas não era mencionado em nenhum doc de getting-started/quickstart, nem citado pelo nome no aviso do `authkit:doctor` (`checkShield`) — só um lembrete genérico de "coloque as rotas do IdP nas exceções de CSRF".
  
  Adicionado um callout proeminente com um snippet copy-paste em getting-started.mdx (e starter.mdx) logo onde `registerAuthHost` é introduzido, e a mensagem de `checkShield` agora referencia `authkitCsrfExceptions` pelo nome. Adicionado um teste (`tests/host/csrf.spec.ts`) que registra as rotas reais via `registerAuthHost` e verifica que `authkitCsrfExceptions` cobre exatamente o `mountPath` do provider (e nenhuma rota interativa de `/auth/interaction/*`), para que o helper não saia de sincronia com o que a lib efetivamente monta.

## 0.65.2

### Patch Changes

- 527e3c0: Widen the optional `@adonisjs/redis` peer to include `^11.0.0` — apps upgrading to redis 11 no
  longer hit a peer conflict. No code change: the surface authkit-server touches is unchanged across
  the major.

## 0.65.1

### Patch Changes

- 8ff1e99: Ações destrutivas do console admin (delete user, disable, reset-password, revoke-sessions, rotate da chave de assinatura managed) não exigiam sudo/reautenticação recente — só a sessão de admin já autenticada. Um admin com a sessão sequestrada (XSS, cookie roubado, aba esquecida logada) podia executá-las direto, sem reconfirmar a própria identidade.
  
  `ConsoleUsersController` (`disable`, `resetPassword`, `destroy`), `ConsoleSessionsController` (`revokeAll`, `userRevokeSessions`) e `ConsoleKeysController` (`rotate`) agora exigem sudo recente via `requireSudo` — a mesma infraestrutura (`/account/confirm`) já usada pelo self-service da própria conta. Sem sudo confirmado, a API JSON responde `403 sudo_required` em vez de seguir a ação (mesmo padrão do `account/api` self-service). `enable()` (reverter um disable) continua sem gate — reabilitar uma conta não é destrutivo.
  
  A REST Admin API (Bearer, server-to-server) fica de fora deste fix: sudo é um conceito de sessão de browser (confirmação de identidade recente do usuário), sem equivalente natural para uma API key — inventar um mecanismo novo ali é decisão em aberto, não wiring da infra existente.
- 8ff1e99: `login.edge`, `mfa-challenge.edge`, `account/confirm.edge`, `account/mfa.edge` e `partials/submit_lock.edge` embutiam `<script>`/`<script type="module">` **inline** (autofill/botão de passkey, verificação WebAuthn do `/account/confirm`, anti-duplo-submit). Hosts com CSP restritivo (`script-src 'self'`, sem `'unsafe-inline'`, sem nonce/hash — a postura recomendada num IdP) bloqueiam esses scripts silenciosamente: os botões de passkey não fazem nada e a trava anti-duplo-submit não liga, sem erro visível.
  
  Os cinco scripts agora são servidos como assets same-origin em `/authkit/assets/{passkey_autofill,passkey_button,passkey_register,webauthn_confirm,submit_lock}.js` (permitidos por `'self'`, sem depender de nonce/hash), seguindo o padrão já usado pelo splash de logout (`/authkit/assets/logout.js`, `0.61.3`) e pelo bundle WebAuthn (`/authkit/assets/webauthn.js`). Valores por-request (URLs de options/verify, csrf) passam a ir em atributos `data-*` HTML-escapados pelo Edge, em vez de interpolados dentro do `<script>`. `registerAuthHost` registra as novas rotas automaticamente — hosts que atualizarem a lib ganham os assets sem mudança de código.

## 0.65.0

### Minor Changes

- 66657e1: feat(adapters): `adapters.redis()` without `connection` uses the app default
  
  `RedisAdapterConfig.connection` is now optional. Omitted, the resolver uses
  the app's DEFAULT redis connection (`manager.connection()`, i.e.
  `config/redis.ts#connection`) — the same one the app session uses. This is
  the recommended form for `session: { adapter: adapters.redis() }`: both
  session layers land on the same connection by construction, with no
  duplicated string to drift apart. Explicit `connection` still works for a
  dedicated Redis.

## 0.64.0

### Minor Changes

- dd28d23: feat(config): `session.adapter` splits OIDC storage by model lifetime
  
  New opt-in `session: { adapter }` in `defineConfig`: session-scoped models
  (`Session`, `Grant`, `AccessToken`, `RefreshToken`, `AuthorizationCode`,
  `Interaction`, `DeviceCode`, PAR/CIBA — see `SESSION_SCOPED_MODELS`) use the
  session adapter (e.g. Redis), everything else (`Client` in particular) stays
  on the default `adapter` (e.g. database). Without `session`, both resolve to
  the same class — zero behavior change.
  
  Recommended split: sessions in Redis (ephemeral, native TTL, same fate as the
  app session) and the rest in the database (losing `Client` is a full auth
  outage). `AdminSessionsService`, the account-API session revoke and the
  provider dispatcher all follow the same `pickModelAdapterClass` rule, so the
  console reads sessions from the right backend.

## 0.63.0

### Minor Changes

- 793746b: feat(impersonation): typed start errors with IdP error code (no secret leak)
  
  `startImpersonation` failures are now `ImpersonationStartError` with a
  machine-readable `code` (`already_active`, `invalid_max_age`,
  `no_admin_access_token`, `no_account_session`, `no_refresh_token`,
  `refresh_rejected`, `exchange_rejected`), plus the token-endpoint `status`
  and the IdP `error` code (`invalid_grant`, …) — allowlist codes only, never
  tokens or `error_description`. The 4xx-without-refresh-token case (expired
  admin access token, nothing to renew with) now throws `no_refresh_token`
  with the original exchange error as `cause`, instead of rethrowing a bare
  `Token exchange failed: 400` identical to a hard IdP refusal. Message
  prefixes are preserved (`Token exchange failed: <status>`), so existing
  `rejects(..., /Token exchange failed: 400/)` assertions keep passing.
  Also exports `ImpersonationStartError`, `ImpersonationStartErrorCode`,
  `StopImpersonationOptions` and `TokenExchangeResult` from the package root.

## 0.62.0

### Minor Changes

- 3477cad: feat(impersonation): registry per impersonation (id, timings, exchange proof, stop audit)
  
  `startImpersonation` now records each impersonation: a unique `impersonationId`,
  `startedAt`, optional `expiresAt` (only with the new opt-in `maxAge`, in seconds —
  no expiry by default, preserving the historic stay-until-stopped behavior), plus the
  non-secret metadata from the token-exchange response (`actSub`, `exchangeExpiresIn`).
  The exchanged access token itself is still deliberately discarded (bearer credential
  of the target with no consumer in the flow). `startImpersonation` returns the created
  `ImpersonationState`, and `impersonationState()` exposes the new fields, reading
  `active: false` past the deadline (lazy expiry — stopping stays explicit).
  
  `stopImpersonation` now clears all impersonation session keys, accepts an optional
  `{ audit, ip }`, emits `impersonation.stopped` (closing the pair opened by
  `impersonation`), and returns the stopped state (or `null` when no-op).

## 0.61.4

### Patch Changes

- 0fe0b65: Accept `@adonisjs/redis` 10 as a peer (`^9.2 || ^10`), alongside `@adonisjs/session` 8.1 and
  `@adonisjs/lock` 2.1 which already require it. TOTP now goes through `otplib` 13 and JOSE through
  `jose` 6 internally — no change to the public API.

## 0.61.3

### Patch Changes

- d595dd4: O splash de logout (RP-initiated logout) auto-submetia o form de confirmação com um `<script>` **inline**. Hosts com CSP restritivo (`script-src 'self'` + nonce/hash, sem `'unsafe-inline'`) bloqueiam script inline sem nonce — o POST `/session/end/confirm` nunca rodava e a tela "Saindo / Encerrando sua sessão…" ficava presa para sempre: a sessão SSO nunca era encerrada.

  Agora o script de auto-confirmação é servido como asset same-origin em `/authkit/assets/logout.js` (permitido por `'self'`, sem depender de nonce/hash), seguindo o padrão já usado pelo bundle WebAuthn em `/authkit/assets/webauthn.js`. O host precisa registrar a nova rota — `registerAuthHost` faz isso automaticamente; apps que atualizarem a lib ganham a rota sem mudança de código.

## 0.61.2

### Patch Changes

- bc54b69: Auto-create the `login_methods` column on an existing host `users` table

  The `login_methods` column (used by the `LoginMethodsPreferenceCapability`) is
  host-owned — it normally enters via a host migration on the `auth` schema.
  Some host deploys only migrate the domain schema, not `auth`, so that migration
  can silently never run. The moment the host model started declaring the column,
  every user read (including the OIDC login/callback) failed with
  `column users.login_methods does not exist`, turning login into a 500.

  `ensureAuthkitSchema` (run automatically at boot when `schema.autoManage` is
  on) now also guarantees `login_methods` on `auth.users`: if the host `users`
  table exists and the column is missing, it adds a nullable `jsonb` column.
  Idempotent and additive — it never creates the host-owned `users` table, only
  adds the column the library consumes. Existing deployments self-heal on the
  next boot/deploy without a manual migration step.

## 0.61.1

### Patch Changes

- e27798a: Fix `headless.resolveAccountId` type to accept a `Promise`

  The host resolver is commonly async (e.g. `await ctx.auth.getUserOrFail()` to
  return the account `user.id`). The signature published in `0.61.0` was sync
  (`(ctx) => string | null`), which broke the app's typecheck for an `async`
  resolver. The type now accepts `string | null | Promise<string | null>` — the
  controller already `await`s the return. No runtime change.

## 0.61.0

### Minor Changes

- 7c7a54b: API headless (Clerk-style) para tipos de login

  Nova opção `headless` no `defineConfig` que monta uma JSON API autenticada pela
  SESSÃO DO APP (não pelo `accountGuard` do console de conta):

  ```ts
  defineConfig({
    // ...
    headless: {
      baseUrl: "/api/authkit", // default
      resolveAccountId: async (ctx) => (await ctx.auth.getUserOrFail()).id,
    },
  });
  ```

  O host-kit passa a servir `GET/PUT {baseUrl}/login-methods` — o mesmo contrato da
  JSON API do console, mas com a conta resolvida pelo `resolveAccountId` fornecido
  pelo HOST (tipicamente `ctx.auth.getUserOrFail()`). Assim um RP usa AuthKit como
  frontend (os hooks `useLoginMethodsQueryOptions` /
  `useUpdateLoginMethodsMutationOptions` basta apontar o `accountBaseUrl` para a
  base headless) sem expor o console `/account/*`.

  - `GET` devolve `{ supported, methods, available, locked }` (interseção global ×
    preferência, com os pins de config computados).
  - `PUT` grava a preferência; mantém o all-off guard (`all_methods_off` → 400) e
    validação de body.

  O resolver do host retornando `null` (ou lançando, ex.
  `auth.getUserOrFail()`) → 401. A feature é opt-in (ausente = nada montado;
  back-compat total). A lógica de estado foi extraída para
  `host/login_methods_state.ts` (reuso entre console e headless sem duplicar regra).

### Patch Changes

- a6d271c: Ship TanStack Intent AI-agent skills with each package (`skills/` added to `files`), add the `tanstack-intent` keyword, and take a devDependency on `@tanstack/intent` for skill validation.

## 0.60.0

### Minor Changes

- cbc19f5: Tipos de login por usuário — preferência self-service no console de conta

  O usuário passa a poder escolher, no console de conta, **quais métodos de login
  ficam habilitados para a SUA conta** (senha, magic link, passkey, social). É uma
  camada por usuário sobre os switches globais existentes (`auth_methods` + pins
  de config): o usuário nunca LIGA um método que o host desligou, só restringe.

  **Storage**: coluna `login_methods` (JSONB) em `auth.users` — o host adota por
  migração própria; sem a coluna no model, a feature é no-op (mesmo padrão de
  `hasColumn` das colunas opcionais). `NULL` = sem preferência = herda os globais.

  **Account API**: `GET/PUT /account/api/login-methods`. O GET devolve `{ supported,
methods, available, locked }` — `methods` é a preferência crua do usuário,
  `available` o estado final (global ∩ preferência, com derivações de
  forgotPassword/passkeyAutofill) e `locked` os métodos fora do controle dele
  (globalmente off ou fixados em `cfg.authMethods`). O PUT recusa com 400
  `all_methods_off` quando a preferência zeraria todos os métodos globais.

  **Enforcement no login** (interseção global × preferência):

  - Passo 2+ da tela de login (`show()`): métodos que o usuário desligou não
    aparecem — inclusive `magicLinkAvailable`, `otpEnabled` e `passkeyFirstAvailable`.
  - POST de senha: método desligado → erro de credencial inválida ANTES de verificar
    a senha (sem vazar preferência), auditado como `login.failure`
    `method_disabled_by_user`.
  - POST magic link: não emite token; resposta uniforme "link enviado".
  - Consumo de magic link/OTP: token emitido antes do desligamento também é
    barrado — a sessão não materializa.
  - Passkey: assertion válida é recusada quando o usuário desligou explicitamente
    a passkey (switches globais continuam governando a exibição).
  - Callback social: identidade ligada + social desligado para a conta → redireciona
    de volta ao login.

  Fail-safe em todo caminho: store sem a capacidade, conta sem preferência ou erro
  qualquer → comportamento atual intacto. Fail-safe all-off: preferência que zera
  tudo é ignorada (nunca trancar o dono fora da própria conta).

  Novos exports: `UserLoginMethods`, `UserLoginMethodKey`,
  `ResolvedUserLoginMethods`, `resolveEffectiveUserLoginMethods`,
  `normalizeUserLoginMethods`, `parseUserLoginMethodsPayload`,
  `USER_LOGIN_METHOD_KEYS`, `supportsLoginMethodsPreference`,
  `LoginMethodsPreferenceCapability`.

## 0.59.0

### Minor Changes

- ed83a01: Adoção brownfield: `sub` string com id INTEGER, check de colunas no doctor, e a página que faltava

  Ao seguir o caminho de quem "já tem uma tabela `users` com gente dentro" — a
  pergunta mais comum de quem avalia o AuthKit — apareceram três problemas:

  **1. Id inteiro vazava como número no `sub`.** `toAccount` fazia `id: row.id`
  sem coerção. `AuthAccount.id` é tipado `string` e vira o claim `sub`, que a spec
  OIDC exige que seja string — mas tabela legada quase sempre tem `id` INTEGER
  auto-increment, e nesse caso o número ia direto para o token (e para todo
  call-site tipado como string). Provado contra sqlite real: `findById`,
  `verifyCredentials` e `findByEmail` devolviam `1`, não `'1'`. Agora coagido nos
  dois `toAccount`. Efeito colateral bom: adotar o AuthKit não exige migrar para
  UUID.

  **2. Coluna faltando só quebrava em produção.** O `authkit:doctor` não olhava o
  model por trás do account store. Faltando `password_reset_token`, o app subia
  normalmente e a falha aparecia quando o primeiro usuário clicava em "esqueci
  minha senha". Novo `checkAccountStoreColumns` (roteado no `runAllChecks`) lê
  `$columnsDefinitions` e reporta as propriedades ausentes agrupadas pelo FLUXO
  que quebra — citando também o `columnName` real, porque em brownfield a
  propriedade `password` costuma morar numa coluna `senha`. Colunas opcionais
  (`fullName`/`avatarUrl`/`disabledAt`/`passwordChangedAt`) são reportadas como
  capability desligada, nunca erro. Store não-Lucid (sem `__model`) → silencioso.
  Para isso o `lucidAccountStore` passou a expor `__model`, no mesmo idioma de
  `__mfaIssuer`/`__webauthn`/`connectionName`.

  **3. O caminho existia mas era invisível.** Nova página **Adopting an Existing
  User Table**: o mapa exato de propriedades por fluxo, a migration aditiva (sem
  drop/rename/cópia), mapeamento por `columnName` para schema em outra língua,
  `legacyVerifier` por origem (Laravel `$2y$` / Rails `$2a$` / Django
  `pbkdf2_sha256$` / node `$2b$`) com a distinção entre devolver `null` ("não é
  meu formato") e `false` ("senha errada"), e como o lazy rehash migra a base
  sozinha conforme as pessoas logam. Inclui o aviso de backfill de
  `email_verified_at` — sem ele, uma política `requireVerifiedEmail` tranca a base
  inteira no primeiro login.

  Corrigido também um snippet que quebrava em runtime em duas páginas
  (`passwords-and-migration`, `organizations`): mostravam
  `lucidAccountStore({ model: () => import('#models/user'), … })`, assinatura que
  não existe — a real é `lucidAccountStore(Model, options)`, sem overload de
  objeto.

- 813a321: Multi-tenancy: `orgId` de primeira classe no evento, `orgId`/`orgSlug`/`orgRole` na `Identity`, e o middleware `requireOrg`

  Três buracos no caminho de multi-tenancy por organização, achados ao seguir o
  fluxo inteiro (org criada → claim → contexto → RBAC escopado):

  **1. O barramento de diagnostics não dizia QUAL org.** `redactAuditEventForDiagnostics`
  dropa `metadata` inteiro por LGPD (é campo livre e carrega PII — o e-mail do
  convidado, por exemplo). Só que o `orgId` dos eventos de organização vivia
  justamente ali. Resultado: um assinante de `agora:authkit:organization.created`
  — o provisioning do `@adonis-agora/authz`, entre outros — recebia o tipo do
  evento e nada mais, o que torna o hook inútil na prática. Além disso o
  `organization.created` self-service auditava só `{ slug }`, sem id nenhum.

  `orgId` agora é campo de primeira classe do `AuditEvent`, preenchido nos 15
  call-sites de eventos de organização (`organization.deactivated` não tem org, é
  a limpeza), preservado na projeção de diagnostics junto dos demais ids opacos
  (`accountId`/`actorId`/`clientId`) e incluído no corpo do webhook. A redação de
  PII continua intacta: `email`, `ip` e `metadata` seguem fora do barramento.

  **2. A `Identity` não expunha a org.** O tenant ativo só existia em
  `identity.raw.org_id`, sem tipo, e cada app reescrevia a derivação. Agora
  `identity.orgId`, `identity.orgSlug` e `identity.orgRole` são campos da
  `Identity`, preenchidos por `buildIdentityFromClaims` (portanto nos três
  resolvers: jwt, pat e opaque). A tabela de claims aceitas — que já existia
  duplicada dentro da ponte de contexto — virou `ORG_ID_CLAIMS` +
  `deriveOrgId`/`deriveOrgSlug`/`deriveOrgRole` no `authkit-core`, e a ponte
  passou a consumi-la. Os aliases de IdPs de terceiros (`tid`,
  `organization_id`, `tenant_id`, `active_organization_id`) continuam valendo,
  agora num lugar só.

  **3. Não havia como exigir org ativa.** `RequireOrgMiddleware`
  (`@adonis-agora/authkit-client/require_org_middleware`) barra request
  autenticada mas sem tenant. Isso importa porque "logado" e "dentro de um
  tenant" são coisas distintas: sem a barreira, a request chega no controller com
  tenant indefinido e a checagem escopada do authz cai no escopo GLOBAL — o pior
  lugar para se cair por acidente. Fail-closed, com `mode: 'api'` (403
  `no_active_organization` em vez de redirect) e `oneOf` para restringir a um
  conjunto conhecido de orgs.

### Patch Changes

- Updated dependencies [813a321]
  - @adonis-agora/authkit-core@0.8.0

## 0.58.3

### Patch Changes

- cc96b9f: The package barrel no longer carries `HttpContext.adminApiKeyId` into consumers.

  `index.ts` re-exported `ACCOUNT_SESSION_KEY` from the account-auth middleware,
  and that module side-effect-imports `../augmentations.js` to type its own
  `ctx.session`. So importing anything from `@adonis-agora/authkit-server` also
  loaded this package's `declare module '@adonisjs/core/http' { adminApiKeyId?: string }`
  into the consumer's type program.

  Nothing broke, and that is the point of fixing it. `adminApiKeyId` is a name only
  this library claims, so the merge had nobody to collide with — nomenclature luck,
  not design. The sibling client package shipped the identical shape over `auth`, a
  name every app declares, and took a consumer from 24 type errors to 351 with
  nothing pointing at the cause. The next property added here should not have to be
  audited for how exotic its name happens to be.

  `ACCOUNT_SESSION_KEY` now lives in its own import-free module,
  `src/host/account_session_key.ts`, which the barrel and the nineteen internal
  call sites read from. The middleware re-exports it, so nothing about the public
  surface changes: same export, same value, same path for consumers.

  The augmentation-isolation guard was tightened to match. It asserted that no
  consumer entrypoint reaches `HttpContext.auth`; it now asserts that the barrel
  reaches **no** `HttpContext` augmentation at all, which is the bar that does not
  depend on picking safe names. Verified against a packed tarball in a consumer
  project: before, `ctx.adminApiKeyId` type-checks in an app that never asked for
  it; after, it does not — while all four container bindings still resolve through
  the provider, checked with member-level probes and a control run confirming an
  undeclared key fails.

## 0.58.2

### Patch Changes

- b97f28e: Importing the middleware no longer forces `HttpContext.auth` on your app.

  **If you pinned to 0.17.1 to get your typecheck passing, this releases you.**

  0.17.2 added `import '../../types.js'` to the middleware's emitted declarations so
  that `ctx.auth` would be typed for apps that had no declaration of their own. But
  that same file also carries the library's _unparameterised_
  `auth: Authenticator`, and `start/kernel.ts` imports the middleware — so the
  declaration entered every consumer's type program.

  `HttpContext.auth` declared twice with different types does not merge.
  TypeScript keeps whichever declaration it reached first and reports the conflict
  on the other; that conflict lands inside a `.d.ts`, where `skipLibCheck` — on in
  every AdonisJS app — discards it. The library's file is reached first through the
  kernel, so an app's own `auth: Authenticator<AppUser>` lost and `getUser()`
  collapsed to `unknown` **across the entire codebase**. One app went from 24 type
  errors to 351, another from 0 to 105, with nothing pointing at the cause.

  The two augmentations are now separate modules:

  - `container_bindings.ts` declares only `ContainerBindings['authkit.client']`, a
    key nothing else can claim. The provider and the middleware import this, so
    `containerResolver.make('authkit.client')` stays typed.
  - `types.ts` declares only `HttpContext.auth`, and **nothing in the package
    imports it**. Apps that want the library's default typing opt in with
    `import '@adonis-agora/authkit-client/types'`; apps that declare their own
    parameterised version are left alone.

  The library's middleware reads and writes `ctx.auth` through a local cast rather
  than a global declaration, so the knowledge stays inside the package.

  Nothing changes at runtime, and no app-level change is required: if you already
  declare `auth: Authenticator<AppUser>`, it now simply wins, because it is the
  only declaration in the program.

  A spec walks the emitted declaration graph and fails if any consumer entrypoint
  reaches the `HttpContext.auth` augmentation again — the monorepo's own typecheck
  compiles every file in one program and structurally cannot catch this.

  `@adonis-agora/authkit-server` was checked for the same defect and does not have
  it: it ships no `HttpContext.auth`, and its four container bindings still reach
  hosts through both the provider and the `./types` subpath. It gets the same guard
  anyway, because the thing protecting it is easy to break by accident —
  `src/host/augmentations.ts` loads the framework's own augmentations with
  `import type {} from '…'`, a form tsc erases from the emitted declarations, and
  rewriting any one of them as a bare `import '…'` would inherit
  `@adonisjs/auth`'s `HttpContext.auth` and reproduce this bug package-wide. Both
  guards now also reject a bare side-effect import of any external module from a
  shipped declaration file.

## 0.58.1

### Patch Changes

- f287ade: Widen the `@adonis-agora/*` peer ranges so they survive the peer's next minor.

  Below 1.0.0 a caret does not mean "this minor and up" — it stops at the next
  minor, so `^0.22.0` expands to `>=0.22.0 <0.23.0`. Every sibling package in this
  ecosystem ships minors constantly, which meant **all four** `@adonis-agora/*`
  peers were unsatisfiable against the current release of the package they name.
  Under npm this is not a warning: installing `@adonis-agora/authkit-server`
  alongside `@adonis-agora/durable@0.24.0` failed outright with
  `ERESOLVE — Conflicting peer dependency: @adonis-agora/durable@0.22.0`.

  Each floor was chosen from what the code actually calls, not from what the range
  happened to say:

  | peer                       | was       | now              | why that floor                                                                                                           |
  | -------------------------- | --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
  | `@adonis-agora/durable`    | `^0.22.0` | `>=0.7.0 <1.0.0` | first release with `ctx.localStep`, absent in 0.6.1                                                                      |
  | `@adonis-agora/media`      | `^0.1.0`  | `>=0.5.0 <1.0.0` | first release exporting the `./single-file` subpath the avatar uploader imports, absent in 0.4.0                         |
  | `@adonis-agora/telescope`  | `^0.1.0`  | `>=0.1.0 <1.0.0` | all five imported types are shape-identical from 0.1.0 through 0.8.1                                                     |
  | `@adonis-agora/resilience` | `^0.1.0`  | `>=0.1.0 <1.0.0` | `wrap()` has existed since 0.1.0, and the policy is duck-typed against a locally declared interface rather than imported |

  The `^0.22.0` on durable in particular came from the `ctx.step` → `ctx.localStep`
  migration and recorded the version current on that day, some fifteen minors above
  what the migration actually required.

  `@adonis-agora/authkit-sdk`'s peer on `@adonis-agora/authkit-server` gains the
  same upper bound (`>=0.10.0 <1.0.0`), which it was missing entirely — it would
  have accepted a future 1.0 with breaking changes.

  A spec now scans every package manifest and fails on a caret or tilde over a 0.x
  `@adonis-agora/*` peer, so this cannot come back quietly.

## 0.58.0

### Minor Changes

- 8f23a85: Derive `AuditEventType` from a runtime list, and declare the five events that
  were missing from it.

  The union was hand-written, and nothing checked it against the
  `audit.record({ type: … })` call sites. Five event types shipped without ever
  entering it — `login.magic_link_sent`, `session.revoked`, `account.signed_out_all`,
  `client.secret_regenerated` and `roles_catalog.updated`. A consumer writing an
  exhaustive `switch` over `AuditEventType` silently dropped all five, and
  TypeScript could not say so: the events exist only as string literals inside the
  library.

  `AUDIT_EVENT_TYPES` is now exported as a `const` array and the union is
  `(typeof AUDIT_EVENT_TYPES)[number]`. Because the list exists at runtime, a spec
  can scan `src/` for audit emissions and fail when one is not declared — which is
  what now stops the two from drifting apart again.

- 8f23a85: The roles claim no longer disappears on hosts without a `branding` block.

  The gate deciding who receives the authorization claims — `<globalRolesClaim>`,
  `org_id`, `org_slug`, `org_role` — read `config.branding ? isFirstParty(…) : false`.
  So the absence of a **theming** block meant "nobody is first-party": on any host
  that had not customised its look, every relying party received `globalRoles: []`.
  Silently, and asymmetrically, because the admin console reads roles from the
  account session rather than from a token and kept working — which is what made it
  so hard to see, on the very feature positioned as "authz is the single authority
  on roles".

  An authorization decision must not depend on whether the host picked a colour.
  The allowlist now has its own key, `firstPartyClients: string[]`, and **not
  declaring one means every registered client is first-party**. That is not a
  free-for-all: the claims are bound to the `roles` scope in the provider, so a
  client still has to be registered by an admin _and_ ask for `scope=roles`. The
  allowlist is a third, optional barrier for hosts that register third-party
  clients. `branding.firstParty` is still read as a fallback, so hosts that already
  declared it keep exactly the restriction they have today, and an explicitly empty
  list still means "nobody".

  `authkit:doctor` gains `checkFirstPartyClients`, which warns when no allowlist is
  declared and reports the list when it is. New export: `isFirstPartyClient`.

- 8f23a85: Fix the admin console's "Impersonate" button, both halves of it.

  **It could never have worked.** The panel was built from `cfg.clients`, which is
  always `[]` in a real installation — clients live in the OIDC adapter, created
  through the console, the Admin API or `authkit:clients:create`, and the resolved
  config never carries them. So the endpoint answered `404 no_token_exchange_client`
  on every host that had not kept legacy static clients. Only the test suite, which
  declared static clients, ever saw it succeed. `buildImpersonationPanel` now takes
  the candidate clients as an argument and the controller reads them from the
  adapter, falling back to static config clients for legacy hosts and for adapters
  that cannot enumerate. A confidential runtime client renders a `<CLIENT_SECRET>`
  placeholder rather than an empty secret, because the adapter cannot hand back a
  secret that was shown once at creation.

  **And the audit trail lied about it.** The endpoint recorded
  `impersonation.started` before the UI had done anything — so a request that then
  404'd, or that the admin abandoned, left a record claiming an impersonation had
  begun. Viewing the exchange parameters is not assuming an identity. The console
  now records `impersonation.panel_viewed`, emitted only once a usable panel
  exists; `impersonation` still belongs to the token-exchange handler, which is
  where an identity is actually assumed. `impersonation.started` is gone from
  `AuditEventType` — nothing emitted it under a truthful reading.

  **The UI opened a field that never existed.** `result.data.url` type-checked only
  because `ImpersonationPanel` in `@adonis-agora/authkit-react` carried an
  `[key: string]: unknown` index signature; at runtime it was always
  `window.open(undefined)`. The type is now closed over the real response, so that
  line no longer compiles, and the console renders the exchange parameters with a
  copyable request instead of trying to navigate somewhere.

- 8f23a85: Organization invitations send an email even without a `mail.onOrgInvitation` hook.

  `onOrgInvitation` was the only hook in `MailHooks` with no default-mailer
  fallback. Every other one degrades to a branded, translated email the host kit
  sends itself; this one was guarded by a bare `if (cfg.mail?.onOrgInvitation)`
  with no `else`, so a host that had not written the hook created the invitation
  row and sent nothing. The invited person was never told they had been invited,
  and nothing anywhere reported a problem.

  `sendOrgInvitationEmail` now exists alongside the other `send*Email` functions,
  with `mail.org_invitation.*` messages in both the English and pt-BR tables, and
  both HTTP call sites — the account-facing controller and the admin service — use
  the host hook when present and the library default otherwise. Delivery stays
  best-effort: a mail failure never breaks invitation creation.

  The SDK's embedded driver reached the same service through a third door and had
  to be fixed with it. Its out-of-band context now carries the container resolver
  and a logger, which is all the default mailer reads, so an invitation created
  through `authkit.organizations.invitations.create()` reaches an inbox too rather
  than reproducing the original silent failure one layer down.

  One latent bug fell out of the rework: the account controller resolved the
  organization and the issuer origin _outside_ its `try`, so a config with an
  unresolvable issuer would have thrown out of a path that must never break
  invitation creation. Both are inside the guarded block now.

### Patch Changes

- 8f23a85: Ship the module augmentations so they actually reach a consuming app.

  **The client.** `HttpContext.auth` was declared in the package's root `types.ts`,
  and nothing reachable from `build/index.d.ts` referenced that file — so TypeScript
  never loaded it in a host app and `ctx.auth` came back as `Property 'auth' does
not exist on type 'HttpContext'`, no matter what the app imported. Verified
  against packed tarballs in a scratch AdonisJS app across five wiring variants; a
  `/// <reference path>` straight at the built `types.d.ts` type-checked cleanly,
  which isolates it to reachability rather than to the declarations. The
  augmentation is now pulled in by a bare side-effect import from
  `authkit_middleware` — the middleware that actually assigns `ctx.auth`, and the
  one `configure` registers.

  Putting that import in `index.ts` was considered and rejected: apps that hand
  `ctx.auth` to `@adonisjs/auth` through `authkitClientGuard` would then load two
  competing `HttpContext.auth` declarations, and because `skipLibCheck` is on in
  every AdonisJS app the conflict is not reported — one simply wins by include
  order. Anchoring on the middleware keeps the two owners of `ctx.auth` mutually
  exclusive, the same way `@adonisjs/auth` does with its own
  `initialize_auth_middleware`.

  **The server** was a smaller problem than it first looked. Hosts _were_ getting
  `app.container.make('authkit.server')` typed all along, because the service
  provider carried its own copy of the `ContainerBindings` declaration and every
  host registers the provider. What was broken is that `exports["./types"]` pointed
  at the barrel rather than at the built `types.js`, so importing
  `@adonis-agora/authkit-server/types` gave `Property 'authkit.server' does not
exist on type 'ContainerBindings'`.

  Retargeting that subpath exposed a second problem: the root `types.ts` declared
  one binding while the provider declared four, so the newly-live subpath was a
  partial view. Two binding tables with nothing checking they agree is how they
  drifted in the first place, so there is one table now — in `types.ts`, with the
  provider reaching it through a side-effect import.

  **`adonisjs.types` covers neither package.** No version of `@adonisjs/core`,
  `@adonisjs/assembler` or `@adonisjs/application` in this repo's dependency tree
  reads that package.json field. It is an AdonisJS 5 leftover, left alone.

## 0.57.1

### Patch Changes

- 1f15367: Point `homepage` and `bugs.url` at the repository's current name.

  The repository was renamed to `adonis-agora-authkit`; `repository.url` followed,
  `homepage` and `bugs.url` did not. Every package therefore shipped a manifest
  that disagreed with itself, and the "Repository"/"Homepage" links on npm leaned
  on GitHub's rename redirect — which lasts only until someone claims the old
  name. All three fields now name the same repository.

- 1f15367: Declare `onAccountExpirationWarning` in the `MailHooks` interface.

  `authkit:expire-scan` has always called `mail.onAccountExpirationWarning({ email, expiresInDays })`
  before deactivating an inactive account, but the hook was never declared on
  `MailHooks` — the call site reads the config through `Record<string, any>`, so
  nothing checked it. A host that supplied the hook got no type for its payload,
  and a host that mistyped the key got no error; the docs, having no type to read,
  documented a different payload entirely.

  The hook is now part of the interface with its real payload, so editors complete
  it and a wrong shape fails the build.

- 1f15367: Stop the `AuthHostOptions` docblocks telling hosts to mirror policy options.

  `social`, `rateLimit`, `sudoMethods` and the on/off of `admin`/`adminApi` are
  policy: once `defineConfig` declares one, `registerAuthHost` ignores the matching
  argument, warns on boot, and lists the key in `AuthHostRouteMap.overriddenByConfig`.
  The docblocks still said "mirror `rateLimit` from config/authkit.ts" and "when
  enabled, the host must also pass `admin: true`" — advice that now produces a
  boot warning and an argument with no effect.

  Each affected docblock now states the real precedence, and the `admin`/`adminApi`
  entries spell out the two axes: the on/off is policy (config wins and locks),
  the prefix is structural (the argument still wins).

- 1f15367: Fix the `schema` docblock, which under-counted the auto-managed tables.

  It listed six (`authkit_oidc_payloads`, `auth_settings`, `auth_password_history`
  "and the three organization ones"), while `TABLES` in `schema/ensure.ts` has
  eight — `auth_mfa` and `auth_session_revocations` were missing. A reader sizing
  up what `autoManage: false` puts on their plate got the wrong answer. The
  docblock now names all eight and points at the array that actually decides,
  and calls out `authkit_keystore` as created on demand by `LucidKeystoreVault`
  rather than by this mechanism.

- 1f15367: `SettingLockedError`'s message is in English.

  The message is not an internal log line: the Admin API's write path turns the
  error into a `423 Locked` response and puts the text in the JSON body, where an
  operator or an integrator reads it. It was Portuguese, in an otherwise
  English-facing API. The `code` (`E_SETTING_LOCKED`) and the `key` property are
  unchanged, so anything matching on those is unaffected.

- Updated dependencies [1f15367]
  - @adonis-agora/authkit-core@0.7.1

## 0.57.0

### Minor Changes

- bcd92de: **impersonation_session: renova o access token expirado via refresh token.**

  O `startImpersonation` falhava com `Token exchange failed: 400` quando o access
  token do admin (curto, ~15min) expirava antes do token-exchange RFC 8693 — o
  admin precisava relogar a cada expiração. Agora:

  - `rememberRefreshToken(ctx, refreshToken)` guarda o refresh token (do scope
    `offline_access`) na sessão, junto do access token.
  - `refreshAccessToken(ctx, params)` renova o access token via refresh grant
    (RFC 6749 §6), rotacionando o refresh token quando o IdP emite um novo.
  - `startImpersonation` detecta o 4xx do exchange (token expirado), renova via
    refresh e tenta de novo automaticamente — sem forçar relogin.

  O app RP deve pedir `offline_access` no scope do login e chamar
  `rememberRefreshToken` no callback OIDC junto de `rememberAccessToken`.

## 0.56.0

### Minor Changes

- 685dca1: durable: workflows LGPD (export/deleção de conta) migram para `ctx.localStep` — piso do peer `@adonis-agora/durable` sobe para `^0.22.0`

  Os dois workflows duráveis (`defineAccountExportWorkflow`, `defineAccountDeletionWorkflow`)
  usavam `ctx.step('nome', async () => { ... })` para rodar cada etapa do cascade
  IN-PROCESS — coleta/persistência do export, snapshot/revoke/delete do cascade de
  deleção. Isso funcionava no `@adonis-agora/durable@0.2.0` (o peer com que o
  authkit foi construído), mas o engine mudou o contrato: `ctx.step` virou o
  ÚNICO primitivo de dispatch remoto — sempre roteia por `callRemote` para um
  handler registrado por nome — e o corpo passado deixou de ser executado; ele é
  tratado como o `input` da chamada. Bumpar o peer para `^0.22.0` sem migrar o
  authkit deixava os dois workflows presos em `suspended` para sempre (nenhum
  worker jamais registrado sob os nomes `collect`/`audit`/`snapshot`/etc.) — 5
  testes do pacote pegavam exatamente isso.

  A correção real não é reescrever os steps como handlers remotos: o engine
  mantém, à parte, `ctx.localStep(nome, fn, opts)` — o sucessor direto do
  `ctx.step` local pré-0.8.0, checkpointado e substituído no replay sem nunca
  sair do processo. Os dois workflows trocam `ctx.step` por `ctx.localStep` em
  todos os 15 call sites (mesmos nomes de etapa, mesma ordem, mesmos efeitos
  colaterais — só a chamada mudou), e a interface estrutural `DurableStepCtx`
  (que evita acoplar o build ao peer opcional) segue o mesmo rename.

  Minor: em 0.x é o bump que sinaliza quebra, e forçar 1.0.0 daria um sinal de
  estabilidade que o pacote não está declarando. O `peerDependencies` sobe junto
  (`^0.2.0` → `^0.22.0`) — `ctx.localStep` não existe no engine antigo, então a
  combinação NOVO authkit + peer velho não resolve (o range de peer já barra
  isso). Quem usa o modo durável (`accountLifecycle.durable`) precisa subir
  `@adonis-agora/durable` para `^0.22.0` neste mesmo deploy.

## 0.55.2

### Patch Changes

- 41fb438: impersonation: `stopImpersonation` preserva o `admin_access_token` do admin

  Antes, sair da personificação limpava o `admin_access_token` da sessão junto
  com o `impersonator_user_id`. Como o `startImpersonation` exige o access token
  do admin como `subject_token` do token-exchange, a PRÓXIMA personificação
  falhava com "No admin access token in session; call rememberAccessToken after
  login" — o admin precisava relogar a cada ida e volta.

  O token é do ADMIN (não do alvo) e o admin segue logado após o stop, então
  preservá-lo é seguro: o token segue curto (TTL do access token do RP) e o
  logout do app (`ctx.session.clear()`) continua limpando a sessão inteira.
  `stopImpersonation` agora só remove `impersonator_user_id`.

## 0.55.1

### Patch Changes

- f8e3f7d: token-exchange: gate do ator passa a resolver roles via `resolveTokenRoles` e aceitar allowlist `adminRoles`

  O gate de impersonation (RFC 8693) checava `actor.globalRoles.includes('ADMIN')` —
  a coluna `globalRoles` do authkit — ignorando o `resolveTokenRoles` que o resto
  da lib usa (o console admin via `resolveAccountRoles`, e o claim `roles` na
  mintagem). Para um host que gerencia papéis num store próprio (ex.:
  `@adonis-agora/authz`), `globalRoles` fica vazio e **nenhum admin conseguia
  personificar** (sempre `invalid_grant` 400).

  Mudanças:

  - **Ator**: as roles do admin são resolvidas pela mesma fonte do claim — o hook
    `resolveTokenRoles` quando configurado, senão `globalRoles` (comportamento
    histórico preservado).
  - **Allowlist**: nova dep `adminRoles` (default `['ADMIN']`). A checagem passa a
    ser "alguma role do ator ∈ allowlist". O `oidc_service` já injeta
    `config.admin.roles` — hosts com papel próprio (ex.: `admin` minúsculo) só
    precisam configurar `admin: { roles: ['admin'] }`. `adminRole` singular segue
    aceito como alias de back-compat.

## 0.55.0

### Minor Changes

- 92580af: `admin.impersonation` vira um interruptor de verdade — antes era um controle que não fazia nada

  **O que estava errado.** `admin.impersonation` aparecia como um controle
  nomeado da lib, mas não existia como entrada de config: `AdminConfigInput`
  declarava só `enabled` e `roles`, e `resolveAdmin` devolvia
  `impersonation: false` HARDCODED, ignorando qualquer input. As consequências
  eram as duas piores possíveis, cada uma no sentido oposto:

  - **O painel de impersonation do console admin era código morto.**
    `console_impersonation_controller.ts` recusa com 404 quando
    `!cfg.admin.impersonation` — e como a flag era sempre `false`, ninguém no
    mundo conseguia habilitar aquele endpoint.
  - **O grant de impersonation era sempre ligado, sem interruptor.** O grant
    RFC 8693 `urn:ietf:params:oauth:grant-type:token-exchange` era registrado
    INCONDICIONALMENTE no provider (`src/provider/oidc_service.ts`), independente
    da flag. Um operador que lesse `admin.impersonation` acreditaria, com toda a
    razão, poder governar impersonation. Não podia: não havia como desligar.

  **O que mudou.** `impersonation?: boolean` agora é declarável no
  `defineConfig({ admin: { … } })`, é lido pelo `resolveAdmin` e governa as DUAS
  superfícies com uma única declaração: com `false`, o grant token-exchange
  deixa de ser registrado no provider (o token endpoint responde
  `unsupported_grant_type`, o grant não existe) E o painel do console responde 404. É um kill switch, não um esconde-UI.

  Declarar a chave também trava a setting de runtime `admin_impersonation`
  (config vence, a UI/Admin API não altera mais o valor) — o lock já existia em
  `src/host/config_locks.ts` mas apontava para uma chave que o tipo não permitia
  escrever.

  **O default é `true`: NENHUM host existente muda de comportamento.** O grant
  sempre foi registrado incondicionalmente, e há hosts que o consomem a partir do
  PRÓPRIO `/admin`, sem montar o console desta lib. Um default `false` os
  quebraria em runtime, em silêncio — o grant simplesmente sumiria. Então o
  default preserva exatamente o comportamento de hoje.

  **Quem quer impersonation desligada agora tem de dizer isso explicitamente:**

  ```ts
  defineConfig({
    admin: { enabled: true, impersonation: false },
  });
  ```

  **Deferido para um major:** virar o default para `false`
  (secure-by-default). É uma quebra de comportamento em runtime para hosts que
  nunca declararam a chave, e não cabe num minor.

- 762c90b: Adiciona expiração aos tokens de verificação de e-mail (cadastro) e de troca de e-mail — antes válidos para sempre

  **Segurança.** `emailVerificationToken` (verificação de cadastro) e o token
  `ec:` de troca de e-mail nunca expiravam — eram os únicos tokens desta lib sem
  janela de validade (reset de senha: 1h; magic link: 15min; OTP: janela
  configurável). Isso importa mais para a troca de e-mail, porque
  `confirmEmailChange` REESCREVE o identificador de recovery da conta (o e-mail
  usado por reset de senha e magic-link login); um link de confirmação enviado
  anos atrás, esquecido numa caixa de entrada antiga, continuava funcionando
  hoje.

  **Correção.** A deadline (`exp`, epoch ms) agora vai embutida DENTRO do
  próprio token, não numa coluna nova — esta lib não é dona da tabela `users`
  (ver header de `src/schema/ensure.ts`), então não pode adicionar uma coluna
  `emailVerificationExpiresAt` como o reset de senha tem. Isso só é seguro
  porque o token já é hasheado em repouso (mesma mudança que fechou o
  plaintext-at-rest para reset/magic-link): o lookup reconstrói o valor de DB a
  partir do token bruto recebido e busca por IGUALDADE — se o `exp` for
  adulterado pelo cliente, o valor reconstruído não bate com nenhuma linha, e é
  esse MATCH (não uma assinatura separada) que prova que o `exp` não foi
  mexido. Um `exp` ausente ou não-parseável conta como EXPIRADO (fail-closed),
  o mesmo padrão já usado no reset de senha (`!row.passwordResetExpiresAt || ...`).
  Como efeito colateral de reusar o hashing, o token `ec:` também deixa de ser
  gravado em claro na coluna `emailVerificationToken`.

  As duas janelas de validade são configuráveis via `emailTokens` nas opções do
  `lucidAccountStore`/`lucidStores` (`verificationTtlHours`, default 24h;
  `changeTtlHours`, default 1h — mesma janela do reset de senha, por reescrever
  o identificador de recovery).

  **Consequência da atualização:** todo link de verificação de e-mail ou de
  troca de e-mail pendente no momento do upgrade passa a ser recusado —
  tokens gravados por versões anteriores não carregam `exp` nenhum, e a
  ausência conta como expirado (deliberado, não é regressão). Usuários no meio
  desses fluxos precisam solicitar um novo link. **Nenhuma migração no host é
  necessária** — a deadline vive dentro do valor já gravado na coluna
  existente, não numa coluna nova.

- 27a6a28: Aplica o gate de status de conta (disabled/expired) em TODOS os caminhos de login passwordless, não só no de senha

  **Segurança.** `isDisabled`, `isPasswordExpired` e `isAccountExpired` eram
  checados em um único lugar: `attemptPasswordLogin`. Todo outro jeito de
  completar o login — magic link, código OTP por e-mail e passkey (incluindo o
  modo passkey-first) — chamava `completeLogin` direto, sem consultar o status
  da conta. Um admin que desabilita uma conta pelo console acredita ter revogado
  o acesso; em um deployment passwordless (que esta lib suporta explicitamente
  via `passwordless.magicLink`, `passwordless.passkeyFirst` e `login.otp`), o
  botão "desabilitar" não tinha efeito algum — a conta continuava logando pelo
  magic link, pelo código, ou pela passkey.

  **Correção.** O gate de status foi extraído de `attemptPasswordLogin` para
  `assertAccountEnabled`/`assertAccountNotExpired`/`assertLoginAllowed`
  (`src/host/login_attempt.ts`, todos exportados), preservando exatamente o
  mesmo probe de capacidade (`supportsAccountStatus`) e os mesmos eventos de
  auditoria (`login.failure` com `reason: 'disabled'`,
  `password.expired_change_forced`, `account.expired_login_blocked`) do fluxo de
  senha. Magic link, OTP e passkey agora chamam esse gate imediatamente antes de
  `completeLogin`, cada um re-renderizando o erro na sua própria convenção
  (magic link e OTP re-renderizam a view `login`; passkey re-renderiza
  `mfa-challenge`) — o mesmo padrão já usado pelo gate de e-mail não verificado
  nesses fluxos. O login social (`social_controller.ts`) também passou a checar
  o gate antes de completar o login e, adicionalmente, ganhou auditoria de falha
  de login pela primeira vez (não existia nenhuma antes desta mudança).

  **Consequência da atualização:** contas desabilitadas ou com
  `password_expiration`/`account_expiration` vencidos deixam de completar login
  por magic link, OTP, passkey ou social — onde antes conseguiam. Hosts cujo
  `accountStore` não implementa a capacidade de status (`supportsAccountStatus`
  retorna false) não são afetados: o gate degrada para "permitido", exatamente
  como já acontecia no fluxo de senha.

  **Limitação conhecida (não fechada nesta mudança):** o alvo de um
  token-exchange (impersonation, `src/provider/token_exchange.ts`) agora aceita
  um `accountStore` opcional em `TokenExchangeDeps` para recusar impersonar uma
  conta desabilitada, e a lógica está coberta por teste isolado — mas o ÚNICO
  call site de produção (`registerTokenExchange` em
  `src/provider/oidc_service.ts:158`) ainda não passa esse campo. Até esse
  1-line de wiring ser adicionado, impersonar uma conta desabilitada via
  token-exchange continua funcionando como antes desta mudança. Ver plano
  `plans/003-account-status-gate-all-login-paths.md` para o detalhe.

- 1cd2b40: Hasheia (sha256) os tokens de reset de senha e magic link em repouso — antes eram gravados em texto claro

  **Segurança.** `passwordResetToken` guardava reset de senha, magic link (`ml:`)
  e magic link com OTP (`ml2:`) EM TEXTO CLARO, e as três leituras eram por
  igualdade/`LIKE` direto contra esse valor. Qualquer leitura da tabela de
  usuários — um dump de backup, uma réplica de leitura, uma ferramenta de
  suporte, um DBA, ou um SQL injection no host — devolvia credenciais
  diretamente usáveis para logar como (ou resetar a senha de) qualquer conta com
  um token pendente. O token de desbloqueio OTP, na MESMA coluna, já seguia o
  padrão correto (`prefix + sha256(raw)`); reset e magic link eram os únicos
  fluxos fora do padrão.

  **Correção.** Os três fluxos agora armazenam `prefix + sha256(<parte
aleatória>)` em vez do token bruto:

  - Reset de senha: sem prefixo, armazena só o hash.
  - Magic link (`ml:`): o prefixo `ml:` continua em CLARO — só a parte aleatória
    é hasheada.
  - Magic link com OTP (`ml2:`): o slot é um composto
    (`ml2:<linkToken>:<codeHash>:<codeExpMs>:<attempts>`) parseado pelo código e
    buscado por `LIKE` de prefixo (a URL carrega só `ml2:<linkToken>`, não o
    slot inteiro). Só o segmento `linkToken` é hasheado; `codeHash` já era
    `sha256(uid:code)` e não é re-hasheado.

  Os guards de discriminação de fluxo (`consumePasswordResetToken` recusando
  `ml:`/`ml2:`; `consumeMagicLinkToken` recusando o que não é `ml:`) continuam
  funcionando — eles leem o prefixo, que permanece em texto claro.

  **Consequência da atualização:** links de reset de senha e magic links
  pendentes na hora do deploy são invalidados (o valor gravado muda de formato).
  O raio de impacto é limitado — reset expira em 1h, magic link em 15min — então
  na prática só afeta quem tinha um link em voo no momento exato do deploy;
  basta pedir um novo.

- 86a41ea: Constrói os links emailados (reset de senha, magic link, desbloqueio OTP, convites de organização, verificação/troca de e-mail, avisos de segurança) a partir do `issuer` configurado, não mais do header `Host` da request — fecha um vetor de password-reset/magic-link poisoning

  **Segurança.** Dezesseis pontos em nove arquivos montavam a origem do link
  emailado concatenando `ctx.request.protocol()` + `ctx.request.host()`.
  `Request.host()` reflete o header `Host` (ou `X-Forwarded-Host` sob proxy
  confiável) — ambos client-supplied. Um atacante capaz de alcançar o servidor
  diretamente (comum quando o load balancer na frente não fixa `Host`) podia
  submeter um pedido de reset de senha ou magic link para o e-mail de uma
  vítima com um `Host` forjado à sua escolha. A vítima recebia um e-mail
  genuíno do sistema real cujo link apontava para infraestrutura controlada
  pelo atacante — um token de autenticação ou de reset válido de uso único
  entregue de bandeja. Isso cobre reset de senha, magic link, desbloqueio OTP e
  convites de organização.

  **Correção.** Novo helper `authkitOrigin(cfg)`
  (`src/host/origin.ts`) deriva a origem canônica de `new URL(cfg.issuer).origin`
  — a mesma origem que a lib já usa para o `rpId`/`origin` do WebAuthn. Os 16
  sites foram classificados um a um (redirects em voo e usos de
  `request.ip()`/`request.header()` para audit/geo ficaram de fora — não
  constroem links emailados) e os 11 que estavam em controllers passaram a usar
  o helper diretamente; os 5 que estavam em `default_mailer.ts`
  (`sendNewLoginEmail`, `sendNewDeviceLoginEmail`, `sendEmailChangeNoticeEmail`,
  `sendEmailChangedCompletedEmail`, `sendSecurityNoticeEmail`) passaram a
  receber `cfg: ResolvedServerConfig` como parâmetro adicional (breaking a nível
  de API interna — hosts que chamam esses exports diretamente, fora dos fluxos
  padrão da lib, precisam passar `cfg`).

  **Comportamento para deployments multi-hostname.** Hosts que servem o MESMO
  issuer sob múltiplos hostnames públicos legítimos vão ver os links emailados
  normalizarem para o hostname do issuer, em vez de seguir o `Host` da request
  como antes. Para esse caso, foi adicionado o escape hatch opcional
  `mail.origin` em `config/authkit.ts`: quando presente, sobrepõe o issuer como
  origem dos links emailados.

  **Prova por mutação:** reverter isoladamente a conversão do reset de senha e
  a do magic link (uma de cada vez) faz os testes de "forged Host" correspondentes
  falharem; com a conversão restaurada, ambos passam — ver
  `tests/host/issuer_based_email_links.spec.ts`.

  **Relacionado e deliberadamente não corrigido aqui** (ver
  `plans/004-issuer-based-email-links.md`): `src/provider/build_provider.ts:273`
  define `provider.proxy = true` incondicionalmente, tornando
  `X-Forwarded-Proto`/`X-Forwarded-Host`/`X-Forwarded-For` autoritativos para os
  endpoints OIDC independente do `trustProxy` do host — mesma família de
  problema, correção separada. Tokens de reset/magic-link em texto plano na
  tabela de contas e tokens de verificação/troca de e-mail sem expiração
  também são achados relacionados, não fechados nesta mudança.

- 962257b: Host passwordless deixa de ficar TRANCADO fora de toda operação sob sudo — o default finalmente mudou

  **Se o seu `config/authkit.ts` tem `authMethods: { password: false }` ou
  `passwordless: { signup: true }` e a sua chamada a `registerAuthHost` NÃO passa
  `sudoMethods`, você tem este bug agora, em produção, em TODA versão anterior a
  esta.** São dez segundos de conferência e vale a pena fazê-la antes de continuar
  lendo.

  ## O que estava quebrado

  Sudo mode (`requireSudo`) só aceitava **senha** ou **passkey** por padrão. As duas
  exigem uma credencial cadastrada ANTES. Num host passwordless não existe nenhuma:

  - quem entrou por magic link ou OIDC não tem senha — e o signup passwordless
    ainda grava um hash aleatório inutilizável na coluna, então a tela mostrava um
    campo de senha que ninguém no mundo conseguia preencher;
  - quem nunca cadastrou passkey não tem passkey;
  - **e cadastrar passkey exige sudo.**

  Resultado: essas contas ficavam permanentemente fora de **exportar os próprios
  dados (LGPD), excluir a conta, ligar MFA, criar/revogar Personal Access Tokens e
  trocar o e-mail** — inclusive fora do cadastro de passkey, que é o único caminho
  que destravaria o resto. Deadlock fechado, e era o comportamento DEFAULT.

  O `0.46.0` publicou o SPI `SudoMethod` exatamente para resolver isto, e o
  changelog dele descreve o deadlock nestes termos. Mas **o default não mudou**: o
  `oidcStepUp` e o `magicLink` existiam e ninguém os ligava. Quem soubesse
  configurar ficava bem; quem herdasse os defaults continuava bricado. Publicar uma
  capacidade não é publicar um conserto — atualizar para 0.46/0.47 não corrigia
  nada. Esta versão é a que corrige.

  ## O que mudou por padrão

  1. **`registerAuthHost` passa a montar as rotas de `magicLink()`** junto com as de
     `password()`/`passkey()`. `oidcStepUp` não pode entrar nos defaults (exige uma
     URL do host), então o magic link de sudo é o único método sem credencial
     prévia que a lib consegue montar sozinha.

  2. **Montar não é oferecer.** O que a tela `/account/confirm` oferece — e o que os
     handlers aceitam, pela mesma função, para que os dois lados não possam
     divergir — passa a ser derivado do config resolvido:

     | seu config                         | métodos de sudo por padrão                   |
     | ---------------------------------- | -------------------------------------------- |
     | senha ligada (a maioria)           | `[password, passkey]` — **idêntico a antes** |
     | `authMethods: { password: false }` | `[passkey, magicLink]`                       |

     Um host com senha **não** passa a oferecer step-up por e-mail a quem nunca
     pediu; o endpoint do magic link fica montado e inerte. Um host que declarou
     não ter senha para de mostrar o campo de senha (naquele deployment ele é uma
     opção que não pode dar certo) e ganha um método que a conta consegue
     satisfazer.

  3. **`sudoMethods.magicLink()` não depende mais do hook `mail.onSudoLink`.** Sem o
     hook, o próprio host-kit envia o e-mail pelo mailer default do app
     (`@adonisjs/mail`), com o seu branding e i18n — a mesma postura de todo outro
     e-mail da lib (reset de senha, verificação, magic link de login). Antes a
     ausência do hook tornava o método INDISPONÍVEL, e era isso que fazia o
     conserto do deadlock depender de alguém ter escrito um hook à mão. O hook
     continua tendo prioridade quando declarado. Novas chaves de i18n:
     `mail.sudo_link.*` (`en` e `pt-BR`), sobrescrevíveis como qualquer outra.

  4. **Aviso alto no boot** (`console.warn`, não erro — nada deixa de subir) quando
     o seu `sudo.methods` declarado não tem um único método satisfazível por conta
     sem senha. Ele nomeia a config que disparou e as duas saídas. Só dispara com
     `sudo.methods` DECLARADO, com deployment passwordless, e quando todos os
     métodos da lista são built-in deste pacote — diante de um método customizado
     ele se cala, porque não tem como saber se aquele exige credencial prévia.

  ## O que NÃO mudou

  - **Host com senha e sem `sudoMethods`: nada muda na experiência.** A tela segue
    oferecendo exatamente `password` + `passkey`, na mesma ordem.
  - **Se você passa `sudoMethods` (ou declara `sudo.methods`), você não é afetado —
    e continua tendo de resolver isto por conta própria.** A lista é sua, ela
    SUBSTITUI os defaults, e a derivação acima **não a toca em nenhuma direção**.
    Se o seu host é passwordless e a sua lista é `[password(), passkey()]`, os seus
    usuários seguem trancados: acrescente `sudoMethods.oidcStepUp({ url:
'/auth/step-up' })` (reautenticação no seu IdP, com o callback chamando
    `completeSudo`) ou `sudoMethods.magicLink()`. É esse o caso que o aviso do item
    4 grita no boot.
  - Nenhuma assinatura pública mudou; nenhuma rota existente mudou de path.
  - O token do magic link de sudo continua sendo **outro** token, de escopo sudo:
    `randomBytes(32)`, hasheado na sessão que o pediu, uso único, 5 minutos,
    vinculado à conta emissora, e nunca autentica ninguém. Nada é compartilhado com
    o token de login — só a infraestrutura de ENTREGA do e-mail.

  ## Limite conhecido

  O aviso do item 4 só vê a lista que passou pelo **config**. Um host que declare
  `sudoMethods` apenas no argumento de `registerAuthHost(router, { … })` não é
  coberto: o registro de rotas acontece antes de o config lazy resolver, e
  `authMethods` vive no config. É o caso de quem escreveu a lista à mão — não o de
  quem herdou os defaults, que é quem o aviso existe para pegar.

- 0da4974: Novo `realAccountId(ctx)` — o id do humano real, para checagens de permissão que impersonation não pode enganar

  **Se o seu app tem um role check, leia isto.** Durante uma impersonation ativa,
  `getAccountId(ctx)` devolve a conta **PERSONIFICADA**, não o admin que a
  personificou. Isso é correto para "como qual conta este request está agindo?" —
  e é a entrada **ERRADA** para "esta pessoa pode fazer isto?". Um gate escrito
  como `hasRole(getAccountId(ctx), 'admin')` erra nos dois sentidos: entrega os
  privilégios do admin a quem está sendo personificado (quando o alvo é admin) e
  tira do admin real o próprio acesso (quando não é).

  **O padrão que isto substitui.** Auditando um app real encontramos a mesma
  expressão copiada à mão em quatro gates de autorização de produção — o
  `governanceAuthorize` do agent, o gate do dashboard durable, o middleware de
  `/admin` e o listener que concede role:

  ```ts
  const realId = impersonationState(ctx).impersonatorId ?? getAccountId(ctx);
  ```

  Um dos quatro carregava um comentário avisando que inverter a ordem do `??`
  removeria a proteção. Expressão de segurança cuja correção depende da ordem dos
  operandos, copiada em quatro arquivos, é uma API da lib que ainda não tinha
  nome. Agora tem:

  ```ts
  import { realAccountId } from "@adonis-agora/authkit-server";

  const id = realAccountId(ctx);
  if (!id || !(await authz.hasRole(id, "admin"))) throw new Error("forbidden");
  ```

  ```
  impersonation ativa  → o id do impersonator (o admin real)
  sem impersonation    → o id da conta logada
  sem sessão           → null
  ```

  **Qual dos dois usar.**

  | Pergunta                                                                                              | Helper               |
  | ----------------------------------------------------------------------------------------------------- | -------------------- |
  | "esta pessoa pode fazer isto?" (role, permissão, aprovação, auditoria de quem agiu)                   | `realAccountId(ctx)` |
  | "como qual conta este request está agindo?" (queries com escopo no alvo, UI, banner de impersonation) | `getAccountId(ctx)`  |

  **`getAccountId` não mudou** — nada no seu app quebra com esta versão. Isto é
  uma adição: o comportamento efetivo/aparente dele é contrato do qual a UI, o
  banner e as queries com escopo no alvo dependem. A migração é sua: troque
  `getAccountId` por `realAccountId` nas decisões de autorização, e só nelas.

- e5eb447: Uma convenção só de montagem de rotas: config E função, com uma regra de precedência

  **A regra, em uma frase:** argumento omitido HERDA do config; chaves
  ESTRUTURAIS (`mountPath`, prefixos, quais telas montar, `accountLoginUrl`) o
  argumento vence; chaves de POLÍTICA (`social`, `rateLimit`, `sudoMethods` e o
  liga/desliga de `admin`/`adminApi`) o **config vence e trava** quando o
  `defineConfig` as declara — um `start/routes.ts` não pode afrouxar o que o
  arquivo de config permite, senão o config deixa de ser auditável.

  **A mudança de comportamento mais provável de surpreender:** argumentos
  omitidos agora herdam do config em vez de caírem no default da lib. Em
  concreto, `config.sudo.methods` passa a decidir também o que é **MONTADO** —
  antes decidia só o que a tela oferecia e o que os handlers aceitavam, e a lista
  tinha de ser repetida em `registerAuthHost(router, { sudoMethods })`. Se você
  mantinha as duas listas, pode apagar a do `start/routes.ts`. Se elas
  divergiam, o que vale agora é a do config (era ela que já valia em runtime; o
  que mudava era só quais endpoints existiam, e os que sobravam falhavam
  fechados). Passar `sudoMethods` na chamada com `config.sudo.methods` presente
  passa a ser ignorado, com aviso nomeando a chave.

  **Novidades:**

  - `defineConfig({ routes })` — auto-montagem opcional. `true` ou um objeto faz
    o provider montar as rotas no boot chamando **a mesma** `registerAuthHost`
    exportada (não há segunda implementação); ausente ou `false` mantém o
    comportamento atual (você chama no `start/routes.ts`). Auto-montar E chamar à
    mão agora lança um erro explicando qual dos dois remover, em vez do
    `route name already exists` do AdonisJS.
  - `registerAuthHost` devolve o `AuthHostRouteMap` resolvido (prefixos, path de
    cada tela do console de conta, base da JSON API, telas montadas, rotas
    nomeadas, métodos de sudo montados). Entregue-o ao frontend — um override de
    `accountRoutes.paths` era meio recurso enquanto os `href`s do React tinham de
    ser atualizados à mão.
  - Divergências de política aparecem em `AuthHostRouteMap.overriddenByConfig` e
    como `console.warn` no boot; nunca são ignoradas em silêncio.

- ac19e73: Aplica a política `account_expiration` também no login social — antes só `disabled` valia ali

  **Segurança.** O callback do login social (`AuthSocialController#callback`)
  chamava o gate de status compartilhado (`assertLoginAllowed`) **sem
  `settings`**. Como `assertAccountNotExpired` guarda as duas checagens de
  expiração atrás de `if (settings)`, o login social aplicava `disabled` e nada
  mais. Uma conta bloqueada pela política `account_expiration` (não loga há mais
  de `inactiveDays`) continuava entrando pelo "Continue with Google" — a política
  valia no login por senha, magic link, OTP e passkey, e falhava exatamente no
  caminho em que ninguém olha. Um operador que liga `account_expiration` acredita
  que ela vale em todos os caminhos de login.

  **Correção.** O callback agora resolve os runtime settings pelo caminho
  canônico e os passa ao gate. O helper NON-NULL que faz isso
  (`resolveRuntimeSettings` + degradação para um `RuntimeSettings` no-op) era
  privado do `interaction_controller`; foi movido para
  `src/host/runtime_settings.ts` como `resolveRuntimeSettingsOrNoop` e agora é
  compartilhado pelos dois controllers, em vez de copiado.

  **Consequência da atualização:** contas expiradas pela política
  `account_expiration` deixam de completar o login social — onde antes
  conseguiam. O evento de auditoria `account.expired_login_blocked` passa a ser
  emitido também por este caminho.

  **`password_expiration` não passa a valer aqui — de propósito.** Nenhuma senha é
  usada no login social e este controller não renderiza a etapa de troca
  obrigatória (`step: 'password_expired'`): o único caminho até ela passa por
  `attemptPasswordLogin`, que só classifica a expiração DEPOIS de a senha correta
  ser verificada. Recusar por senha vencida num fluxo sem senha não teria para
  onde mandar o usuário, então o callback passa `passwordless: true` ao gate e
  apenas essa checagem é pulada. O que este caminho aplica é `disabled` e a
  expiração de conta por inatividade.

  **Hosts sem a tabela `auth_settings` não são afetados:** a resolução degrada
  para um `RuntimeSettings` no-op, toda leitura vira null e o comportamento é
  idêntico ao anterior (login social conclui normalmente).

- 14dcb20: A setting de runtime `admin_impersonation` passa a ter leitor — governa o painel do console

  `resolveEffectiveAdminImpersonation` existia, a key `admin_impersonation` podia
  ser escrita pelo console/Admin API/CLI, travada pelo `defineConfig` e validada —
  e **nenhum caminho de produção a lia**. Os únicos referenciadores eram testes e o
  CLI de settings. Ou seja: o admin mexia num interruptor que não fazia nada.

  `src/host/admin_console/console_impersonation_controller.ts` agora consulta a
  setting. As duas camadas são propositalmente assimétricas:

  1. `config.admin.impersonation` decide se a CAPACIDADE existe. É decisão de boot:
     é ela que registra (ou não) o grant RFC 8693 no provider OIDC. Uma setting de
     runtime não desregistra rota que nunca foi registrada.
  2. `admin_impersonation` decide se o CONSOLE OFERECE o painel. Decisão de
     runtime, mudável sem redeploy.

  **A setting só APERTA, nunca AFROUXA.** Duas barreiras independentes: o gate de
  config é checado ANTES dela (`impersonation: false` → 404 mesmo com a setting em
  `true`), e declarar `admin.impersonation` no `defineConfig` TRAVA a key, fazendo
  `getSetting` devolver null e o resolver cair no valor do config. Config > runtime,
  a mesma precedência do resto da lib.

  **Consequência da atualização:** em instalações que NÃO declaram
  `admin.impersonation` no `defineConfig` (a capacidade fica ligada por
  back-compat) e que já têm `admin_impersonation: { enabled: false }` gravado em
  `auth_settings`, o painel do console passa a responder 404 — antes o valor era
  ignorado. O grant RFC 8693 em si não muda: quem chama o token endpoint direto
  segue funcionando. Sem a tabela `auth_settings`, nada muda (fail-safe → config).

### Patch Changes

- 37562df: Ativa de fato o gate de status no token-exchange (impersonation) — ele estava INERTE

  **Segurança.** A mudança anterior (ver
  `gate-account-status-passwordless-logins`) adicionou um `accountStore` opcional
  a `TokenExchangeDeps` e uma checagem de status do `requested_subject` dentro de
  `src/provider/token_exchange.ts`. A lógica estava correta e coberta por teste —
  mas o ÚNICO call site de produção, `registerTokenExchange(provider, { … })` em
  `src/provider/oidc_service.ts`, nunca passava esse campo. Como o campo é
  opcional e degrada para "permitido" quando ausente (de propósito, para não
  quebrar hosts com stores mínimos), **a metade token-exchange daquela mudança
  nunca rodou no servidor de verdade**: um admin continuava conseguindo
  impersonar uma conta que acabara de desabilitar e receber um `access_token` e
  um `id_token` plenamente funcionais.

  Se você rodou uma versão publicada com aquele changeset e sem este, o gate de
  impersonation estava inerte nela.

  **Correção.** `oidc_service.ts` agora repassa `accountStore: config.accountStore`
  para `registerTokenExchange`. Nenhuma outra mudança de comportamento: o gate
  segue capability-probed (`supportsAccountStatus`), então hosts cujo
  `accountStore` não implementa a capacidade de status continuam permitindo o
  token-exchange exatamente como antes.

  **Consequência da atualização:** um token-exchange cujo `requested_subject` é
  uma conta desabilitada passa a ser recusado com `invalid_grant` — onde antes
  mintava tokens.

  **Nota de teste (a lição real).** O teste que existia construía o objeto de
  deps na mão e passava `accountStore` ele mesmo, então passava com ou sem o
  wiring de produção — foi exatamente assim que o gap sobreviveu. O teste
  adicionado aqui sobe o `OidcService` real e bate no endpoint `/token`, e falha
  se o wiring for removido. Dependência opcional que degrada para permissiva
  precisa de teste na raiz de composição, não só no consumidor.

- 3779efe: Corrige a checagem de senhas comuns (common-password block), que era um no-op em toda release publicada

  A checagem offline de senhas comuns (`isCommonPassword`, usada por
  `assertAcceptable` no signup, na criação de usuário via admin, no reset e na
  troca forçada/self-service de senha) nunca funcionou em nenhum pacote
  publicado: o build copiava `common_passwords.txt` para `build/password/`,
  mas `tsc` emite o módulo que lê o arquivo para `build/src/password/` — um
  diretório diferente. `dirname(import.meta.url)` dentro do módulo compilado
  nunca encontrava o `.txt`, e o fail-safe (correto e necessário — um asset
  ausente não deve quebrar login) silenciosamente virava um `Set` vazio. Em
  todo host publicado, `password`, `123456` e o restante do top-10000 eram
  aceitos, a menos que o HIBP estivesse configurado _e_ acessível — e o HIBP
  também é fail-open.

  Correção: o build agora copia o `.txt` para o diretório correto
  (`build/src/password/`), e `loadCommonPasswords` passou a resolver o
  arquivo por uma lista de candidatos (caminho-irmão primeiro, depois o
  layout antigo, depois `src/`), para sobreviver a uma futura mudança de
  `rootDir`/`outDir` sem quebrar de novo silenciosamente. O fail-safe
  (`Set` vazio quando o arquivo não é encontrado em nenhum candidato)
  continua intacto.

  Consequência para quem já usa a lib: senhas fracas que antes eram aceitas
  (por exemplo `password`, `123456`, `qwerty`) passam a ser rejeitadas em
  **novas** escritas de senha (signup, reset, troca de senha). Hashes já
  armazenados não são tocados — nenhum usuário existente é bloqueado por
  essa mudança.

- 7e25837: `oidcRpGuard`: requisição não autenticada virava **500** em vez de 401/redirect, e `check()` reportava queda de banco como "não logado"

  Três defeitos no `oidcRpGuard`, todos presentes desde a **0.54.0** — a versão que
  introduziu o guard. Se você plugou `oidcRpGuard()` em `config/auth.ts`, os três
  te afetam.

  ## 1. Um visitante não autenticado recebia 500, não 401

  O guard lançava `new RuntimeException('Unauthorized', { cause: 'E_UNAUTHORIZED_ACCESS' })`
  — uma exceção **genérica** carregando uma STRING em `cause`. Nada no framework
  casa com essa string: o `E_UNAUTHORIZED_ACCESS` de verdade é uma CLASSE, com
  `static status = 401`, um campo `redirectTo` e renderers html/json/jsonapi. O
  `RuntimeException` não tem nada disso.

  **Sintoma:** por trás de `middleware.auth()`, uma visita sem sessão a qualquer
  rota protegida caía no handler de erro genérico do host e respondia **500**, com
  stack trace em vez da página de login. Em ambiente de dev isso aparece como
  "Unauthorized" numa tela de erro 500; em produção, como um 500 seco.

  **Correção:** os dois pontos de falha de `authenticate()` (sem `account_user_id`
  na sessão; sessão válida mas usuário inexistente no provider) agora lançam o
  `E_UNAUTHORIZED_ACCESS` real do `@adonisjs/auth` — status 401, tratado pelo
  exception handler exatamente como o dos guards nativos. O `getUserOrFail()`
  também passa a lançar essa classe depois de uma tentativa de autenticação (a
  mensagem continua a mesma).

  **Follow-up conhecido — o redirect para o login ainda não acontece.** Os
  renderers do `E_UNAUTHORIZED_ACCESS` são indexados por `guardDriverName`, e só a
  entrada `session` faz `redirect().withIntendedUrl().toPath(error.redirectTo)`.
  Como o `driverName` deste guard é `oidc_rp`, o `handle()` cai no fallback e
  responde um **401 seco** (correto, mas sem redirect). Expor um `redirectTo` na
  config do guard seria inerte enquanto o renderer não for endereçado — fica como
  mudança separada. O ganho desta versão é 500 → 401.

  ## 2. `check()` engolia TUDO, inclusive falha de infraestrutura

  Era `try { await this.authenticate() } catch { return false }`. Uma queda do
  Postgres dentro de `provider.findById` retornava `false` — indistinguível de
  "não está logado".

  **Sintoma:** durante uma indisponibilidade do banco, **todo mundo aparecia
  deslogado**, sem nenhum erro nos logs vindo desse caminho. O incidente parecia
  um bug de sessão.

  **Correção:** igual ao `SessionGuard` nativo do `@adonisjs/auth` — engole
  **apenas** `E_UNAUTHORIZED_ACCESS` e relança o resto. `check()` continua
  retornando `false` para "sem sessão"; erro de infraestrutura agora propaga.

  ## 3. `@adonisjs/auth` estava virando peer obrigatório na prática

  `src/host/oidc_rp_guard.ts` tinha um import **estático** de `@adonisjs/auth`
  (para `symbols`), e esse módulo é reexportado pelo `index.ts` do pacote. Ou seja:
  `import '@adonis-agora/authkit-server'` quebrava com `ERR_MODULE_NOT_FOUND` em
  qualquer host que não tivesse instalado `@adonisjs/auth` — que é um peer
  **opcional**. (O smoke de empacotamento do monorepo não pegava porque o pacote
  está instalado como devDep aqui.)

  **Correção:** todo import de `@adonisjs/auth` neste módulo passou a ser
  type-only; o único acesso de runtime é um `await import('@adonisjs/auth')` dentro
  do resolver de `oidcRpGuard()` — que só roda quando o host resolve o
  `config/auth.ts`, ou seja, quando ele já escolheu usar `@adonisjs/auth`. Se o
  pacote não estiver instalado, o erro agora é uma mensagem explicando o que
  instalar, no boot, em vez de um crash de import.

- 6ab8147: Login social, magic link, OTP e passkey não aplicam mais `password_expiration`

  **Correção de bloqueio total.** Os fluxos passwordless chamam o gate combinado
  `assertLoginAllowed`, e `assertAccountNotExpired` guardava as DUAS checagens de
  expiração atrás do mesmo `if (settings)` — não havia como ligar a de conta
  inativa sem ligar junto a de senha vencida.

  O problema é que `isPasswordExpired` trata `password_changed_at` NULL como
  "vencida". Isso é correto no fluxo de senha, que tem o passo de troca
  obrigatória (`step: 'password_expired'`) para onde mandar o usuário. Uma conta
  que nunca definiu senha — social-only, importada via `importAccount` (que não
  escreve a coluna), anterior à migração da coluna — não tem esse passo
  alcançável: o único caminho até ele passa por `attemptPasswordLogin`, que exige
  a senha CORRETA antes de classificar a expiração.

  Resultado, com `password_expiration` ligada: todo usuário sem senha ficava
  **permanentemente trancado fora** de "Continue with Google", do magic link, do
  OTP e do passkey-first, devolvido a uma tela que não oferece senha nenhuma que
  ele pudesse trocar. No passkey-first o beco era ainda mais fechado — a view de
  erro (`mfa-challenge`) só oferece o desafio da passkey. Contas social criadas
  por esta lib recebem `password_changed_at = now` no `create`, então para elas o
  bloqueio não era imediato: chegava sozinho depois de `maxAgeDays` (default 90).

  **Correção.** `LoginAllowedInput` ganha `passwordless?: boolean`. Quando `true`,
  apenas a checagem de senha vencida é pulada. Os quatro fluxos passwordless
  passam a flag; `attemptPasswordLogin` e o token-exchange não, e seguem
  inalterados. O default (ausente/`false`) mantém a checagem valendo.

  **`account_expiration` (inatividade) continua valendo em todos eles**, incluindo
  o login social — o que a versão anterior corrigiu não foi desfeito. A checagem
  de conta desabilitada também segue valendo.

  `isPasswordExpired` não foi alterado: seu comportamento com a coluna NULL
  continua correto para o fluxo de senha, que é quem tem para onde mandar o
  usuário.

## 0.54.0

### Minor Changes

- 678b1bb: Add `oidcRpGuard` — an `@adonisjs/auth` guard for OIDC Relying Parties. RPs that consume the issuer via Authorization Code + PKCE can plug this guard in `config/auth.ts` to get native `ctx.auth.user` / `auth.check()` / `middleware.auth()` support without a custom guard implementation.

  ```ts
  import { oidcRpGuard } from "@adonis-agora/authkit-server";
  import { sessionUserProvider } from "@adonisjs/auth/session";

  export default defineConfig({
    default: "web",
    guards: {
      web: oidcRpGuard({
        provider: sessionUserProvider({ model: () => import("#models/user") }),
      }),
    },
  });
  ```

## 0.53.0

### Minor Changes

- Anti-duplo-submit nas views built-in e tela amigável de throttle:

  - Novo partial `authkit::partials/submit_lock` (trava anti-duplo-submit por delegação no `document`, agendada pós-dispatch) incluído em todas as views Edge com forms POST (login, signup, forgot, reset, mfa-challenge, consent, maintenance e `account/*`). Forms disparados via `form.submit()` (auto-submit de passkey) não disparam `submit` e seguem destravados de propósito.
  - Os throttles de browser (`login`, `sudo`, `otpLogin`) agora renderizam a view themeável `throttled` (Edge built-in; allowlistável no `inertiaRenderer`) em vez do 429 cru do limiter — com header `Retry-After`, os segundos na tela e link de volta pro passo atual (raiz da interaction quando há `uid`). Os throttles de API (`introspection`, `adminIp`) seguem com o 429 cru, que é o contrato correto pra máquina.
  - Novas chaves i18n `throttled.*` nos catálogos embutidos `en` e `pt-BR`.

## 0.52.1

### Patch Changes

- c4f6d4a: Corrige a tela `session-expired` respondendo 400 com corpo vazio (recuperação de interaction perdida no modo `screen`)

  A recuperação graciosa da sessão de interaction perdida introduzida na 0.52.0
  estava QUEBRADA out-of-the-box no modo `screen` (default): renderizava um 400
  com **corpo vazio** em qualquer host, sem uma ponte manual no
  `app/exceptions/handler.ts`.

  Causa: no modo `screen`, `recoverLostInteraction` fazia `return render(...)`, e
  tanto o renderer Edge (`view.render`) quanto o Inertia (`inertia.render`)
  RETORNAM o HTML/payload em vez de escrever no response. No caminho de exception
  handler do AdonisJS, o valor retornado do `handle()` da exceção é DESCARTADO
  (apenas o dispatch normal de rota escreve o retorno via `useReturnValue`/
  `canWriteResponseBody`), então o corpo nunca era enviado — contradizendo o
  próprio contrato da feature ("roda de forma centralizada, sem depender de o host
  customizar o `app/exceptions/handler.ts`").

  Correção: no modo `screen`, a lib agora ESCREVE o body ela mesma, replicando
  fielmente o contrato `canWriteResponseBody` do http-server — após
  `ctx.response.status(400)`, `const body = await render(...)` e, se
  `body !== undefined && !ctx.response.hasLazyBody && body !== ctx.response`,
  `ctx.response.send(body)`. O guard `hasLazyBody` evita double-write e cobre os
  DOIS renderers built-in (Edge e Inertia). O modo `redirect` e o fluxo normal
  (sessão válida) permanecem inalterados.

## 0.52.0

### Minor Changes

- b895a11: Recuperação graciosa da sessão de interaction OIDC perdida (`SessionNotFound`)

  Quando a sessão de interaction do `oidc-provider` está expirada ou perdida
  (cookie velho, F5 tardio depois do TTL, restart do servidor que limpou o store
  efêmero), `provider.interactionDetails()` lançava `SessionNotFound` e o erro
  vazava cru para o usuário no meio do login. Perder essa sessão é um caso NORMAL,
  então o authkit agora RECUPERA por padrão.

  - **Comportamento padrão (zero config): tela themeável `session-expired`.** Nova
    view Edge built-in (pt-BR + en) com mensagem amigável e link "voltar ao login".
    O host pode substituí-la por uma página React adicionando `'session-expired'`
    ao allowlist `views` do `inertiaRenderer` (props: `{ loginUrl, brand }`).
  - **Opção de redirect.** `interactionRecovery: { mode: 'redirect', redirectTo }`
    responde 302 para o login em vez de renderizar a tela. Default:
    `{ mode: 'screen' }`. O `redirectTo` cai em `accountLoginUrl` quando omitido.
  - **Centralizado.** O `SessionNotFound` é detectado num único choke point
    (`createInteractionActions().details`/`consent`) pelo nome da classe do erro
    (não por match de mensagem) e convertido na exceção self-handling
    `InteractionSessionLostException` — nenhum handler de interaction precisou de
    try/catch próprio. Fluxo normal (sessão válida) inalterado.

## 0.51.1

### Patch Changes

- 07f4191: Propaga `otpEnabled` para TODOS os renders do passo login (não só `magicLinkSent`).

  O login choose-first (parâmetro `channel`) precisa que a tela do SELETOR — a de
  senha renderizada por `show()` depois que o e-mail entrou na sessão, com
  `magicLinkSent` ainda falso — saiba se o login por OTP está disponível, para
  oferecer a opção "código" ANTES de qualquer envio de magic link. Até agora
  `otpEnabled` só era injetado nos renders de `magicLinkRequest` e `otpVerify`,
  então o host não conseguia mostrar a opção de código no seletor.

  `otpEnabled` (`login.otp.enabled` E o store suporta a capacidade) passa a sair do
  helper `#loginMethods` — junto de `authMethods` e `magicLinkAvailable`, por ser
  um fato de disponibilidade de método de login. Assim os renders do passo
  identifier, do seletor, do `magicLinkSent` e de erro carregam a flag por
  construção. As computações inline redundantes em `magicLinkRequest`/`otpVerify`
  foram removidas (o valor onde já era usado permanece idêntico); a emissão de
  token, o codec `ml2:`, o lockout e qualquer comportamento de segurança ficam
  intocados.

  Back-compat total: hosts que não leem `otpEnabled` não são afetados; a `login.edge`
  default continua mostrando o campo de OTP apenas no estado `magicLinkSent`.

## 0.51.0

### Minor Changes

- 500a5ee: Adiciona o parâmetro `channel` ao login passwordless (seletor "choose-first").

  O POST `/auth/interaction/:uid/magic` passa a aceitar `channel=code|link` no
  body. Quando presente, o e-mail e a tela mostram SÓ aquele método:

  - `channel=code` → e-mail com SÓ o código (sem botão/link); a tela mostra apenas
    o campo de código.
  - `channel=link` → e-mail com SÓ o link mágico (código suprimido); a tela mostra
    apenas o aviso de "confira sua caixa".
  - `channel` ausente/ inválido → ambos, exatamente como hoje (back-compat total).

  O `channel` é puramente de SUPERFÍCIE: NÃO condiciona a emissão de token e não
  toca no codec `ml2:`, no lockout nem no single-use-conjunto — a lib continua
  emitindo link E código co-locados quando `login.otp.enabled`. O que muda é só o
  que o e-mail renderiza e qual sub-view a tela exibe.

  Threading do canal:

  - `mail.onMagicLink` ganha o campo opcional `channel?: 'code' | 'link'` no
    payload (hosts existentes simplesmente ignoram — back-compat).
  - O `sendMagicLinkEmail` default renderiza o e-mail conforme o canal (só código,
    só link ou ambos), com degradação limpa (`channel=code` sem código emitido cai
    no e-mail de link).
  - O render do estado `magicLinkSent` ganha a prop `magicChannel`
    (`'code' | 'link' | 'both'`) para a tela escolher a sub-view. Ausente = `'both'`.

  Sem `channel` no body, tudo é idêntico ao comportamento anterior.

## 0.50.0

### Minor Changes

- 28013ed: Adiciona login por OTP (código digitável) como extensão opt-in do magic link.

  Hosts passwordless agora podem oferecer, ALÉM do magic link, um código numérico
  digitável — para quem lê o e-mail no celular e usa o app no desktop. O MESMO
  e-mail passa a carregar link E código, e os dois completam a MESMA interaction
  OIDC (amr `['email']`, resultado idêntico ao do link).

  Ligue com `login.otp` no `config/authkit.ts` (default **desligado**, back-compat
  total — sem a config o comportamento e o e-mail são idênticos aos de antes):

  ```ts
  login: {
    otp: { enabled: true, digits: 6, ttlMinutes: 10, maxAttempts: 5 },
  }
  ```

  Segurança (código de 6 dígitos é adivinhável, ≠ magic link de 256 bits):

  - **Lockout por interaction fail-CLOSED**: o contador de tentativas fica
    PERSISTIDO junto do código (no mesmo slot do magic link), então a proteção
    anti-brute-force funciona MESMO sem `@adonisjs/limiter` — diferente do
    `otp_lockout` do fator TOTP, que vira no-op sem limiter. Na 5ª falha o código é
    invalidado (o link continua válido). A verificação faz o read-modify-write do
    contador dentro de uma transação com row-lock (`forUpdate`), serializando as
    tentativas: N verificações concorrentes não conseguem burlar o lockout
    (o total de comparações contra um mesmo código fica limitado a `maxAttempts`).
  - **Throttle de rota dedicado** `authkit_otp_login` por IP, mais apertado que o
    login (5/min), como camada extra.
  - Geração cripto sem viés de módulo (`randomInt`, zero-padded), comparação de
    hash constant-time (`timingSafeEqual`), hash atrelado ao `uid` da interaction.
  - **Single-use conjunto**: consumir o código mata o link e vice-versa.

  Novidades de API: `login.otp` na config; `OtpLoginCapability` +
  `supportsOtpLogin` no account store (o store Lucid default já implementa, sem
  migração — co-localiza o código no slot `passwordResetToken`); slot `code` no
  template de e-mail e no payload do hook `onMagicLink`; eventos de auditoria
  `login.otp_sent` / `login.otp_verified` / `login.otp_failed` /
  `login.otp_invalidated`; rota `POST /auth/interaction/:uid/otp-verify`; strings
  i18n pt-BR + en. A view Edge default ganha o campo de código no bloco
  "link enviado".

## 0.49.0

### Minor Changes

- efd30df: Exporta os tipos de props das telas de conta e os helpers de path do console.

  Hosts que criam as telas do console (`/account/*`) em React próprio (via
  `inertiaRenderer`) agora tipam cada página com os tipos exportados
  `AccountLoginProps`, `AccountSecurityProps`, `AccountMfaProps`,
  `AccountConfirmProps` e `AccountEmailConfirmedProps` (mais `AccountConfirmMethod`),
  em vez de copiar o shape do docblock à mão. Esses tipos são a fonte única da
  verdade: os próprios controllers os satisfazem (`satisfies Omit<…, 'messages'>`)
  ao renderizar, então qualquer divergência quebra o build da lib. O docblock do
  `inertiaRenderer` passa a referenciar os tipos.

  Também passam a ser exportados os helpers de path do console —
  `accountPath`, `joinAccountPath`, `accountPrefix` e o tipo `AccountPathsOptions`
  (e `AccountPathKey`) — para que um host derive rotas do console (ex.:
  `GET ${accountPath('security')}/export`) respeitando os overrides de
  `accountRoutes`, em vez de hardcodar. Eles refletem os overrides após
  `registerAuthHost` rodar.

## 0.48.0

### Minor Changes

- bb257c0: Rotas do console de conta configuráveis/localizáveis + 2 fixes de MFA

  **Feature: `accountRoutes`.** Novo módulo `account_paths.ts` (singleton de processo, no mesmo padrão de `admin_prefix`/`account_login_url`) que torna o prefixo do console de conta (`/account` → `/conta`) e o segmento de cada tela navegável (`security` → `seguranca`, `confirm` → `confirmar`, ...) configuráveis via a opção top-level `accountRoutes: { prefix?, paths? }` no `registerAuthHost`. O prefixo/segmentos se propagam por todas as camadas: registro de rotas, redirects dos controllers, redirect de sudo, fluxo magic-link, URLs dos e-mails transacionais e as views Edge (incl. os `fetch()` do `mfa.edge`, via a prop global `accountPaths`). `getAccountLoginUrl` e `accountHome` passam a derivar dos overrides.

  Os action-subpaths dos POSTs internos (`/password`, `/enroll`, `/passkeys/verify`, ...) e o segmento `api` da JSON API (`{prefix}/api/*`) permanecem FIXOS — são endpoints de máquina, invisíveis ao usuário. A opção é top-level de propósito: mesmo com `account: false`, as rotas de sudo e a JSON API continuam montadas e respeitam o prefixo.

  Back-compat total: sem `accountRoutes`, tudo permanece em `/account/*`.

  **Fix (`inertiaRenderer`):** o docblock de contrato de props da tela `account/mfa` documentava só o shape do `index`; agora inclui `enrolling`, `secret`, `qrDataUrl` e `error`, que o controller injeta nos passos de `enroll`/`confirm`.

  **Fix (`passkeyRegisterVerify`):** no sucesso com sudo já ativo o endpoint respondia sempre `{ ok: true }` JSON — um `<form>` HTML clássico ficava encarando JSON cru. Agora detecta navegação (aceita `text/html` e não pede `application/json`) e responde redirect para a tela de MFA, mantendo o JSON para XHR/fetch.

## 0.47.0

### Minor Changes

- b1ba275: Montagem por tela do console de conta (`/account/*`) + destino de login configurável.

  **1 — `AuthHostOptions.account`.** Nova opção `account?: false | { login?, tokens?,
orgs?, security?, mfa?, apps? }` em `registerAuthHost`, espelhando o padrão
  `admin`/`adminApi`: a decisão de MONTAR cada grupo de rotas é tomada em tempo de
  registro. Default (opção ausente) = tudo montado — **back-compat total**. `false`
  desmonta todas as telas; um objeto desmonta seletivamente (cada flag ausente
  default `true`). As rotas de sudo (`/account/confirm`) e a JSON API
  (`/account/api/*`) permanecem sempre montadas — são infraestrutura, não telas.

  **2 — `AuthHostOptions.accountLoginUrl`.** Destino configurável do redirect de
  "não-autenticado → faça login", default `/account/login`. Necessário porque a tela
  `account/login` passou a ser desmontável: um host OIDC passwordless aponta para a
  própria rota de login (ex.: `/login`). É respeitado por TODOS os pontos de redirect/
  link: `accountGuard`, `adminGuard`, `AccountAuthMiddleware`, o helper público
  `consoleLoginUrl()`, os fallbacks dos controllers de conta e a view Edge
  `otp-unlock` (injetada como prop global `loginUrl` pelo renderer). Novo singleton de
  processo `account_login_url.ts` (mesmo padrão de `admin_prefix.ts`).

  **3 — `/account/tokens` sem `patStore` → 404 limpo.** As três actions de
  `account_tokens_controller` faziam `cfg.patStore!` sobre config opcional →
  `Cannot read properties of undefined` (500). Agora degradam para 404, como orgs
  sem tabelas. Mesma classe de bug corrigida em `pat_introspection_controller`
  (`/authkit/pat/introspect`, sempre montada): sem `patStore`, devolve `{ active: false }`
  em vez de 500 — resposta negativa do protocolo (RFC 7662), não um 404 HTTP, já
  que o endpoint é M2M JSON e sempre existe independente do store.

  **4 — Contrato de props documentado.** Adicionadas as tabelas de props de
  `account/security`, `account/mfa`, `account/confirm` e `account/email-confirmed`
  ao docblock de `inertiaRenderer` (extraídas dos controllers reais), completando o
  que já existia para `account/login`.

  **5 — `verifyCredentials` com hash null/vazio.** Coberto por teste que
  `lucidAccountStore.verifyCredentials` devolve `null` sem lançar quando a coluna
  `password` é null ou vazia (contas passwordless) — pré-requisito para o app tornar
  a coluna nullable. Nenhuma correção foi necessária: o `try/catch` de
  `PasswordManager.verify` já engolia o throw do scrypt em hash malformado; o teste
  pina o contrato.

### Patch Changes

- 481ae7a: Corrige dois resíduos do dual-package hazard e endurece a visibilidade de falha.

  **1 — `recordSubRevocation` resolvia o Lucid pela classe `Database`.**
  `AdminSessionsService.recordSubRevocation` ainda fazia `import('@adonisjs/lucid/services/db')`,
  que resolve a CLASSE `Database` e a usa como TOKEN do container. Com duas cópias físicas do
  lucid na árvore do host (pins distintos, ou o mesmo pin sob peer sets distintos que o pnpm
  materializa em diretórios separados), os tokens-classe diferem, o `make()` falha e — pior — a
  gravação da revogação por `sub` (`auth_session_revocations`) era engolida EM SILÊNCIO pelo catch
  best-effort: nem crash, nem log. Agora resolve pelo alias string `'lucid.db'` (o mesmo idioma de
  `runtime_settings.ts` e do provider), imune à deduplicação do host. A falha continua sem
  propagar (a invalidação server-side já é a fonte da verdade), mas nunca mais é silenciosa: é
  logada em `error`.

  **2 — `services/main` capturava o `app` do core por import eager.**
  `services/main.ts` importava `app` de `@adonisjs/core/services/app` (eager) + `await app.booted()`
  no top-level — o mesmo hazard, agora para o singleton do core: sob pnpm este pacote pode resolver
  uma cópia física de `@adonisjs/core` diferente da que o `bin/server` bootou, cujo binding de
  `services/app` fica `undefined`. O `app` passa a vir de `services/booted_app.ts`, capturado pelo
  provider no `register()` via `setBootedApp(this.app)`. Back-compat total: o `default` continua
  sendo o `OidcService` resolvido.

  Também: adicionado `prepack` (espelha o `build` composto — css + webauthn + ui + tsc + cópias)
  para que o pacote seja sempre construído antes de publicar.

  **Nota de transparência:** a escrita best-effort da revogação de sessão e o
  `services/main` agora exigem o `AuthkitServerProvider` registrado; sem ele,
  lançam/logam erro explícito em vez de silenciar ou pendurar. Nenhum host real
  perde comportamento (o provider é sempre registrado), mas suítes downstream que
  exercitem deleção/revogação sem o provider verão o erro no stderr.

## 0.46.0

### Minor Changes

- 4b17ac4: SPI de métodos de sudo (`SudoMethod`), com `completeSudo` como ponto único de
  concessão de privilégio.

  **Por quê:** hosts passwordless ficavam permanentemente presos fora de toda
  operação sensível da área de conta — exportar/excluir dados (LGPD), MFA, PATs,
  troca de e-mail. Sudo exigia senha ou passkey; o host não tem senha; e cadastrar
  passkey também exige sudo. Deadlock fechado, e era o comportamento DEFAULT:
  `requireSudo` cai em `SUDO_MODE_DEFAULTS.enabled = true` quando o host não tem
  `SettingsCapability`.

  **Novos métodos:** `sudoMethods.oidcStepUp({ url })` (sempre disponível — é o que
  quebra o deadlock, via `prompt=login`) e `sudoMethods.magicLink()` (token de
  escopo próprio, nunca o de login: `randomBytes(32)`, hash na sessão, single-use,
  5 min, vinculado à conta emissora). `password` e `passkey` foram migrados para o
  SPI mantendo suas URLs históricas (`POST /account/confirm`,
  `POST /account/confirm/passkey[/options]`).

  **Como configurar.** A lista vai em DOIS lugares e eles precisam casar:

  ```ts
  // config/authkit.ts — o que a TELA oferece e o que os handlers ACEITAM
  defineConfig({
    sudo: {
      methods: [
        sudoMethods.oidcStepUp({ url: "/auth/step-up" }),
        sudoMethods.password(),
      ],
    },
  });

  // start/routes.ts — o que tem ROTA montada
  registerAuthHost(router, {
    mountPath: "/oidc",
    sudoMethods: [sudoMethods.password()],
  });
  ```

  **`sudoMethods` SUBSTITUI os defaults, não acrescenta a eles.** O exemplo acima
  monta SÓ `password`: `passkey`, que vinha por default, some sem aviso nenhum.
  Passar a opção é declarar a lista COMPLETA do host — quem quiser os built-in
  junto do seu método precisa repeti-los (`[sudoMethods.password(),
sudoMethods.passkey(), meuMetodo()]`). Vale igual para `config.sudo.methods`.

  São dois porque a montagem de rotas acontece em tempo de registro, antes de o
  config (lazy) resolver — mesma razão de `social`/`admin`/`rateLimit`. Sem
  `AuthHostOptions.sudoMethods`, um método fora dos built-in apareceria na tela
  com endpoint 404 — e `magicLink()` não seria alcançável em runtime de jeito
  nenhum. Divergiram, a tela loga um aviso de flag-drift.

  **Sem `config.sudo.methods`, os dois lados não têm como divergir:** a tela
  oferece a lista que `registerAuthHost` MONTOU, que é exatamente a que os
  handlers aceitam. Um host que passe só

  ```ts
  registerAuthHost(router, { sudoMethods: [sudoMethods.magicLink()] });
  ```

  vê a tela oferecer magic-link, e só. (Antes ela caía numa lista de defaults
  própria e oferecia password + passkey, ambos 404, escondendo o único método
  que de fato funcionava.)

  `config.sudo.methods` desabilita o endpoint DE FATO, não só a opção da tela: o
  runtime embrulha os handlers no ponto de registro, então a barreira vale
  inclusive para um método customizado que nunca a tenha consultado.

  O escopo exato: a rota tem de ter sido montada por `SudoMethod.register()` **e**
  com handler-FUNÇÃO — é a única forma que o wrapper sabe embrulhar. Registrar por
  tupla (`[Controller, 'metodo']`) ou por `resource()`/`shallowResource()` agora
  **lança no boot**, com a mensagem explicando a saída
  (`(ctx) => new Controller().metodo(ctx)`). Antes passava direto e produzia uma
  rota de sudo desguardada, em silêncio.

  Fora disso o escopo acaba: com `completeSudo` público, qualquer rota que o host
  escreva à mão em `start/routes.ts` concede sudo sem passar por
  `config.sudo.methods`. Não é bug, é a consequência inevitável de exportar
  `completeSudo` — o `oidcStepUp` exige isso, porque quem valida o grant é o
  callback do host.

  ***

  ### Novos exports

  `sudoMethods`, `completeSudo`, `sudoContextFrom`, `failSudo`,
  `LAST_METHOD_SESSION_KEY` e os tipos `SudoMethod`, `SudoContext`,
  `SudoMethodDescriptor`, `SudoRouteHelpers`.

  `completeSudo` é público porque o host PRECISA chamá-lo: `oidcStepUp` não
  registra rotas — quem valida o grant é o callback do host. `markSudo` continua
  exportada mas está `@deprecated`: ela grava a marca e nada mais (sem audit
  `sudo.confirmed`, sem preferência de método, sem redirect para o `return_to`).

  ***

  ### BREAKING — telas custom da view `account/confirm`

  As props mudaram de `{ passwordless, passkeyAvailable }` para
  `{ methods, preferredId, notice }`:

  - `methods`: `Array<{ id, labelKey, kind: 'form' | 'action' | 'redirect' | 'webauthn', endpoint, fields? }>`;
  - `preferredId`: id do último método usado com sucesso, para destaque;
  - `notice`: aviso já traduzido (ex.: "link enviado"), irmão de `error`.

  Hosts que usam o template Edge embutido não precisam fazer nada.

  ### BREAKING NO DEPLOY — sessões e challenges vivos perdem a confirmação

  A vinculação à conta virou ESTRITA (fail-closed) em dois pontos: o challenge de
  passkey do confirm e a marca de sudo (`authkit_sudo_account`). Marca ou
  challenge sem vinculação é recusado — e é exatamente essa a forma que as
  sessões anteriores ao deploy têm. Consequência prática: quem estava com sudo
  ativo, ou com um challenge de passkey pendente, no momento do deploy precisa
  reconfirmar UMA vez. Não há migração possível: o dado que faltava (de quem era a
  marca) não existe retroativamente.

  O caminho de reconfirmação continua existindo para todo mundo, inclusive para
  contas passkey-only em host Edge: o template embutido roda o handshake WebAuthn
  completo (ver `kind: 'webauthn'` abaixo). Quem usa renderer próprio
  (React/Inertia) precisa garantir que a sua tela também o faça.

  ***

  ### Comportamentos deliberados, para não parecerem bug

  **O login primário concede sudo à revelia de `config.sudo.methods`.** É correto
  e intencional: autenticação primária recente É confirmação de identidade — o
  modelo do GitHub. `sudo.methods` governa a TELA DE RE-CONFIRMAÇÃO (o que
  oferecer a quem já está logado há um tempo), não o login. Um host que remova
  `password` de `sudo.methods` continua vendo sudo concedido logo após um login
  por senha, e isso não é a config sendo ignorada.

  **`kind: 'webauthn'` — um método pode exigir JavaScript, e a tela sabe disso.**
  WebAuthn não é um submit: o navegador tem de buscar as options, assinar o
  challenge e só então postar a assertion. Renderizado como form comum, o campo
  `response` vai vazio e o handler recusa sempre. Por isso `passkey().describe()`
  devolve `kind: 'webauthn'` (não `'action'`), e o template embutido roda o
  handshake: pede `POST <endpoint>/options`, chama `startAuthentication` e posta a
  assertion serializada em `<endpoint>`.

  O kind é genérico de propósito — o endpoint de options é DERIVADO do descritor
  (`<endpoint>/options`) e a tela não conhece o id `passkey`. Qualquer método do
  SPI que implemente o mesmo par de rotas ganha a tela embutida de graça.

  Renderer próprio (React/Inertia) precisa tratar `'webauthn'`: um kind
  desconhecido caindo no ramo de form produz exatamente o botão que nunca
  funciona.

  ***

  ### Correções

  - **Escalação via impersonação (segurança).** A marca de sudo não era vinculada
    à conta, e a impersonação troca a conta da sessão sem invalidá-la: dentro da
    graça de 15 min, o sudo do admin valia sobre a conta impersonada — e o do
    impersonado, de volta sobre o admin. A marca agora carrega o `accountId`
    e `isSudoActive` recusa quando não bate.
  - **`completeSudo` recusa sem conta carregada.** `sudoContextFrom` deixa
    `account: null` quando o `accountStore` não acha a conta (sessão viva de conta
    apagada/anonimizada). Os built-in já checavam por dentro; agora o ÚNICO ponto
    de concessão impõe, então um método que não cheque também fica seguro — mesma
    garantia estrutural de `guardSudoRoutes`, do outro eixo.
  - **`accountHome` nunca era propagado ao config resolvido**, então o redirect
    pós-confirmação sempre caía no default `/account/security`, ignorando o valor
    do host.
  - **`isPasswordless`** foi removido; o docblock descrevia uma heurística com
    passkeys que o código não implementava.

  ***

  ### Rate limit nas rotas dos métodos de sudo

  TODA rota registrada por um `SudoMethod` leva o throttle do host (no-op quando o
  rate-limit está desligado). Importa sobretudo para o POST que emite o magic link
  de sudo, que dispara um e-mail por chamada: o `accountGuard` na frente só exige
  uma sessão de conta viva, que o abusador tem.

  O bucket é PRÓPRIO do sudo (`authkit_sudo`), keyed por IP e com os MESMOS
  limites do login (10/min) — o que muda é a CONTAGEM, não o teto. Os dois
  orçamentos respondem a perguntas diferentes: `login` mede um anônimo adivinhando
  credenciais, `sudo` mede um usuário JÁ autenticado reprovando a própria
  identidade na tela de confirmação. Compartilhados, contaminavam-se nos dois
  sentidos — quem errasse a senha no `/account/confirm` ficava sem conseguir logar
  em outra aba, e um ataque de credencial no login trancava a confirmação de quem
  está legitimamente logado atrás do mesmo NAT.

  Aplicado no WRAPPER de registro (`guardSudoRoutes`), não pelo método. Isso é
  deliberado e é a mesma escolha da barreira de `config.sudo.methods`: um método
  que pudesse PEDIR throttle poderia também não pedir, e a cobertura voltaria a
  depender de o autor lembrar. Métodos customizados ganham o throttle sem fazer
  nada, e `SudoRouteHelpers` não precisou mudar de forma.

## 0.45.0

### Minor Changes

- 257131f: Avatar storage can now delegate to `@adonis-agora/media` when it is installed (declared as an optional peer). New `uploads.avatars` config: `storage` (`'auto'` | `'builtin'` | `'media'`, default `'auto'`), `collection` (default `'avatar'`), and `ownerType` (default `'AuthAccount'`). When media is present it stores the avatar via media's `single-file` helper and persists the returned URL; otherwise it falls back to the built-in `@adonisjs/drive` uploader (behavior unchanged). Adds an exported `isAvatarUploadSupported()` used to gate the avatar file input on whichever backend is actually available.

## 0.44.0

### Minor Changes

- 1dc4233: The admin console now resolves an account's roles through `resolveTokenRoles` when configured — the same source the OIDC `roles` claim is minted from — so an app-role admin (e.g. one whose roles live in a `@adonis-agora/authz` table) reaches the console without needing the role duplicated in `auth.users.global_roles`. Applies to the `adminGuard` route gate and the console shell's current-user display. Default is unchanged: with no `resolveTokenRoles` configured, both fall back to `account.globalRoles`.

## 0.43.0

### Minor Changes

- 304722c: Add a pluggable `resolveTokenRoles` hook to source the global-roles claim from an external authority (e.g. `@adonis-agora/authz`) or a custom store at token-mint time. Applies to both the authorization-code flow (first-party only) and token exchange. Default unchanged (`account.globalRoles`).

## 0.42.0

### Minor Changes

- a09ded9: `@vinejs/vine` passa de `dependencies` para `peerDependencies` (range `^4.3.0`). Como lib do ecossistema AdonisJS, o vine deve ser fornecido pelo app consumidor — embuti-lo criava uma segunda cópia do vine e, como o `@adonisjs/core` é peer-chaveado pelo vine, uma segunda instância do core no bundle do consumidor (quebra de boot: `Cannot read properties of undefined (reading 'booted')`). Todo app AdonisJS já tem o vine instalado.

## 0.41.0

### Minor Changes

- 878bb0d: Permite configurar o remetente (`from`) dos e-mails internos da lib (alertas de novo acesso/dispositivo, reset de senha, verificação, magic link default, avisos de segurança) via `defineConfig({ mail: { from } })`. Tem prioridade sobre o `from` global do `config/mail.ts` do host — assim o auth pode usar um remetente próprio (ex.: `Segurança <no-reply-auth@dominio>`) sem trocar o remetente dos e-mails gerais do app. Sem `from` em lugar nenhum, o envelope MAIL FROM ficava vazio e provedores como o Resend rejeitavam com `550 Invalid from`; agora o `defaultFrom` resolve authkit → host → default do @adonisjs/mail.

## 0.40.0

### Minor Changes

- eec8b82: Add RP-side session-impersonation helpers (`rememberAccessToken`, `startImpersonation`, `impersonationState`, `stopImpersonation`) in `src/host/impersonation_session.ts`.

  These give a relying party a reusable, ergonomic way to impersonate a user and browse as them. The flow is routed through the IdP's existing RFC 8693 token-exchange, so it inherits the IdP's central audit trail and the `act` claim — the IdP stays the sole authorization gatekeeper (a non-admin `subject_token` is rejected, so the session is only swapped on a successful exchange). The helpers are pure session glue over the `account_user_id` key, with anti-fixation session regeneration on start/stop.

## 0.39.0

### Minor Changes

- 67feccb: Adiciona o acessor singleton `@adonis-agora/authkit-server/services/main` (convenção `services/main` do
  Adonis, como `@adonisjs/lucid/services/db`, `@adonisjs/drive/services/main` e `@adonisjs/lock/services/main`).
  Deixa o app usar `import authkit from "@adonis-agora/authkit-server/services/main"` e ler `authkit.config` /
  acessar `authkit.provider` etc., em vez de resolver a binding string-keyed `"authkit.server"` pelo container
  na mão (`ctx.containerResolver.make("authkit.server")`). Funciona tanto em controllers-classe quanto em
  route handlers inline.

  Espelha o que o `authkit-client` já expõe. A binding `"authkit.server"` continua registrada e é a forma
  suportada de resolver o serviço DENTRO da lib — que é o idioma das libs first-party do Adonis (ver
  `@adonisjs/auth`, que resolve `ctx.containerResolver.make("auth.manager")` no próprio middleware).

## 0.38.1

### Patch Changes

- 4ac368e: Corrige: os re-renders do passo de login (erro de senha, lockout, magic link enviado, e-mail não
  verificado) mandavam `authMethods` undefined pra view — só o GET `show()` passava. Com `authMethods`
  ausente, a tela voltava ao default (senha ligada), **ignorando `cfg.authMethods` / o setting de runtime**:
  o input de senha aparecia mesmo com `authMethods: { password: false }`.

  Agora um helper `#loginMethods(ctx, cfg)` resolve os métodos efetivos (com os pins do config) e todos os
  renders do passo login passam `authMethods` + `magicLinkAvailable`. O input de senha respeita a config em
  qualquer caminho de render.

## 0.38.0

### Minor Changes

- 3b26725: Console admin: a página **Settings** agora é plugada nas settings de runtime REAIS de `auth_settings`
  (antes eram keys placeholder que não batiam com nenhum resolver). Cada seção mapeia uma
  `SETTING_KEYS` estruturada e edita seus campos, gravando o objeto inteiro via `PUT /api/settings/:key`.

  Seções: **Métodos de login** (`auth_methods` — password/magicLink/passkey/forgotPassword/passkeyAutofill),
  Cadastro (`registration`), Verificação de e-mail (`require_verified_email`), Manutenção
  (`maintenance_mode`), Lockout (`lockout`), TTL dos tokens (`token_ttl`).

  Settings travadas via `defineConfig()` (config-locks) aparecem com o selo "definido via config",
  os controles desabilitados e o aviso "Travado no defineConfig() — config tem prioridade sobre runtime".
  Ex.: `defineConfig({ authMethods: { password: false } })` deixa a seção Métodos de login read-only.

## 0.37.0

### Minor Changes

- 2fc6371: `defineConfig` agora aceita `authMethods` para FIXAR métodos de login pelo arquivo de config, com
  PRIORIDADE sobre o runtime setting `auth_methods` (integra ao mecanismo de config-locks existente).

  Declarar `authMethods` trava a key `auth_methods`: o valor do config manda, o console admin/Admin API
  não altera em runtime (rejeita com 423) e a UI lê `lockedSettingKeys()` pra desabilitar o controle.
  Cada campo declarado (`password`, `magicLink`, `passkey`, `forgotPassword`) sobrescreve o resolvido do
  setting. Guards preservados: ligar respeita a capacidade (magicLink/passkey só ligam se capable);
  desligar sempre vale; fail-safe all-off volta aos defaults (nunca tranca todo mundo pra fora).

  ```ts
  // Login sem senha (magic-link + passkey), fixado pelo config — sem comando por ambiente:
  defineConfig({
    authMethods: { password: false },
    passwordless: { magicLink: true },
  });
  ```

  Substitui a necessidade de rodar `node ace authkit:disable-password` por ambiente quando o objetivo é
  declarar a política no código.

## 0.36.0

### Minor Changes

- f919d69: Add passwordless public signup (`passwordless.signup`)

  When `passwordless: { signup: true }` (and the account store implements
  `MagicLinkCapability`), the public signup asks for e-mail + name only — no
  password. It creates the account with an unusable random password (same
  precedent as social-identity accounts), issues a magic link, and e-mails it;
  opening the link finishes the login through the existing magic-link flow. The
  response is uniform ("link sent") whether or not the account already exists
  (anti-enumeration), and an existing e-mail simply gets a login link. The
  password-based signup is unchanged when the flag is off.

## 0.35.0

### Minor Changes

- c3e0309: Add optional `@adonisjs/auth` integration. `authkitUserProvider()` plugs authkit's own `accountStore` into `@adonisjs/auth`'s `sessionGuard()` (for `config/auth.ts`), and a new `adonisAuth: { guard: '...' }` option in `config/authkit.ts` makes `AccountSessionController#login`/`logout` (and the other self-service logout endpoints) also call `ctx.auth.use(guard).login()/.logout()` — so `ctx.auth.user`, `middleware.auth()`, and Bouncer's `() => ctx.auth.user` now work for apps built on authkit. Fully opt-in and additive: `ctx.auth` is never touched unless both the guard is configured in `config/authkit.ts` and `@adonisjs/auth` is actually installed and initialized.

### Patch Changes

- 2d55d68: Fail fast and loudly at boot when `config/app.ts` is missing `appKey`, instead of only surfacing a `RuntimeException` lazily the first time something resolves the `authkit.server` binding (which could otherwise be silently swallowed by the keystore-reload poller/key-rotation scheduler's fail-safe `.catch(() => null)`, or surface as an unexplained 500 on the first `/account/*` request).
- 25ef01f: Default `render` to `edgeRenderer()` when `config/authkit.ts` omits it. Previously `render` had no runtime default: every `/account/*` and `/auth/interaction/*` request would throw `TypeError: render is not a function` (a 500 with no explanation) the moment a controller called `cfg.render!(...)`.
- 70f5721: Ship peer dependencies as ranges instead of exact versions

  `peerDependencies` pointed at the pinned `adonis`/`frontend` catalogs, and pnpm
  inlines a catalog's literal value at publish time — so every published peer came
  out exact. `@adonis-agora/authkit-server@0.34.1` on npm requires
  `"@adonisjs/core": "7.3.3"`, which no app on 7.3.5 can satisfy;
  `@adonis-agora/authkit-react@0.13.0` requires `"react": "19.2.6"`, which locks
  out every consumer not on that exact patch.

  Peers now resolve from three new range-only catalogs (`adonisPeers`,
  `frontendPeers`, `miscPeers`). Dependencies keep the pinned catalogs — a pin is
  right for reproducible installs and wrong for consumer compatibility, and the
  two were sharing one source.

  No source or runtime behaviour changes.

## 0.34.1

### Patch Changes

- 84190a1: Redact PII from the audit→diagnostics bridge so a deleted account's data never survives in Telescope's store (LGPD/GDPR completeness).

  The diagnostics bridge mirrors every `AuditEvent` onto the `@agora/diagnostics` bus, where Telescope captures it as an independent `diagnostic` entry in its own store — a store the account-deletion cascade's `anonymizeAudit` step does not reach. The bridge now emits a **redacted projection** of each event: `email`, `ip`, and the free-form `metadata` (which can itself carry addresses such as `oldEmail`/`newEmail`) are dropped at the source, leaving only the event `type` and the opaque internal ids (`accountId`/`actorId`/`clientId`) the security dashboard needs. The Telescope dashboard's token-activity table drops its now-empty "IP" column. The `onEvent` callback and outbound `webhook` integrations are unchanged — they still receive the complete event.

## 0.34.0

### Minor Changes

- 394b9aa: Bridge audit events to the @agora diagnostics bus; populate @agora context from the resolved session
- 0542665: Re-scope to @adonis-agora/authkit-\* (join the Agora ecosystem)
- 93fef40: Opt-in durable workflows for GDPR account deletion (sync-logout + async cascade) and export
- d98ad01: Add a Telescope auth-dashboard extension (defineAuthkitTelescopeExtension)

### Patch Changes

- Updated dependencies [0542665]
  - @adonis-agora/authkit-core@0.7.0

## 0.33.1

### Patch Changes

- e76bcb4: Limpeza de qualidade (sem mudança de comportamento): fábrica canônica `resolveRuntimeSettings(ctx)` substitui ~16 cópias da resolução de RuntimeSettings (3 nomes diferentes) e elimina o cast `as any` (via `connectionName` tipado no AccountStore); validação de catálogo de role de org extraída para um helper puro reusado pelos caminhos admin e member-facing; `countAdmins` passa a usar uma capability opcional `AccountStore.countByGlobalRole` quando disponível (fallback paginado mantido).

## 0.33.0

### Minor Changes

- dd80bb8: Segurança (least privilege): a claim de papéis globais e as claims de organização saem do scope `profile` para um scope dedicado `roles`, e sua emissão é gated a clients first-party (`branding.firstParty`). Clients third-party NÃO recebem papéis/org, mesmo solicitando o scope `roles`. O default de scopes do authkit-client passa a incluir `roles` (consumidores first-party continuam recebendo papéis sem mudança de comportamento). BREAKING para quem dependia de papéis no scope `profile`: o client precisa solicitar o scope `roles`.

## 0.32.0

### Minor Changes

- 685755c: MFA agora é totalmente lib-owned: o estado de TOTP/recovery/anti-replay (`totp_secret`, `mfa_enabled_at`, `recovery_codes`, `last_totp_step`) migra das colunas na tabela `users` do host para uma tabela própria auto-gerida `auth_mfa` (schema das tabelas da lib). Apps NÃO precisam mais de migration para MFA — o `withMfa()` continua sendo composto no model mas não declara mais colunas. Sem migração de dado para quem ainda não tem MFA enrolado; quem já tem precisa copiar as colunas para `auth_mfa`.

## 0.31.0

### Minor Changes

- 6c0dbb6: Correções de segurança (auditoria 2026-06-08):

  - Token-exchange travado: subject_token deve ser do client autenticado, scope reduzido à interseção com o client (scope inválido → `invalid_scope`), audience/resource não suportado rejeitado.
  - Allowlist de grant_types nos clients (bloqueia `implicit`); redirect/post-logout URIs validados como URI http/https absoluta.
  - Proteção de "último admin" + bloqueio de auto-rebaixamento; REST API valida globalRoles contra o catálogo; throttle por IP no grupo admin-api; auditoria REST registra o id (hash) da admin key em vez de null.
  - IDOR cross-org corrigido: revogação de convite escopada por organização; role de membro/convite validada contra o catálogo (sem promoção a `owner` por admin não-owner).
  - Login resistente a enumeration por timing (dummy-hash); settings de lockout/verified-email/expiração passam a valer em runtime no fluxo OIDC E no login de sessão do console; reset/troca de senha revoga sessões/grants OIDC; `/account/login` com throttle por IP + email normalizado.
  - Sessão regenerada no login (anti-fixation) e destruída no logout; TOTP com proteção de replay; encrypter de conta fail-closed (decrypt falho → nega, não devolve ciphertext); single-session propaga revogação cookie-based; `return_to` rejeita backslash (open redirect).

  **MIGRAÇÃO NECESSÁRIA (anti-replay TOTP):** o mixin de MFA agora declara a coluna `last_totp_step` (bigint, nullable) na tabela de contas do host. Hosts que usam TOTP DEVEM adicionar a coluna numa migração antes de subir esta versão, senão o primeiro login TOTP pós-upgrade falha ao persistir o step. Ex.: `table.bigInteger('last_totp_step').nullable()`.

## 0.30.0

### Minor Changes

- a450edb: Página "Signing Keys" no console admin: ver chaves JWKS (kids/idade/ativa), configurar rotação automática (enabled/maxAgeDays/keep), rotacionar agora e desabilitar todas + criar nova. O status de keys (`GET {base}/keys`) agora inclui a lista de chaves (`KeysStatus.keys`).

## 0.29.0

### Minor Changes

- a39352e: feat: drivers de cofre cloud do keystore JWKS via packages externos. O driver
  `{ driver: 'aws-secrets-manager' | 'gcp-secret-manager' | 'azure-key-vault' }` agora
  resolve para um `LazyExternalVault` que carrega o package dedicado no primeiro I/O
  (erro claro pedindo pra instalar se ausente). HashiCorp já está em core.
- 6fe2aa7: feat: rotação automática de chaves JWKS (age-based) + política + endpoints + SDK.

  Nova setting `key_rotation` (`{enabled,maxAgeDays,keep}`, default OFF). Um scheduler
  de housekeeping (web-only, fail-safe) rotaciona a chave quando ela passa de
  `maxAgeDays` e aplica AO VIVO (sem restart, via `reloadKeys` da Fatia C), com
  single-flight via `@adonisjs/lock` (peer opcional; sem ele assume single-instance).
  `OidcService` ganha `rotateKeys()`/`keystoreAgeDays()` (rotate+reload serializados).

  Dois tiers de endpoint admin para status + "rotacionar agora":

  - **REST API** `GET/POST /api/authkit/v1/keys` (Bearer key) — para backend/automação;
  - **Console API** `GET/POST {adminPrefix}/api/keys` (sessão + role admin) — para o browser.

  `@adonis-agora/authkit-sdk` expõe `authkit.keys.status()` / `authkit.keys.rotate()`
  (drivers remote + embedded). `@adonisjs/lock` é peer OPCIONAL.

  Default OFF: nada rotaciona automaticamente até um admin habilitar `key_rotation`.

- 93eaf69: feat: cofre do keystore JWKS no HashiCorp Vault (KV v2). Novo driver
  `{ driver: 'hashicorp-vault', endpoint, path, token?, mount?, field? }` — usa a API
  HTTP do Vault (sem SDK), então mora em core como file/drive/lucid/redis. Encryption
  at-rest fica OFF por default (o Vault tem cifra/ACL próprios; ligável p/ envelope).
- e2582b8: feat: cofres do keystore JWKS em Lucid e Redis. Novos drivers `jwks.store`:
  `{ driver: 'lucid' }` (tabela dedicada `authkit_keystore`, auto-criada) e
  `{ driver: 'redis' }` (uma key). Diferente de `file`, ambos são COMPARTILHADOS entre
  instâncias — o melhor default para multi-instância + hot-reload (o poll lê um `head`
  barato). Encryption at-rest (APP_KEY) ON por default nos dois. Warning no boot quando
  `redis` é usado (exige persistência RDB/AOF). `resolveKeystoreVault` agora recebe um
  contexto com acesso ao container (mudança de assinatura interna).

### Patch Changes

- Updated dependencies [93eaf69]
- Updated dependencies [e2582b8]
  - @adonis-agora/authkit-core@0.6.0

## 0.28.0

### Minor Changes

- df4b41f: feat: keystore JWKS managed com cofre pluggável + encryption at-rest (Fatia A+B)

  O keystore managed deixa de ser fs-síncrono-num-path e passa por uma abstração de
  cofre (`KeystoreVault`): `file` (default) e `drive` (`@adonisjs/drive`, bucket), com
  contrato para cofres custom. O keystore PRIVADO agora é encriptado em repouso por
  default (APP_KEY) para file/drive via um envelope versionado; decrypt falho lança
  (nunca regenera em silêncio). O boot e o comando `authkit:keys:rotate` usam o mesmo
  stack (defaults de encryption idênticos). Novidades: aviso no boot quando
  `jwks: 'auto'` cai no fallback de disco, e idade da chave de assinatura no
  `authkit:doctor`. Config: `jwks.store` aceita `{ driver: 'file' | 'drive' | ... }`
  além de string, e novo `jwks.encrypt`.

  Nota (0.x): sem migração de keystore legado — um `tmp/authkit_jwks.json` plaintext
  pré-existente deve ser apagado uma vez (regenera encriptado).

- fc68930: feat: hot-reload das chaves de assinatura JWKS — a chave rotacionada passa a
  assinar SEM restart. `OidcService.reloadKeys()` reconstrói e troca a instância do
  oidc-provider ao vivo (o estado durável vive no adapter, então nada se perde), e um
  poll do `head` do cofre (a cada 60s, só no processo web) propaga rotações feitas por
  outro processo/instância — ex.: `authkit:keys:rotate` num worker, ou outra réplica.

### Patch Changes

- 237c542: fix(console): "Sign out" do console admin agora desloga de verdade

  O botão de logout do console (`Sidebar`) era um `<a href="/account/login">` — não
  encerrava a sessão. Como a sessão seguia ativa, o `/account/login` redirecionava
  pro `accountHome` (default `/account/security`), então o usuário "deslogava" mas
  continuava logado, caindo numa tela de conta. Agora é um `<form method="POST"
action="/account/logout">` com CSRF, que faz `session.forget` e redireciona pro
  `/account/login` de verdade.

- Updated dependencies [df4b41f]
  - @adonis-agora/authkit-core@0.5.0

## 0.27.0

### Minor Changes

- 54535a7: refactor: controllers do admin (Admin REST API + console) validam input com VineJS

  Os controllers administrativos liam o body na mão via `ctx.request.input(...)`
  com coerção ad-hoc (`asArray`, checagens de presença) e devolviam `400`
  `invalid_request` quando faltava campo — sem schema, o que originou o bug do
  `grantTypes` vs `grants`. Agora cada recurso tem um validator VineJS em
  `host/admin_validators.ts` (compartilhado entre a Admin REST API e o console, que
  têm as mesmas formas de input) chamado via `request.validateUsing(...)`.

  Migrados: **clients** (create/update), **users** (create/update/roles),
  **organizations** (create/update/membros/convites), **catálogo de roles**
  (create/update), **sessions** (`revoke-all` — accountId por query/param validado
  direto com `validator.validate(...)`) e **tokens/verify**.

  **BREAKING (admin API):** input inválido agora responde `422` com o envelope de
  erro do VineJS (`{ errors: [...] }`) em vez de `400` `{ error: { code:
'invalid_request' } }`. A política de senha continua no `AdminUsersService`
  (o validator de criação de usuário NÃO fixa `minLength` — não duplica a policy
  configurável do projeto). O merge do PATCH de client (campos ausentes preservados)
  e o alias `grants`↔`grantTypes` seguem funcionando.

  Forms Edge (account/orgs, confirm, session), blobs WebAuthn, flags de checkbox,
  o endpoint RFC 7662 de introspecção e inputs opcionais-com-default ficam de fora
  de propósito (ver o doc no topo de `admin_validators.ts`).

## 0.26.2

### Patch Changes

- fe2c300: fix: admin client update (PATCH) agora MESCLA em vez de resetar campos não-enviados

  O update de client da Admin API/console fazia full-replace: campos ausentes no
  body caíam no default — não mandar `tokenEndpointAuthMethod` virava o client
  `confidential` (client_secret_basic), e não mandar grants derrubava grants como
  `token-exchange`. Agora o `update` preserva os valores atuais para qualquer campo
  não enviado (PATCH de verdade). Além disso, os controllers passam a aceitar `grants`
  (o mesmo nome do dto de saída) como alias de `grantTypes` na entrada.

## 0.26.1

### Patch Changes

- db8879e: Expõe `clientId` no `brand` das telas de auth

  O `brandFor()` agora inclui o `clientId` (OIDC) no objeto `brand` passado a cada tela renderizada. Hosts com IdP único e múltiplos produtos podem escolher tema/shell por client de forma robusta (`REGISTRY[brand.clientId]`) em vez de casar por `appName`. Ver recipe "Per-client auth UI".

## 0.26.0

### Minor Changes

- 262eb79: Back-Channel Logout pronto para sessões cookie-based + DX do client

  Antes, fechar o gap de logout SSO em sessão cookie-based exigia escrever model + service + middleware à mão em cada app (e era fácil esquecer — deixando a sessão válida por até 30 dias após um logout SSO). Agora o AuthKit absorve isso:

  **`@adonis-agora/authkit-client`**

  - `lucidRevocationStore({ connection?, table? })` + interface `RevocationStore`: persistência append-only de revogações (sid/sub/revoked_at), sem precisar declarar model.
  - `BackchannelRevocationMiddleware` (subpath `/backchannel_revocation_middleware`): derruba a sessão revogada na próxima request.
  - `defineConfig({ backchannelLogout: { store } })`: deriva o `onBackchannelLogout` e expõe o store ao middleware.
  - `lucidMirror(Model, { sync, preload, injectGlobalRoles })`: factory do `resolveUser` "espelho local".
  - Middlewares prontos `auth_middleware` (com `roles`) e `silent_auth_middleware` (subpaths).
  - `buildAuthorizeUrl({ extraParams })`: anexa `audience`/`prompt`/`login_hint`/etc. sem manipular URL na mão.
  - `Authenticator.toSharedProps()`: `{ user, globalRoles, appRoles, abilities }` pronto p/ Inertia share.
  - `AuthkitClientManager.impersonate()` / `stopImpersonating()` / `isImpersonating()`: ciclo de impersonação (RFC 8693) gerenciado.
  - `registerOidcClient(router, { redirects, afterLogin, loginMiddleware })`: registra login/callback/logout (+back-channel) absorvendo PKCE/state/exchange/redirect-por-papel do OidcSessionController.

  **`@adonis-agora/authkit-server`**

  - Tabela `auth_session_revocations` gerenciada pelo `ensureAuthkitSchema()` (schema auto-manage) — compartilhável entre apps no mesmo banco.
  - Revogação em massa do admin (`AdminSessionsService.revokeAll`) grava uma revogação `sub` na tabela compartilhada → logout INSTANTÂNEO nos clients cookie-based (antes esperava o refresh token falhar, ~TTL do access token).
  - **Config locks (BREAKING semântico):** settings definidas no `defineConfig` ficam TRAVADAS — config vence e a UI/Admin API não pode alterá-las (`getSetting` → null p/ resolvers caírem no config; `setSetting`/`deleteSetting` → 423 `SettingLockedError`). O console mostra badge "definido via config" e desabilita o controle. Exports: `isSettingLocked`, `lockedSettingKeys`, `deriveLockedSettingKeys`, `SettingLockedError`.
  - **`encrypter` do TOTP agora é DEFAULT (BREAKING):** `lucidAccountStore` encripta o segredo TOTP com `APP_KEY` por padrão (`appKeyEncrypter()`); `encrypter: false` desliga. ⚠️ Segredos gravados em claro por versões anteriores deixam de decriptar — migre ou passe `false`.
  - `jwks: 'auto'` — resolve env-aware (`AUTHKIT_JWKS` inline, senão managed em arquivo); elimina o ternário no config.
  - `adminApi.apiKeys: 'env'` (lê `AUTHKIT_ADMIN_API_KEY`) + `enabled` auto quando há key — elimina o spread condicional.
  - `lucidStores({ account, pat, audit, providerIdentity, webauthnCredential, organizations }, { mfaIssuer, webauthn })`: monta os stores declarando mfaIssuer/webauthn UMA vez.
  - `defineConfig` reusa `mfaIssuer`/`webauthn` do `lucidAccountStore` quando o top-level não os fornece (declare uma vez).
  - `authkitCsrfExceptions(url, { mountPath })`: helper de isenção CSRF das rotas machine-to-machine.
  - **`registerAuthHost(router)` sem opts** — lê mountPath/social/rateLimit/admin/adminApi do `config/authkit.ts` (stash no boot do provider, que roda antes do preload do routes.ts). Acaba com o drift config↔registerAuthHost; `opts` viram só override (ex.: `{ admin: { prefix } }`). Fallback p/ defaults quando não há stash (testes).

## 0.25.3

### Patch Changes

- f67e75e: Logout deixa de mostrar a tela default do oidc-provider ("Do you want to sign-out from…?")

  O RP-initiated logout (end_session) usava o `logoutSource`/`postLogoutSuccessSource` default do oidc-provider — HTML sem estilo, em inglês, pedindo confirmação. Agora um splash de marca ("Saindo…", i18n en/pt-BR) auto-confirma o logout (injeta `logout=yes` e submete via JS, com `<noscript>` acessível), e a tela de sucesso (quando não há `post_logout_redirect_uri`) também é tematizada.

## 0.25.2

### Patch Changes

- fa2e89f: New `accountHome` config — and the account area no longer dumps users on the PAT screen

  Post-login at `/account/login` (without `return_to`), e-mail confirmations, and non-admin redirects away from the console used to land on `/account/tokens` (the Personal Access Tokens screen) — hostile for regular users. The default destination is now **`/account/security`** and is configurable via `accountHome` in `defineConfig` (point it at your app's home to land users straight in the product).

## 0.25.1

### Patch Changes

- e2086c2: Admin console: finish the nuqs URL-state migration and pin SPA deps
  - **nuqs URL state now covers every page.** The Audit and Sessions pages join Users and Orgs in keeping navigation and filter state (page, type filter, pagination) in the query string via [nuqs](https://nuqs.47ng.com/)'s generic React adapter — completing the migration shipped in 0.25.0. Every view + filter combination is deep-linkable and survives refresh; switching pages clears shared filter params so state never leaks between views. Ephemeral UI (modals/forms) stays in React state.
  - **Per-user "Disconnect all devices"** (shipped in 0.25.0, now documented): the admin user drawer's Actions row revokes a single user's sessions + grants via `POST {prefix}/api/users/:id/revoke-sessions` — the admin-side equivalent of the self-service "Sign out of all devices" on `/account/security`.
  - **Pinned SPA dependencies** to exact versions: `nuqs@2.8.9` and `recharts@3.8.1` (no `^` range).
  - **Console internals refactored for maintainability** (no behavior change): the 1.1k-line `orgs.containers.tsx` was split into focused modules (`org_settings.containers.tsx`, `org_members.containers.tsx`, shared `UserPicker` and form primitives); the org-settings forms got real types (`OrgPolicyValue`, `RolesCatalogValue`) with boundary normalization instead of `any`; `catch (err: any)` normalized to the canonical `unknown` pattern; the debounce hook deduplicated into `lib/use_debounce.ts`.

## 0.25.0

### Minor Changes

- 6a011b2: Admin console UX: real forms for org settings, user search everywhere, interactive charts
  - **Organization settings got a real UI**: `organizations_policy` is now a proper form (self-create toggle, invitation TTL, role chips editor) and `roles_catalog` an inline role list editor (name + description, ADMIN locked) — no more raw JSON textareas. A read-only summary of the effective value shows even when not editing.
  - **Linking users to an org no longer requires a UUID**: "Add member" and the create-org "Owner" field are now a user search (by email/name, debounced) with a picker; member/invite roles are selects instead of free-text.
  - **Overview charts are interactive**: sign-ins/sign-ups per day rebuilt with Recharts — gradient area, dotted grid, hover tooltip with per-day values (shadcn-style), replacing the static SVG sparkline.

## 0.24.0

### Minor Changes

- 55467df: Automatic schema management + admin console is React-only
  - **Schema auto-management (default on)**: AuthKit now creates its own tables on boot (`authkit_oidc_payloads`, `auth_settings`, `auth_password_history` and the three organizations tables) and additively adds columns introduced by updates — never drops or alters existing columns. Disable with `schema: { autoManage: false }` and call the new exported `ensureAuthkitSchema(db)` inside a migration you own (idempotent, additive). Runtime settings, password history and organizations now work out of the box.
  - **Edge admin console removed**: the React SPA is the only admin console. `admin: { ui: 'edge' }` and the `ui` config field are gone, along with the Edge admin controllers and views (~30 routes). The SPA was already the default; this deletes the parallel legacy surface.
  - **`views` autocomplete**: `inertiaRenderer({ views })` is now typed with the `AuthkitScreen` union — IDE autocomplete for every known screen name, still open for custom strings. The array is a set: order never mattered, now the docs say so.
  - Fix: packaging import-smoke no longer tries to import the console SPA's Vite bundles in Node.

### Patch Changes

- Export sudo mode helpers (`requireSudo`, `isSudoActive`, `markSudo`, `SUDO_SESSION_KEY`, `SUDO_MODE_DEFAULTS`, `resolveEffectiveSudoMode`, `SudoModeSetting`, `ResolvedSudoModeSetting`) from the server package so host applications can enforce step-up authentication in their own controllers.

## 0.23.0

### Minor Changes

- feat(account): global sign-out — revoke all sessions across all devices

  **Server (`@adonis-agora/authkit-server`):**

  - `POST /account/api/sessions/revoke-all` — revokes all OIDC sessions/grants for the account
    and terminates the current Adonis console session (global logout).
    Returns `{ ok: true, signedOut: true }` so the UI can redirect to login.
    Emits audit event `account.signed_out_all`.

  **React SDK (`@adonis-agora/authkit-react`):**

  - `RevokeAllResult` type (`{ ok, signedOut, ...rest }`)
  - `client.account.sessions.revokeAll()` method
  - `useAccountRevokeAllSessionsMutationOptions()` hook (account namespace;
    distinct from the admin `useRevokeAllSessionsMutationOptions`)

## 0.22.0

### Minor Changes

- feat(settings): org-scoped runtime settings (org → global → default resolution)
  - `auth_settings` table gains `organization_id` column (nullable; NULL = global). Unique constraint on (key, organization_id).
  - `RuntimeSettings` methods gain optional `orgId` param: `getSetting(key, orgId?)`, `setSetting(key, value, updatedBy?, orgId?)`, `deleteSetting(key, orgId?)`, `listSettings(orgId?)`. New `getEffective(key, orgId?)` helper resolves org → global → null.
  - Cache is org-scope-aware (cache key includes orgId).
  - `resolveEffectiveOrganizationsPolicy` and `resolveEffectiveRolesCatalog` accept optional `orgId` and resolve org → global → default. All other resolvers remain global-only.
  - Console JSON API (`/api/settings`) and Admin REST API accept `?organizationId=` query param for scoped reads/writes/deletes.
  - Org detail drawer in console admin shows "Organization Settings" section for org-scopable keys (`organizations_policy`, `roles_catalog`) with source badges (from org / from global / default) and inline JSON editor.
  - `@adonis-agora/authkit-react` client: `settings.list(orgId?)`, `settings.set(key, value, orgId?)`, `settings.remove(key, orgId?)`. `authkitKeys.admin.settings(orgId?)`. `useSettingsQueryOptions(orgId?)`, `useSetSettingMutationOptions(orgId?)`, `useRemoveSettingMutationOptions(orgId?)`.
  - `SettingEntry` type gains `organizationId: string | null` field.
  - Existing rows default to `organization_id = NULL` (global) — no data migration needed.

## 0.21.0

### Minor Changes

- feat(console): gestão completa de organizations no console admin React

  Adiciona CRUD completo de organizações na JSON API do console React
  (console_orgs_controller) e na SPA (Orgs.tsx + orgs.containers.tsx):

  **Novos endpoints no console React JSON API (`{adminPrefix}/api/orgs/*`):**

  - `POST   /api/orgs` → criar org (name + slug + ownerAccountId)
  - `PATCH  /api/orgs/:id` → editar nome/logo
  - `DELETE /api/orgs/:id` → remover org
  - `POST   /api/orgs/:id/members` → adicionar membro (accountId + role)
  - `PATCH  /api/orgs/:id/members/:accountId` → alterar role do membro
  - `DELETE /api/orgs/:id/members/:accountId` → remover membro
  - `POST   /api/orgs/:id/invitations` → criar convite (email + role)
  - `DELETE /api/orgs/:id/invitations/:invitationId` → revogar convite

  Todos os endpoints retornam 404 `capability_unsupported` quando o store não
  suporta organizações. Lógica reutiliza `AdminOrgsService` (sem duplicação).

  **SDK `@adonis-agora/authkit-react`:**

  - `client.admin.orgs`: novos métodos `addMember`, `removeMember`,
    `updateMemberRole`, `createInvitation`, `revokeInvitation`
  - Novos hooks: `useAddOrgMemberMutationOptions`, `useRemoveOrgMemberMutationOptions`,
    `useUpdateOrgMemberRoleMutationOptions`, `useCreateOrgInvitationMutationOptions`,
    `useRevokeOrgInvitationMutationOptions`

  **SPA do console:**

  - Botão "New organization" na header (modal com name + slug auto-gerado + ownerAccountId)
  - Empty state com CTA de criar
  - Drawer da org: editar nome/logo, deletar (com confirmação), listar membros com
    add/mudar-role/remover, convites pendentes com criar e revogar
  - Padrão containers + skeleton + QueryBoundary + toasts

  i18n: strings em inglês (interface do console); mensagens de erro do servidor em pt-BR.

## 0.20.3

### Patch Changes

- fix(console): register GET/POST api/users/:id/sessions routes before shell catch-all

  The admin React console drawer for a user was failing with "Unexpected token '<',
  '<!doctype'... is not valid JSON" because `GET {adminBase}/api/users/:id/sessions`
  and `POST {adminBase}/api/users/:id/revoke-sessions` were not registered in React
  mode — the catch-all served the SPA shell HTML instead of JSON.

  Adds `userSessions` and `userRevokeSessions` methods to `ConsoleSessionsController`
  (reusing the existing per-account logic via a private helper) and registers both
  routes before the `${ap}/*` catch-all in `register_auth_host.ts`.

## 0.20.2

### Patch Changes

- fix(sessions): listagem global no console admin quando accountId ausente
  - `ConsoleSessionsController.index`: sem `accountId` retorna lista global de todas as sessões ativas (todas as contas) em vez de 400
  - `AdminSessionsService.listAllSessions()`: enumera todas as sessões via adapter, resolve email por conta com cache (evita N+1), limita a 500 entradas com flag `truncated`
  - `AdminSession`: novo campo opcional `email`
  - `sessionDto`: inclui `email` na projeção JSON
  - `AdminSessionEntry` (react types): campo `email: string | null`
  - `UserSessionsResult` (react types): campo `truncated?: boolean`; renomeia `canList` → `supported` para alinhar com a resposta real do servidor
  - SPA `sessions.containers.tsx`: exibe email acima do accountId na coluna Account quando presente
  - Testes: cobre listagem global, truncamento a 500, capability ausente e resolução de email

## 0.20.1

### Patch Changes

- Fix "Failed to execute 'fetch' on 'Window': Illegal invocation": the typed client stored `globalThis.fetch` unbound and called it as an instance method, losing the Window binding. The default fetch is now bound to `globalThis`. The admin console SPA is also refactored into per-section containers, each with its own loading skeleton and a `react-error-boundary`-backed error state with retry.

## 0.20.0

### Minor Changes

- Typed front-end client, TanStack Query hooks, and account JSON API:
  - **Account self-service JSON API** (`/account/api/*`): session-authed, CSRF-protected endpoints for profile, security overview, password/email change, sessions, authorized apps, MFA/passkeys, PATs and organizations — the data layer for client-side account screens. Login/consent stay postback for security.
  - **Typed front-end client** in `@adonis-agora/authkit-react`: `createAuthkitClient()` (auto-reads `window.__AUTHKIT__`) exposing `client.admin.*` and `client.account.*`, plus `AuthkitClientError`.
  - **TanStack Query hooks** (Tuyau-style): ready-made `use*QueryOptions`/`use*MutationOptions` for every admin and account endpoint, structured `authkitKeys` for invalidation, `AuthkitClientProvider` + `createAuthkitQueryClient()`. `@tanstack/react-query` is a new peer dependency.
  - **Admin console SPA** now consumes these hooks internally (client-side fetching via TanStack Query) instead of a bespoke fetch wrapper.

## 0.19.0

### Minor Changes

- Helpers públicos da sessão do console: `getAccountId(ctx)`, `hasAccountSession(ctx)` e `consoleLoginUrl(returnTo?)` (+ re-export de `ACCOUNT_SESSION_KEY`) — para proteger rotas próprias e integrar pacotes de terceiros (ex.: adonis-telescope) sem depender de detalhes internos.

## 0.18.3

### Patch Changes

- Fix React admin console JSON API returning HTML ("Unexpected token '<'"): the shell catch-all `{prefix}/*` was registered before the `{prefix}/api/*` routes, and AdonisJS matches wildcards by registration order, so the catch-all swallowed every API request and served the HTML shell. The API and asset routes are now registered before the catch-all.

## 0.18.2

### Patch Changes

- Fix React admin console serving the "Build Required" fallback instead of the SPA: the Vite dist was emitted to build/host/ui-dist but the compiled admin_shell_controller (rootDir ./ → build/src/host/admin_console) resolves the dist at build/src/host/ui-dist, so the readFile always failed in production. Vite now outputs to the matching path and the build asserts the dist lands where the controller reads it.

## 0.18.1

### Patch Changes

- Fix boot crash with `admin: { ui: 'react' }`: the React shell was served from two GET routes (`{prefix}` and `{prefix}/*`) sharing the same controller+method, so AdonisJS auto-derived the same route name for both and threw "A route with name console_shell.serve already exists" at boot. The shell, asset and catch-all routes now carry explicit unique names.

## 0.18.0

### Minor Changes

- Rodauth parity completion + React admin console:
  - **Sudo mode**: `sudo_mode` setting + `/account/confirm` (password or passkey) re-confirmation with a grace window; `requireSudo` gates password/email change, account deletion, MFA/passkey management and PAT actions.
  - **OTP lockout**: `otp_lockout` setting locks the second factor after repeated TOTP/recovery failures and unlocks via emailed link (`GET /auth/otp-unlock/:token`, `onOtpUnlock` hook).
  - **Common-password block**: `password_policy.blockCommon` (default on) rejects the ~10k most common passwords offline, before the HIBP check.
  - **Account expiration**: `account_expiration` setting blocks login for accounts inactive beyond N days (reactivate via password reset) + `authkit:accounts:expire-scan` command for cron with warning emails.
  - **WebAuthn autofill**: `auth_methods.passkeyAutofill` enables conditional-mediation passkey suggestions on the login field; new `usePasskeyAutofill` React hook.
  - **React admin console (new default)**: `admin: { ui: 'react' }` serves a real Vite-built React SPA (build-and-serve, bundled in the package — zero host setup) with a dark/light telescope-style theme, consuming a session-authed JSON API under `{prefix}/api/*`. `ui: 'edge'` keeps the classic server-rendered console.

## 0.17.1

### Patch Changes

- Fix broken console templates in 0.17.0: the styles partial `@include` shared a line with `</head>`, which the Edge lexer cannot tokenize — every console page crashed. Do not use 0.17.0.

## 0.17.0

### Minor Changes

- Console UX:
  - **`return_to` on console login**: the account/admin guards now redirect to `/account/login?return_to=<original path>` and the login POST sends you back where you were heading (server-side validated, open-redirect proof). Custom login pages receive a `returnTo` prop and should propagate it as a hidden input.
  - **Roles catalog**: new `/admin/roles` page manages the global-role catalog (runtime setting `roles_catalog`; ADMIN is protected). The users page assigns roles via checkboxes from the catalog instead of free text; roles a user holds that left the catalog show an "out of catalog" badge and can only be removed. Doctor warns when `admin.roles` references a role missing from the catalog.

### Patch Changes

- 55eb9d7: Elimina o FOUC (flash de página sem estilo) em todas as telas server-rendered do host (login, account, console admin): o Tailwind Play CDN (gerava CSS em runtime no browser) foi substituído por CSS estático gerado no build e embutido inline via partial Edge.

## 0.16.0

### Minor Changes

- Breaking cleanup (0.x, no external consumers): every deprecation shim is gone.
  - Policy now lives ONLY in runtime settings (DB) with library defaults — removed from config: static `clients`, lockout policy fields (`store` stays), rate-limit buckets (`enabled`/`store` stay), `notifications`, trusted-devices `enabled`/`days`, `admin.impersonation`, organizations `roles`/`allowSelfCreate`/`invitationTtlHours`, and `password.policy`/`password.checkPwned` store options (`legacyVerifier`/`pepper`/`pwnedTimeoutMs` stay — they are code/infra).
  - Removed commands `authkit:clients:import` and the legacy `authkit:rotate-keys` alias. New `authkit:clients:create` creates OIDC clients programmatically through the configured storage (confidential secret printed once; `--public`, repeatable `--redirect-uri`/`--grant`, `--json`).
  - Removed the no-op `passthroughParsed` option from `jsonColumn` and the `checkLegacyPolicyConfig` doctor check.

### Patch Changes

- Updated dependencies
  - @adonis-agora/authkit-core@0.4.0

## 0.15.2

### Patch Changes

- Fix RuntimeSettings against a real Lucid database: queries used `db.table()` (Lucid's INSERT query builder) for SELECT/DELETE, so the table probe always failed and every runtime setting reported "table absent" on real hosts. Reads/deletes now use `db.from()`; verified end-to-end against Postgres on a named connection.

## 0.15.1

### Patch Changes

- RuntimeSettings now probes the `auth_settings` table with a real `SELECT` (search_path-aware) instead of `schema.hasTable`, and follows the account store's named connection (`lucidAccountStore` exposes `connectionName` from the model). Hosts storing auth on a named connection (e.g. `connection: 'auth'`) no longer see every runtime setting as "table absent".

## 0.15.0

### Minor Changes

- Rodauth parity + runtime-first management:
  - **Verified email change** (`verify_login_change`): logged-in users change their email with confirmation sent to the NEW address and a security warning to the CURRENT one; cancellable, hashed tokens, `email_change` runtime setting, `onEmailChangeConfirm`/`onEmailChangeNotice` mail hooks.
  - **Security notification emails**: automatic notices for password changed, MFA enabled/disabled, passkey added/removed and email changed — `security_notifications` setting, `onSecurityNotice` hook overrides defaults.
  - **Advanced password hygiene**: password reuse history (optional `auth_password_history` table + `password_history` setting), password pepper (`password.pepper: string | string[]` with rotation and lazy re-hash), password expiration (optional `password_changed_at` column + forced change step at login), email-verification grace period (`require_verified_email.graceDays`).
  - **Session policies** (`session_policy` setting): explicit remember-me checkbox backed by oidc-provider transient sessions + runtime TTL holder, single-session enforcement (revokes other sessions on login), idle timeout for the account/admin consoles.
  - **Runtime-first management**: 18 runtime setting keys are now the single source of policy (setting > legacy config fallback > library default) — lockout, rate-limit buckets, password policy/HIBP, notifications, trusted devices, token TTLs (live via holder), admin impersonation and organizations policy join the existing toggles; legacy config policy fields are deprecated (kept as fallback) and reported by the new doctor check; new `authkit:settings:list|get|set|unset` ace commands write through the configured storage; the admin settings page is organized into sections.

## 0.14.0

### Minor Changes

- Render seam hardening for SSR hosts:
  - **Admin console always renders the built-in edge views** — the management area is library chrome, never routed through the host's custom renderer (custom-rendered hosts were 500ing on `/admin` because no `admin/*` pages exist on the host).
  - **`inertiaRenderer({ prefix, views?: string[] })`**: with the new `views` allowlist only listed screens go through Inertia; everything else silently falls back to the built-in edge views instead of crashing SSR with "Cannot read properties of undefined (reading 'default')" when the host page doesn't exist. Omitting `views` keeps the previous behavior. The react configure stub now scaffolds the allowlist.

## 0.13.1

### Patch Changes

- Fix Postgres json/jsonb columns crashing model hydration: `jsonColumn`'s `consume` blindly `JSON.parse`d every value, but Postgres drivers return json/jsonb columns already deserialized (objects/arrays) — hydrating `global_roles` blew up with `"[object Object]" is not valid JSON` (500 on the admin console right after login). `consume` now passes non-strings through, parses strings, and falls back safely on invalid JSON. The `passthroughParsed` option is deprecated (always on).

## 0.13.0

### Minor Changes

- Configurable Admin REST API prefix: `registerAuthHost(router, { adminApi: { prefix: '/authkit/api' } })` mounts the API under a custom prefix (default `/api/authkit/v1` unchanged; `adminApi: true` keeps working). The SDK remote driver gains a matching `apiPrefix` option in `createAuthkit`.

## 0.12.0

### Minor Changes

- Embedding & login-surface control:
  - **Configurable admin console prefix**: `registerAuthHost(router, { admin: { prefix: '/auth/admin' } })` mounts every console route, view link and redirect under a custom prefix (default `/admin`; `admin: true` unchanged). Admin REST API path is unaffected.
  - **`auth_methods` runtime setting**: choose from the admin UI which login methods the screens offer — password, magic link, passkey and which configured social providers. `forgotPassword` is auto-derived (no password method → no forgot-password link/endpoints), the social list intersects with code-configured providers, and an all-off setting fail-safes back to config defaults. New "Authentication methods" card in `/admin/settings` with dependency hints, plus doctor checks.

## 0.11.2

### Patch Changes

- `authkit:doctor` jwks check now reads the input shape (`jwksConfig`) instead of the materialized keyset, restoring the "managed without store = ephemeral key per boot" warning on resolved configs.

## 0.11.1

### Patch Changes

- Fix ace commands reading the raw config provider: `authkit:doctor`, `authkit:users:import`, `authkit:keys:rotate` and the legacy `authkit:rotate-keys` read `config.get('authkit')` directly, which returns the UNRESOLVED config provider that `defineConfig` exports — so every field (issuer, accountStore, jwks) looked missing against a perfectly valid host config. The commands now resolve the provider via the new `resolveAuthkitConfig` helper (plain-object configs still pass through). The resolved config also gains `jwksConfig`, an echo of the jwks INPUT shape (source/store/algorithm), since the resolved `jwks` is the materialized keyset and loses those fields needed by key rotation.

## 0.11.0

### Minor Changes

- Runtime-first administration:
  - **Three new runtime toggles** (auth_settings-backed, with admin console cards showing effective state): `registration` (open/close self-service signup without affecting org invites or admin-created users; static fallback `registration.enabled`), `require_verified_email` (overrides `login.requireVerifiedEmail` across password/magic-link/passkey flows), and `maintenance_mode` (`{ enabled, message? }` — blocks login/signup/forgot for non-admins with a maintenance page while admin accounts keep logging in; userinfo/introspection/existing sessions keep working; the Admin API is never blocked, providing a guaranteed escape hatch). Audit events `maintenance.enabled`/`maintenance.disabled`.
  - **Clients are now managed at runtime** (admin console + Admin REST API are the canonical path): the static `clients` config field is optional and deprecated (boot warning, doctor warning, console banner). New `authkit:clients:import` ace command (`--dry-run`) migrates config clients to the adapter preserving secrets and skipping existing ones. Booting with zero configured clients is fully supported. New doctor check warns when clients live in a volatile adapter. Backchannel logout URI/session-required are now editable via console and API.

### Patch Changes

- Updated dependencies
  - @adonis-agora/authkit-core@0.3.1

## 0.10.0

### Minor Changes

- Runtime settings + bot protection UI toggle:
  - **Runtime settings store**: optional capability-probed `auth_settings` table with `SettingsCapability`, `supportsSettings` type guard and a `RuntimeSettings` service (15s TTL cache, fail-safe fallback to static config on any DB error or missing table).
  - **Bot protection runtime toggle**: the `bot_protection` setting key (`{ enabled, on? }`) turns bot protection on/off and overrides protected actions without redeploying — the `verify` hook still comes from config (it is code). No setting/table = static config, zero breaking changes.
  - **Admin console**: new `/admin/settings` page with the bot-protection card (toggle + action checkboxes, disabled state when `verify` is not configured, schema hint when the table is absent). Audit event `settings.updated`.
  - **Admin REST API**: `GET/PUT/DELETE /api/authkit/v1/settings[/:key]` (404 when capability absent).
  - **SDK**: `authkit.settings.list()/get()/set()/delete()` in both remote and embedded drivers.
  - **Doctor**: `checkSettings` warns about an orphan `bot_protection` setting when `botProtection.verify` is absent from config.

## 0.9.0

### Minor Changes

- Round 7 — production pack + multi-tenancy:
  - **Organizations (multi-tenancy)**: optional capability-probed tables (`auth_organizations`, `auth_organization_members`, `auth_organization_invitations`), per-org roles (owner/admin/member), email invitations with hashed tokens, active-org session cookie with `org_id`/`org_slug`/`org_role` claims in id_token/userinfo/JWT access tokens, `/account/orgs` page, admin console section, Admin REST API (`/api/authkit/v1/organizations`), SDK `organizations.*` namespace (remote + embedded), React `useOrganizations`/`useOrganization`/`useSwitchOrganization`/`useOrgInvitations` hooks plus `<OrganizationSwitcher />` and `<OrganizationProfile />` components.
  - **LGPD/GDPR compliance**: self-service and admin account deletion with full cascade (sessions, grants, PATs, passkeys, identities, MFA, avatar) and audit anonymization (stable pseudonym), data export endpoint (`GET /account/security/export`), `login.requireVerifiedEmail` gate across password/magic-link/passkey flows, SDK `users.delete()`.
  - **User migration & password hygiene**: transparent lazy password rehash on login, `password.legacyVerifier` hook for foreign hash formats, `authkit:users:import` ace command (JSON/NDJSON, `--dry-run`), configurable `password.policy`, HaveIBeenPwned k-anonymity breach check (fail-safe), React `usePasswordStrength` + `<PasswordStrengthMeter />`.
  - **JWT access tokens (RFC 9068)**: `accessTokens: { format: 'jwt' }` with per-resource overrides, `verifyJwtAccessToken` local validation in the client package, `authkit:keys:rotate` command with grace-period JWKS rotation.
  - **Bot protection**: pluggable vendor-agnostic `botProtection` config (Turnstile/hCaptcha-ready, fail-safe) on login/signup/reset.
  - **New-device login notification**: `notifications.newDeviceEmail` + `mail.onNewDeviceLogin` hook driven by the trusted-device signal.
  - **Console polish**: session context (user-agent/OS/IP/geo via pluggable `resolveGeo`), RFC 8693 impersonation panel (`admin.impersonation`, default off), dashboard with MAU/daily sign-ins, `GET /api/authkit/v1/stats` + SDK `stats()`.

### Patch Changes

- Updated dependencies
  - @adonis-agora/authkit-core@0.3.0

## 0.8.0

### Minor Changes

- 93bfc4f: Admin REST API (/api/authkit/v1) com API keys — base do SDK

## 0.7.0

### Minor Changes

- 40c7737: Avatar upload no console de conta via o `@adonisjs/drive` do app (config `uploads.avatars`). Por padrão usa o disk default do app, diretório `authkit/avatars`, até 5MB; sobreponível por disk/directory/maxSizeMb. Loader lazy e fail-safe: sem o drive instalado/configurado a feature degrada para o input de URL e o input de arquivo é escondido. Aceita jpg/jpeg/png/webp; tipo/tamanho inválidos flasham erro i18n (EN+PT). Audita `profile.updated` com `{ via: 'upload' | 'url' }`.

## 0.6.0

### Minor Changes

- 0c33640: Round 4 — events/webhooks, DPoP client, full e2e harness, polish.

  **server (minor):** add `events` config — observe every audit event in-process (`onEvent`)
  and/or via an HMAC-signed webhook (`x-authkit-signature: sha256=...`, 5s fire-and-forget,
  never throws into the request path). When set, the resolved `audit` sink becomes a fan-out
  (original sink + onEvent + webhook), preserving the admin `list()` query. Also: a full
  interaction e2e harness driving login → consent → token (plus step-up MFA and device-flow
  variants) through the real host controllers, and English `authkit:doctor` messages. Builds on
  the existing consent/account-console, admin user CRUD, profile self-service, trusted-device,
  and passwordless (magic-link / passkey-first) features.

  **client (minor):** add DPoP (RFC 9449) proof generation — `generateDpopKeyPair()` (jose
  ES256, exportable JWK) and `createDpopProof({ key, htm, htu, nonce?, accessToken? })` producing
  a signed `dpop+jwt`, plus `dpopJwkThumbprint()`.

## 0.5.0

### Minor Changes

- 687501c: Built-in UI strings now default to English; pt-BR ships as a built-in locale (`i18n: { locale: 'pt-BR' }`). BREAKING-ish for hosts relying on pt-BR defaults: set the locale explicitly.

## 0.4.0

### Minor Changes

- Console completo + protocolo: sessões/grants ativos com revogação no admin,
  troca de senha/e-mail self-service, alerta de login de IP novo; Device
  Authorization Grant (RFC 8628), DPoP, PAR e step-up acr/MFA; `authkit:doctor`
  e `authkit:rotate-keys` (keystore de JWKS com rotação).
- 1872a30: DX & ops infra:
  - New package `@adonis-agora/authkit-testing` — test helpers for host apps:
    `createTestIdentity`, `mintTestIdToken` + `serveJwks`/`testJwks`/`jwksFromKey`
    (real RS256 tokens validated by a local JWKS), `fakeAuthenticator`, and a
    capability-aware `fakeAccountStore`.
  - `node ace authkit:doctor` — validates host config and prints ✅/⚠️/❌ findings
    (issuer/mountPath, clients, accountStore capabilities, session, shield, ally,
    rate-limit, admin, webauthn, jwks). Non-zero exit on errors.
  - `node ace authkit:rotate-keys` — rotates managed JWKS signing keys via a new
    file-backed keystore (`jwks: { source: 'managed', store }`), keeping the last
    N public keys so pre-rotation tokens still verify.

### Patch Changes

- Updated dependencies [1872a30]
  - @adonis-agora/authkit-core@0.2.0

## 0.3.0

### Minor Changes

- Console admin (B6): CRUD de clients OIDC armazenados no adapter (DB-backed).
  `/admin/clients` agora cria/edita/deleta clients dinâmicos (client_id/secret
  gerados, secret exibido uma única vez, regenerate-secret, redirect/grants/auth
  method editáveis), além de listar os estáticos do config (read-only). Adapter
  ganha `listClients?()` opcional (implementado no database e redis via SCAN; UI
  degrada graciosamente quando não suportado). Cache de clients do oidc-provider
  invalidado a cada escrita. Novos audit events `client.created/updated/deleted`.

## 0.2.0

### Minor Changes

- Refactors do code review (comportamento preservado, contratos mais limpos):

  **server (minor):**

  - `AccountStore` decomposto em interfaces de capacidade (`CoreAccountStore`,
    `MfaCapability`, `WebauthnCapability`, `ProviderIdentityCapability`) com type
    guards (`supportsMfa`/`supportsPasskeys`/`supportsProviderIdentity`). O tipo
    `AccountStore` continua existindo (core & Partial<capacidades>) — compatível.
    `lucidAccountStore` agora OMITE os métodos de capacidades não configuradas em
    vez de lançar em runtime; social login sem provider-identity degrada pro login.
  - Sequência login+lockout centralizada em `attemptPasswordLogin` (era duplicada
    em 2 controllers).
  - `adminGuard` agora retorna 404 quando `admin.enabled: false` (fecha bypass de
    drift entre config e `AuthHostOptions.admin`).
  - `dynamicRegistration.management: true` sem `enabled: true` agora falha no
    resolve do config (RFC 7592 exige 7591).
  - Serialização JSON dos mixins unificada em `jsonColumn()` (semântica por coluna
    preservada).

  **client (minor):**

  - POST ao token endpoint unificado (`exchangeCode`/`refreshTokens`/`exchangeToken`).
  - Introspection + claims→Identity compartilhados entre resolvers; `pat`/`opaque`
    agora também mapeiam `picture→profile.avatarUrl` e `sid→sessionId` (alinhados
    ao `jwt`).

  **react (patch):**

  - Helpers genéricos de roles; warn de dev no `useAuth` quando não há
    `AuthProvider` nem shared prop do Inertia.

## 0.1.1

### Patch Changes

- Corrige os stubs de scaffolding (`node ace configure`):
  - Usa os nomes renomeados dos pacotes (`@adonis-agora/authkit-*`) — antes os
    stubs ainda importavam de `@authkit/*` (inexistente), gerando código quebrado.
  - O model `AuthUser` scaffoldado passa a usar a **conexão default da aplicação**
    (config/database.ts) por padrão, em vez de forçar `static connection = 'auth'`.
    Para isolar o AuthKit num schema/banco dedicado, basta definir a conexão no
    model — documentado no próprio stub. A lib cria as tabelas no banco do app, ou
    onde o dev definir.
