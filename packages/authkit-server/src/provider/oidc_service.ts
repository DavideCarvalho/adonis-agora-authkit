import { createHmac } from 'node:crypto';
import { type MetricsRecorder, NoopRecorder } from '@adonis-agora/authkit-core';
import Koa from 'koa';
import mount from 'koa-mount';
import type { ActiveOrgInfo } from '../accounts/account_store.js';
import { ProviderIdentities } from '../accounts/provider_identities.js';
import type { JsonFetcher } from '../cimd/safe_fetch.js';
import type {
  AccountSecretsCapability,
  ResealOptions,
  SealedColumnReport,
} from '../crypto/authkit_crypto.js';
import {
  isConfigProviderValue,
  isResolvedServerConfig,
  type ResolvedServerConfig,
} from '../define_config.js';
import {
  normalizeActiveOrg,
  readActiveOrgFromKoaCtx,
  verifyActiveOrgMembership,
} from '../host/active_org_cookie.js';
import { bindBearerAccount } from '../host/bearer_account.js';
import { isFirstPartyClient } from '../host/branding.js';
import type { SigningAlg } from '../keys/jwks_manager.js';
import {
  listKeyInfos,
  type ManagedKeyInfo,
  type RotationPlan,
  signingKeyAgeDays,
  toPublicJwks,
} from '../keys/keystore.js';
import type { KeystoreManager } from '../keys/keystore_manager.js';
import { KeystoreReadOnlyError } from '../keys/keystore_read_only.js';
import type { McpMetadataDocumentResolver } from '../mcp/mcp_clients.js';
import { wireProviderEvents } from '../observability/wire_provider_events.js';
import { buildProvider, type SessionTtlHolder, type TokenTtlHolder } from './build_provider.js';
import { createInteractionActions, type InteractionActions } from './interaction_actions.js';
import { registerTokenExchange } from './token_exchange.js';

/** Stable structural fingerprint: functions are boot-wired fixed points and compare equal. */
function fingerprintValue(value: unknown): string {
  const seen = new WeakSet<object>();
  const walk = (current: unknown): unknown => {
    if (typeof current === 'function') return '[function]';
    if (current === null || typeof current !== 'object') return current;
    if (seen.has(current)) return '[circular]';
    seen.add(current);
    if (Array.isArray(current)) return current.map(walk);
    if (current instanceof Map) {
      return [...current.entries()]
        .map(([k, v]) => [walk(k), walk(v)])
        .sort(([a], [b]) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    }
    if (current instanceof Set) return [...current].map(walk).sort();
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(current).sort()) {
      out[key] = walk((current as Record<string, unknown>)[key]);
    }
    return out;
  };
  return JSON.stringify(walk(value));
}

function assertValidServerConfig(config: unknown): asserts config is ResolvedServerConfig {
  if (!isResolvedServerConfig(config)) {
    throw new Error(
      'authkit: config/authkit.ts resolved to an invalid config (expected the defineConfig result)',
    );
  }
  if (!URL.canParse(config.issuer)) {
    throw new Error(`authkit: \`issuer\` must be an absolute URL, got "${config.issuer}"`);
  }
  if (!config.jwks || !Array.isArray(config.jwks.keys)) {
    throw new Error('authkit: `jwks` must resolve to { keys: [...] }');
  }
  if (!config.ttl || typeof config.ttl !== 'object') {
    throw new Error('authkit: `ttl` must resolve to an object of token/session TTLs');
  }
  if (!config.accountStore || typeof config.accountStore !== 'object') {
    throw new Error('authkit: `accountStore` is required in the resolved config');
  }
}

export class OidcService {
  #provider!: ReturnType<typeof buildProvider>;
  #callback!: (req: any, res: any) => void;
  #interactions!: InteractionActions;
  #publicJwks!: { keys: Record<string, any>[] };
  #signingJwks!: { keys: Record<string, any>[] };
  #appKey: string;

  get provider(): ReturnType<typeof buildProvider> {
    return this.#provider;
  }
  get callback(): (req: any, res: any) => void {
    return this.#callback;
  }
  get interactions(): InteractionActions {
    return this.#interactions;
  }
  /**
   * @internal Os clientes MCP resolvidos por Client ID Metadata Document (cache deste processo),
   * ou `null` com os documentos desligados por config.
   */
  get metadataDocuments(): McpMetadataDocumentResolver | null {
    return (this.#provider as any)?.authkitMetadataDocuments ?? null;
  }
  /**
   * JWKS PÚBLICO do keystore em uso pelo provider ATUAL (o mesmo que o `jwks_uri`
   * serve). Troca junto com o provider num `reloadKeys`/rotação — quem verifica JWT
   * in-process (ex.: `oidcBearerGuard`) lê daqui a cada verificação.
   */
  get publicJwks(): { keys: Record<string, any>[] } {
    return this.#publicJwks;
  }
  /**
   * @internal JWKS PRIVADO em uso (mesmas chaves do `publicJwks`). Só para quem
   * assina in-process com o keystore do IdP — tokens de delegação e recibos de
   * personal agents. Troca junto com o provider numa rotação.
   */
  get signingJwks(): { keys: Record<string, any>[] } {
    return this.#signingJwks;
  }

  /**
   * @internal Segredo derivado da app key para um uso (`label`) — HMAC dos nonces
   * DPoP de uma extension de personal agents, por exemplo. Igual em todas as instâncias, sem expor a chave.
   */
  deriveSecret(label: string): Buffer {
    return createHmac('sha256', this.#appKey).update(`authkit:${label}`).digest();
  }

  /** Pathname do issuer sem barra final (ex.: `/oidc`). Vazio quando montado na raiz. */
  readonly mountPath: string;
  recorder: MetricsRecorder;
  /** Holder mutável dos TTLs de sessão OIDC (lido sincronamente pelo oidc-provider). */
  readonly sessionTtlHolder: SessionTtlHolder;
  /** Holder mutável dos TTLs de access/id/refresh tokens (lido sincronamente pelo oidc-provider). */
  readonly tokenTtlHolder: TokenTtlHolder;
  #config: ResolvedServerConfig;
  /** Closures de acesso ao cofre de chaves (injetadas pelo provider para hot-reload). */
  #deps: {
    /** Relê o keystore do cofre e devolve o JWKS (sem `iat`). Ausente → reloadKeys é no-op. */
    jwksLoader?: () => Promise<{ keys: Record<string, any>[] }>;
    /** Token barato de mudança do cofre (kid/etag/mtime) p/ o poll. */
    keystoreHead?: () => Promise<string | null>;
    /** 2.x: assinatura push do cofre; quando presente dispensa o poll de head(). */
    keystoreWatch?: (onChange: () => void) => Promise<(() => void | Promise<void>) | void>;
    /** Fábrica do KeystoreManager (necessária para rotateKeys e keystoreAgeDays). */
    keystoreManager?: () => Promise<KeystoreManager>;
    fetchMetadataDocument?: JsonFetcher;
    onMetadataDocumentRejected?: (clientId: string, reason: string) => void;
    /**
     * Provider-supplied resolver for {@link reload}: no input re-resolves `config/authkit.ts`
     * (including a `configProvider`); an input validates/applies that config directly.
     */
    resolveConfig?: (input?: unknown) => Promise<ResolvedServerConfig>;
    /** Rebuilds the metrics recorder when `observability` changes on reload (provider hook). */
    createRecorder?: (config: ResolvedServerConfig) => Promise<MetricsRecorder>;
    /** Provider hook after a config swap (settings locks, bound stores, settings source). */
    onConfigReload?: (
      next: ResolvedServerConfig,
      previous: ResolvedServerConfig,
    ) => void | Promise<void>;
  };
  /** Mutex de serialização de reloadKeys/reload: encadeia execuções para nunca sobrepor builds. */
  #reloadChain: Promise<void> = Promise.resolve();
  /** Mutex de serialização de rotateKeys: evita que duas rotações concorrentes se sobreponham. */
  #rotateChain: Promise<unknown> = Promise.resolve();

  get config(): ResolvedServerConfig {
    return this.#config;
  }

  #identities?: ProviderIdentities;
  /**
   * Identidades de provider das contas — a ligação que o "Entrar com <provider>" usa.
   * Para o host ligar uma conta a um provider fora do login social sem tocar no
   * account store cru. Ver {@link ProviderIdentities}.
   */
  get identities(): ProviderIdentities {
    this.#identities ??= new ProviderIdentities(() => this.#config.accountStore);
    return this.#identities;
  }

  /** @internal Loader de JWKS do cofre (usado por reloadKeys). */
  get jwksLoader(): (() => Promise<{ keys: Record<string, any>[] }>) | undefined {
    return this.#deps.jwksLoader;
  }

  /** @internal Token barato de mudança do cofre (usado pelo poll de reload). */
  get keystoreHead(): (() => Promise<string | null>) | undefined {
    return this.#deps.keystoreHead;
  }

  /** @internal Assinatura push do cofre (usada pelo provider no lugar do poll). */
  get keystoreWatch():
    | ((onChange: () => void) => Promise<(() => void | Promise<void>) | void>)
    | undefined {
    return this.#deps.keystoreWatch;
  }

  constructor(
    config: ResolvedServerConfig,
    appKey: string,
    recorder: MetricsRecorder = new NoopRecorder(),
    deps: {
      /** Relê o keystore do cofre e devolve o JWKS (sem `iat`). Ausente → reloadKeys é no-op. */
      jwksLoader?: () => Promise<{ keys: Record<string, any>[] }>;
      /** Token barato de mudança do cofre (kid/etag/mtime) p/ o poll. */
      keystoreHead?: () => Promise<string | null>;
      /** 2.x: assinatura push do cofre; quando presente dispensa o poll de head(). */
      keystoreWatch?: (onChange: () => void) => Promise<(() => void | Promise<void>) | void>;
      /** Fábrica do KeystoreManager (necessária para rotateKeys e keystoreAgeDays). */
      keystoreManager?: () => Promise<KeystoreManager>;
      /** Busca dos Client ID Metadata Documents (testes). Default: a busca à prova de SSRF. */
      fetchMetadataDocument?: JsonFetcher;
      /** Um Client ID Metadata Document foi recusado (log). */
      onMetadataDocumentRejected?: (clientId: string, reason: string) => void;
      /** Provider-supplied resolver for {@link reload}. */
      resolveConfig?: (input?: unknown) => Promise<ResolvedServerConfig>;
      createRecorder?: (config: ResolvedServerConfig) => Promise<MetricsRecorder>;
      onConfigReload?: (
        next: ResolvedServerConfig,
        previous: ResolvedServerConfig,
      ) => void | Promise<void>;
    } = {},
  ) {
    this.#config = config;
    this.#appKey = appKey;
    this.recorder = recorder;
    this.#deps = deps;
    // Inicializa o holder de TTL com os valores do config estático.
    // Será atualizado em runtime quando a setting `session_policy` for salva/apagada.
    const configSessionSec = config.ttl.session;
    this.sessionTtlHolder = {
      rememberSec: Math.max(1, configSessionSec),
      transientSec: Math.max(1, configSessionSec),
    };
    // Inicializa o holder de TTL de tokens com os valores do config estático.
    // Será atualizado em runtime quando a setting `token_ttl` for salva/apagada.
    this.tokenTtlHolder = {
      accessTokenSec: Math.max(1, config.ttl.accessToken),
      idTokenSec: Math.max(1, config.ttl.idToken),
      refreshTokenSec: Math.max(1, config.ttl.refreshToken),
    };
    // mountPath é estável (o issuer nunca muda): deriva diretamente de config.issuer
    // para que #buildAndWire possa ser chamado sem precisar reconstituir o mountPath.
    this.mountPath = new URL(config.issuer).pathname.replace(/\/+$/, '');
    this.#buildAndWire(config.jwks);
  }

  #buildAndWire(
    jwks: { keys: Record<string, any>[] },
    config: ResolvedServerConfig = this.#config,
    recorder: MetricsRecorder = this.recorder,
  ): void {
    const provider = buildProvider(
      { ...config, jwks },
      {
        appKey: this.#appKey,
        fetchMetadataDocument: this.#deps.fetchMetadataDocument,
        onMetadataDocumentRejected: this.#deps.onMetadataDocumentRejected,
        findAccount: async (ctx, sub) => {
          const user = await config.findAccount(sub);
          if (!user) return undefined;

          // Fonte PRIMÁRIA: a org persistida no Grant no consent (request do
          // browser). No fluxo authorization code o id_token é mintado no /token
          // — server-a-servidor, SEM cookies — então o cookie abaixo não existe
          // ali. O cookie continua como FALLBACK para fluxos em que o id_token
          // sai no próprio authorize (implicit/hybrid), onde a request é do browser.
          const claimedOrg =
            normalizeActiveOrg(ctx?.oidc?.entities?.Grant?.activeOrg) ??
            readActiveOrgFromKoaCtx(ctx);
          // O `claimedOrg` é um RETRATO do consent (ou do cookie): o refresh o
          // reemite por até 30 dias. Antes de virar claim, ele é conferido no store
          // — membership e org ATUAIS, papel ATUAL (ver `verifyActiveOrgMembership`).
          // Memoizado por chamada de `findAccount`: `claims()` pode rodar mais de uma
          // vez no mesmo mint (id_token + userinfo) e a pergunta é a mesma.
          let verifiedOrg: Promise<ActiveOrgInfo | null> | undefined;
          const currentOrg = () =>
            (verifiedOrg ??= verifyActiveOrgMembership(config.accountStore, user.id, claimedOrg));

          // GATE de least-privilege: roles globais e claims de org só são emitidas
          // para clients FIRST-PARTY. Capturamos o clientId aqui (fora do closure
          // `claims()`, pois o `ctx` da request vive neste escopo).
          //
          // SEM allowlist declarada, todo client registrado é first-party. O gate
          // costumava ser `config.branding ? isFirstParty(...) : false`, o que
          // fazia a AUSÊNCIA de um bloco de TEMA significar "ninguém é
          // first-party": num host sem `branding`, todo RP recebia
          // `globalRoles: []` — em silêncio, e assimetricamente, porque o console
          // admin lê roles da sessão e seguia funcionando.
          //
          // Isto não abre as roles para qualquer um: a claim está amarrada ao
          // escopo `roles` (ver `claims` em `build_provider.ts`), então o client
          // ainda precisa ter sido registrado por um admin E pedir `scope=roles`.
          // Quem hospeda clients de terceiros declara `firstPartyClients` e fecha
          // a lista.
          const clientId: string | undefined = ctx?.oidc?.client?.clientId;
          // Um cliente MCP (registrado pelo `/reg` ou por Client ID Metadata Document) entra sem
          // um admin o cadastrar: nunca é first-party.
          const mcpClient =
            ctx?.oidc?.client?.clientIdIssuedAt !== undefined ||
            (!!clientId && this.metadataDocuments?.has(clientId) === true);
          const firstParty = !mcpClient && isFirstPartyClient(config.firstPartyClients, clientId);

          return {
            accountId: user.id,
            claims: async (_use: string, _scope: string) => {
              const base: Record<string, unknown> = {
                sub: user.id,
                ...(user.email
                  ? {
                      email: user.email,
                      email_verified:
                        (await config.accountStore.isEmailVerified?.(user.id)) ?? false,
                    }
                  : {}),
                name: user.name,
                picture: user.avatarUrl,
              };
              // roles/org_* são dados de autorização interna: só para first-party.
              if (firstParty) {
                const activeOrg = await currentOrg();
                base[config.globalRolesClaim] = config.resolveTokenRoles
                  ? await config.resolveTokenRoles(user, { clientId, activeOrg })
                  : (user.globalRoles ?? []);
                // Emite claims de org somente quando há uma org ativa na sessão E a
                // conta ainda é membro dela (conferido no store, papel atual).
                if (activeOrg) {
                  base.org_id = activeOrg.orgId;
                  base.org_slug = activeOrg.orgSlug;
                  base.org_role = activeOrg.orgRole;
                  // Display name, so a relying party labels the active org without a call.
                  if (activeOrg.orgName) base.org_name = activeOrg.orgName;
                }
              }
              return base;
            },
          };
        },
      },
      this.sessionTtlHolder,
      this.tokenTtlHolder,
    );
    wireProviderEvents(provider, recorder);

    // KILL SWITCH de impersonation (`admin.impersonation`, default `true`).
    // Com a flag em `false` o grant simplesmente NÃO EXISTE no provider — o
    // token endpoint responde `unsupported_grant_type` — em vez de existir e
    // recusar caso a caso. É a mesma flag que fecha o painel do console
    // (`console_impersonation_controller.ts`): uma declaração, duas superfícies.
    if (config.admin.impersonation) {
      registerTokenExchange(provider, {
        findAccount: config.findAccount,
        globalRolesClaim: config.globalRolesClaim,
        resolveTokenRoles: config.resolveTokenRoles,
        // Allowlist de roles que autorizam impersonation — a MESMA de
        // `config.admin.roles` usada pelos guards do console (default
        // `['ADMIN']`). Permite que um host use papel próprio (ex.: `admin`
        // minúsculo num store de roles próprio) sem alterar `globalRoles`.
        adminRoles: config.admin.roles,
        // Resource indicators (RFC 8707) suportados: o `audience` default + cada
        // resource declarado. Usado para validar `audience`/`resource` no pedido de
        // token-exchange — alvos fora desta lista são rejeitados (invalid_target).
        supportedResources: [
          config.accessTokens.audience,
          ...Object.keys(config.accessTokens.resources),
        ],
        // LOAD-BEARING: sem isto o gate de status do alvo dentro de
        // `token_exchange.ts` degrada para "allowed" (o campo é opcional, para não
        // quebrar hosts com stores mínimos) e um admin consegue impersonar uma
        // conta que acabou de desabilitar, recebendo tokens plenamente funcionais.
        accountStore: config.accountStore,
        audit: config.audit,
        impersonateAdmins: config.admin.impersonateAdmins,
      });
    }

    // Quando o issuer tem um path (ex.: http://host/oidc), o provider precisa ser
    // MONTADO sob esse path via koa-mount. Isso faz o oidc-provider gerar URLs de
    // discovery e redirects de resume/interaction CORRETAMENTE prefixados (ex.:
    // /oidc/auth, /oidc/jwks). Apenas remover o prefixo de req.url (abordagem antiga)
    // fazia o provider se enxergar na raiz e anunciar URLs sem o /oidc.
    // Para issuer na raiz, o mountPath é vazio e usamos o callback Node direto.
    let callback: (req: any, res: any) => void;
    if (this.mountPath && this.mountPath !== '/') {
      const koa = new Koa();
      // O app externo PRECISA herdar as Keygrip keys do provider. Sob koa-mount as
      // requisições do provider rodam no contexto do app EXTERNO, então `ctx.cookies`
      // usa as keys deste app. Sem isso, os cookies (_interaction, _session) seriam
      // assinados/lidos de forma inconsistente entre o fluxo via mount (authorize) e as
      // chamadas diretas `interactionDetails`/`interactionFinished` (que usam o contexto
      // do provider), quebrando o "interaction session id cookie not found".
      koa.keys = (provider as any).keys;
      koa.proxy = (provider as any).proxy;
      koa.use(mount(this.mountPath, provider as any));
      callback = koa.callback();
    } else {
      callback = provider.callback();
    }

    const interactions = createInteractionActions(provider, {
      verifyCredentials: config.verifyCredentials,
      appKey: this.#appKey,
    });

    // Atribuição atômica no final: um throw antes deste ponto não corrompe o estado.
    this.#provider = provider;
    this.#callback = callback;
    this.#interactions = interactions;
    this.#publicJwks = toPublicJwks(jwks);
    this.#signingJwks = jwks;
    this.#config = config;
    this.recorder = recorder;
  }

  #enqueueReload<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#reloadChain.then(task, task);
    this.#reloadChain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /**
   * Recarrega as chaves de assinatura AO VIVO: relê o keystore do cofre e reconstrói
   * o provider com o JWKS novo, trocando a instância atomicamente (#buildAndWire faz
   * build-em-locais → assign no fim). No-op quando não há `jwksLoader` (source:'jwks'
   * inline ou managed sem store).
   *
   * Serializado por mutex (#reloadChain): chamadas concorrentes são enfileiradas em
   * vez de executar em paralelo, evitando builds sobrepostos.
   */
  async reloadKeys(): Promise<void> {
    return this.#enqueueReload(async () => {
      const loader = this.#deps.jwksLoader;
      if (!loader) return;
      const jwks = await loader();
      this.#buildAndWire(jwks, this.#config, this.recorder);
    });
  }

  /**
   * Applies a new config without redeploy, keeping this same {@link OidcService} instance (the
   * `'authkit.server'` binding and the `services/main` singleton stay the same, and host code
   * reading `service.config` sees the new values).
   *
   * - Without arguments: re-resolves `config/authkit.ts` (including a `configProvider`).
   * - With a config: validates and applies that config directly.
   *
   * Validation and the new provider build happen before the swap; if anything throws, the error
   * propagates and the previous config/provider keeps serving. Covers config-dependent runtime
   * pieces: account/PAT stores, adapter/session adapter, audit/events, TTLs, branding, rate/
   * lockout/runtime policy, features (passwordless, MFA, DPOP, PAR, device flow, organizations,
   * service tenants, MCP clients, access tokens), social, custom login/MFA methods, whatsapp,
   * email hooks, renderer, i18n, observability recorder, route-independent settings and their
   * locks. Signing keys keep using the existing keystore hot-reload (`reloadKeys()` / rotation).
   *
   * Boot-wired changes are REFUSED with a clear error (previous config kept): `issuer`,
   * `mountPath`/`routes` (mounted routes), `webauthn` RP fields (rpId/rpName/origin), `jwks`
   * store/source, `admin`/`adminApi` enabled toggles, `social` presence, `headless`, `sudo.methods`
   * list, `personalAgents` route prefix/extensions and `mcpClients` resources. Those need a restart.
   */
  reload(nextConfig?: unknown): Promise<ResolvedServerConfig> {
    return this.#enqueueReload(() => this.#performConfigReload(nextConfig));
  }

  async #performConfigReload(nextConfig?: unknown): Promise<ResolvedServerConfig> {
    const previous = this.#config;
    let next: ResolvedServerConfig;
    if (this.#deps.resolveConfig) {
      next = await this.#deps.resolveConfig(nextConfig);
    } else if (nextConfig === undefined) {
      throw new Error(
        '[authkit-server] reload() without a config needs config/authkit.ts as a config provider (boot the AuthkitServerProvider first)',
      );
    } else {
      if (isConfigProviderValue(nextConfig)) {
        throw new Error(
          '[authkit-server] an un-resolved config provider needs the AuthkitServerProvider: call reload() on the booted service to resolve it',
        );
      }
      const candidate = nextConfig as { adapter?: unknown; issuer?: unknown } | null;
      if (
        candidate &&
        typeof candidate === 'object' &&
        'adapter' in candidate &&
        !isResolvedServerConfig(candidate)
      ) {
        throw new Error(
          '[authkit-server] reload(config) with a plain config input needs the AuthkitServerProvider to resolve its adapter; pass the resolved config or call reload() on the provider-bound service',
        );
      }
      next = nextConfig as ResolvedServerConfig;
    }
    assertValidServerConfig(next);
    this.#assertReloadable(previous, next);

    let nextRecorder = this.recorder;
    if (fingerprintValue(previous.observability) !== fingerprintValue(next.observability)) {
      if (!this.#deps.createRecorder) {
        throw new Error(
          'authkit: changing `observability` on reload requires the AuthkitServerProvider (the metrics recorder is created there)',
        );
      }
      nextRecorder = await this.#deps.createRecorder(next);
    }

    // Use the currently active signing keys (keystore reload/rotation may be ahead of `next.jwks`).
    this.#buildAndWire(this.#signingJwks, next, nextRecorder);

    if (fingerprintValue(previous.ttl) !== fingerprintValue(next.ttl)) {
      this.sessionTtlHolder.rememberSec = Math.max(1, next.ttl.session);
      this.sessionTtlHolder.transientSec = Math.max(1, next.ttl.session);
      this.tokenTtlHolder.accessTokenSec = Math.max(1, next.ttl.accessToken);
      this.tokenTtlHolder.idTokenSec = Math.max(1, next.ttl.idToken);
      this.tokenTtlHolder.refreshTokenSec = Math.max(1, next.ttl.refreshToken);
    }
    await this.#deps.onConfigReload?.(next, previous);
    return next;
  }

  #assertReloadable(previous: ResolvedServerConfig, next: ResolvedServerConfig): void {
    if (previous.issuer !== next.issuer) {
      throw new Error(
        'authkit: changing `issuer` on reload requires a restart (it is wired at boot)',
      );
    }
    const unchanged = (field: string, before: unknown, after: unknown) => {
      if (fingerprintValue(before) !== fingerprintValue(after)) {
        throw new Error(
          `authkit: changing \`${field}\` on reload requires a restart (it is wired at boot)`,
        );
      }
    };
    if ((previous.mountPath ?? '/oidc') !== (next.mountPath ?? '/oidc')) {
      throw new Error(
        'authkit: changing `mountPath` on reload requires a restart (routes are mounted at boot)',
      );
    }
    const nextIssuerPath = new URL(next.issuer).pathname.replace(/\/+$/, '');
    if (nextIssuerPath !== this.mountPath) {
      throw new Error(
        'authkit: changing `mountPath` on reload requires a restart (routes are mounted at boot)',
      );
    }
    unchanged('webauthn', previous.webauthn, next.webauthn);
    unchanged('routes', previous.routes, next.routes);
    unchanged('lockedRouteOptions', previous.lockedRouteOptions, next.lockedRouteOptions);
    unchanged('jwks', previous.jwksConfig, next.jwksConfig);
    unchanged('admin.enabled', previous.admin?.enabled, next.admin?.enabled);
    unchanged('adminApi.enabled', previous.adminApi?.enabled, next.adminApi?.enabled);
    if (Boolean(previous.social) !== Boolean(next.social)) {
      throw new Error(
        'authkit: changing `social` on reload requires a restart (routes are mounted at boot)',
      );
    }
    unchanged('sudo.methods', previous.sudo?.methods, next.sudo?.methods);
    unchanged(
      'headless',
      previous.headless ? { baseUrl: previous.headless.baseUrl } : undefined,
      next.headless ? { baseUrl: next.headless.baseUrl } : undefined,
    );
    unchanged(
      'personalAgents',
      previous.personalAgents
        ? {
            prefix: previous.personalAgents.prefix,
            extensions: previous.personalAgents.extensions?.map((e) => ({
              id: e.id,
              prefix: e.prefix,
            })),
          }
        : undefined,
      next.personalAgents
        ? {
            prefix: next.personalAgents.prefix,
            extensions: next.personalAgents.extensions?.map((e) => ({
              id: e.id,
              prefix: e.prefix,
            })),
          }
        : undefined,
    );
    unchanged(
      'mcpClients',
      previous.mcpClients
        ? { allowed: previous.mcpClients.allowed, resources: previous.mcpClients.resources }
        : undefined,
      next.mcpClients
        ? { allowed: next.mcpClients.allowed, resources: next.mcpClients.resources }
        : undefined,
    );
  }

  /** Idade (dias) da chave de assinatura corrente, ou null (sem keystore gerenciável). */
  async keystoreAgeDays(): Promise<number | null> {
    const build = this.#deps.keystoreManager;
    if (!build) return null;
    const m = await build();
    return signingKeyAgeDays(await m.read());
  }

  /** Lista as chaves managed (kid/alg/idade/ativa), ou [] se não há keystore gerenciável. */
  async listManagedKeys(): Promise<ManagedKeyInfo[]> {
    const build = this.#deps.keystoreManager;
    if (!build) return [];
    const m = await build();
    return listKeyInfos(await m.read());
  }

  /**
   * Rotaciona a chave de assinatura e aplica ao vivo (rotate → reloadKeys → audit
   * keys.rotated). Lança quando não há keystore gerenciável. Usado pelo scheduler e
   * pelo endpoint admin "rotacionar agora".
   *
   * Serializado por mutex (#rotateChain): chamadas concorrentes são enfileiradas para
   * que duas rotações nunca se sobreponham em processo (evita perda silenciosa de escrita).
   * Cada caller recebe o resultado da SUA própria rotação.
   */
  async rotateKeys(
    keep: number,
    retire = false,
    actor?: { actorId: string },
  ): Promise<{ newKid: string; retiredKids: string[]; keptKids: string[] }> {
    if (this.keystoreReadOnly) throw new KeystoreReadOnlyError('rotate');
    const run = async () => {
      const build = this.#deps.keystoreManager;
      if (!build) throw new Error('AuthKit: rotação indisponível (jwks não é managed+store).');
      const m = await build();
      const { newKid, retiredKids, store } = await m.rotate(keep, retire);
      await this.reloadKeys();
      const keptKids = store.keys.map((k) => k.kid as string);
      await this.#config.audit
        ?.record({
          type: 'keys.rotated',
          ...(actor ? { actorId: actor.actorId } : {}),
          metadata: { newKid, retiredKids, keptKids, retire },
        })
        .catch(() => {});
      return { newKid, retiredKids, keptKids };
    };
    // serializa: encadeia após a rotação em voo; cada caller recebe o resultado da SUA rotação
    const result = this.#rotateChain.then(run, run) as Promise<{
      newKid: string;
      retiredKids: string[];
      keptKids: string[];
    }>;
    this.#rotateChain = result.catch(() => {}); // a cadeia segue mesmo se uma rotação falhar
    return result;
  }

  /**
   * Gera uma chave e a publica no JWKS sem assinar com ela (`staged`); a próxima rotação a
   * promove. Aplica ao vivo e audita `keys.generated`. Lança sem keystore gerenciável.
   */
  async generateKey(alg?: SigningAlg, actor?: { actorId: string }): Promise<{ kid: string }> {
    if (this.keystoreReadOnly) throw new KeystoreReadOnlyError('generate');
    const run = async () => {
      const build = this.#deps.keystoreManager;
      if (!build) throw new Error('AuthKit: geração indisponível (jwks não é managed+store).');
      const { kid } = await (await build()).generate(alg);
      await this.reloadKeys();
      await this.#config.audit
        ?.record({
          type: 'keys.generated',
          ...(actor ? { actorId: actor.actorId } : {}),
          metadata: { kid, alg: alg ?? null },
        })
        .catch(() => {});
      return { kid };
    };
    const result = this.#rotateChain.then(run, run) as Promise<{ kid: string }>;
    this.#rotateChain = result.catch(() => {});
    return result;
  }

  /**
   * Retira uma chave que não assina (sai do JWKS; tokens dela deixam de validar). Aplica ao vivo
   * e audita `keys.retired`. Lança para a chave ativa, `kid` desconhecido ou sem keystore.
   */
  async retireKey(
    kid: string,
    actor?: { actorId: string },
  ): Promise<{ retiredKid: string; keptKids: string[] }> {
    if (this.keystoreReadOnly) throw new KeystoreReadOnlyError('retire');
    const run = async () => {
      const build = this.#deps.keystoreManager;
      if (!build) throw new Error('AuthKit: retirada indisponível (jwks não é managed+store).');
      const store = await (await build()).retire(kid);
      await this.reloadKeys();
      const keptKids = store.keys.map((k) => k.kid as string);
      await this.#config.audit
        ?.record({
          type: 'keys.retired',
          ...(actor ? { actorId: actor.actorId } : {}),
          metadata: { kid, keptKids },
        })
        .catch(() => {});
      return { retiredKid: kid, keptKids };
    };
    const result = this.#rotateChain.then(run, run) as Promise<{
      retiredKid: string;
      keptKids: string[];
    }>;
    this.#rotateChain = result.catch(() => {});
    return result;
  }

  /** O plano de uma rotação, sem tocar o keystore (`null` sem keystore gerenciável). */
  async planKeyRotation(keep: number, retire = false): Promise<RotationPlan | null> {
    const build = this.#deps.keystoreManager;
    if (!build) return null;
    return (await build()).plan(keep, retire);
  }

  /**
   * O que o AuthKit guarda selado em repouso — o keystore (chaves privadas do JWKS) e os
   * segredos TOTP (`auth_mfa.totp_secret`) — por coluna: quantos estão na chave atual, numa
   * antiga, no formato anterior ou ilegíveis. Sem `report`, sela de novo os que não estão na
   * chave atual (`all`: todos). `authkit:crypto:reseal` e o doctor `authkit.crypto`.
   */
  async sealedAtRest(
    options: ResealOptions & { report?: boolean } = {},
  ): Promise<{ dryRun: boolean; columns: SealedColumnReport[] }> {
    // readOnly: a instância que escreve o keystore é quem o sela de novo (e os segredos TOTP, que
    // estão no mesmo banco). Relatório e dry-run só leem.
    if (this.keystoreReadOnly && !options.report && options.dryRun !== true) {
      throw new KeystoreReadOnlyError(
        'reseal',
        'AuthKit: this instance has `jwks.readOnly` set, so it cannot reseal the keystore. Run `node ace authkit:crypto:reseal` on the instance that writes the keystore (it reseals the TOTP secrets too).',
      );
    }
    const columns: SealedColumnReport[] = [];
    const build = this.#deps.keystoreManager;
    if (build) {
      const manager = await build();
      const keystore = options.report
        ? await manager.sealedReport()
        : await manager.reseal(options);
      if (keystore) columns.push(keystore);
    }
    const secrets = (this.#config.accountStore as { accountSecrets?: AccountSecretsCapability })
      ?.accountSecrets;
    if (secrets) columns.push(await secrets.reseal(options));
    return { dryRun: options.dryRun === true && !options.report, columns };
  }

  /**
   * `true` com `jwks.readOnly`: esta instância lê o keystore que outra escreve. rotate/generate/
   * retire/reseal lançam {@link KeystoreReadOnlyError}; o agendador de rotação não roda.
   */
  get keystoreReadOnly(): boolean {
    return (this.#config as { jwksConfig?: { readOnly?: boolean } }).jwksConfig?.readOnly === true;
  }

  /** `true` quando o JWKS é managed com um keystore persistido (rotacionável). */
  get hasManagedKeystore(): boolean {
    return !!this.#deps.keystoreManager;
  }

  /**
   * Invalida o cache de clients DINÂMICOS do oidc-provider (a `dynamicClients`
   * QuickLRU em `instance(provider)`). DEVE ser chamado após qualquer escrita
   * (create/update/delete) no model `Client` via adapter, pelo console admin.
   *
   * NOTA sobre o porquê: o oidc-provider v9 cacheia clients carregados do adapter
   * numa LRU CUJA CHAVE É O HASH (sha256) DO PAYLOAD persistido — não o client_id.
   * Por isso uma alteração de metadata já é "auto-invalidante": `Client.find` relê o
   * adapter, hasheia o payload NOVO, dá cache-miss e reconstrói o client. Mesmo assim
   * limpamos a LRU explicitamente para (a) tornar o efeito imediato e determinístico
   * (sem depender de pressão de LRU para expulsar a entrada antiga, agora inalcançável)
   * e (b) liberar a entrada órfã na hora. É o caminho de invalidação suportado: a LRU
   * é um detalhe interno acessível via o helper `weak_cache` do próprio provider.
   */
  async evictDynamicClientCache(): Promise<void> {
    try {
      const wc: any = await import('oidc-provider/lib/helpers/weak_cache.js');
      const get = wc.default ?? wc.get;
      const int = get(this.provider);
      int?.dynamicClients?.clear?.();
    } catch {
      // Estrutura interna mudou numa versão futura do oidc-provider: a invalidação por
      // hash-de-conteúdo (acima) continua garantindo correção; só perdemos a expulsão
      // imediata da entrada órfã. Best-effort — não propaga erro pro caminho da request.
    }
  }

  /**
   * Vincula a conta de um access token que você verificou FORA do guard bearer do
   * AuthKit (ex.: o endpoint MCP do `@adonis-agora/agent`) a esta request:
   * `getAccountId(ctx)` e `realAccountId(ctx)` passam a devolver `accountId`, e
   * `impersonationState(ctx)` responde "sem impersonation". Uma sessão de console
   * na mesma request continua ganhando.
   */
  bindBearerAccount(ctx: object, accountId: string): void {
    bindBearerAccount(ctx, accountId);
  }
}
