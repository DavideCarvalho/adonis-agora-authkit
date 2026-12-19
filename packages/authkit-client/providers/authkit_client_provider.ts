// Single source of this package's container bindings (see container_bindings.ts).
// A bare side-effect import so the declaration survives into the emitted `.d.ts`.
import '../container_bindings.js';
import { randomUUID } from 'node:crypto';
import type { SessionResolver } from '@adonis-agora/authkit-core';
import { HttpContext } from '@adonisjs/core/http';
import type { ApplicationService } from '@adonisjs/core/types';
import { decodeJwt, type JWTVerifyGetKey } from 'jose';
import {
  ACCOUNT_EXTENSIONS_BINDING,
  ClientAccountExtensionRegistry,
  serveAccountExtensions,
} from '../src/account_extensions.js';
import { publishAppCatalogInBackground } from '../src/app_calls/catalog.js';
import { AppCallsConfigError } from '../src/app_calls/config.js';
import {
  AppCallerVerifier,
  installAgoraContext,
  resolveAppCaller,
} from '../src/app_calls/inbound.js';
import { AppKeysClient, type OkpJwk } from '../src/app_calls/keys.js';
import {
  AppCallsInstallError,
  fetchPassesThroughAppCalls,
  type InstalledAppCalls,
  installAppCalls,
} from '../src/app_calls/outbound.js';
import { Authenticator } from '../src/authenticator.js';
import {
  type AuthorizationRequest,
  assertCallbackBelongs,
  type CompleteAuthorizationParams,
  type CompletedAuthorization,
  type CreateAuthorizationRequestParams,
  completeAuthorization,
  createAuthorizationRequest,
} from '../src/authorization.js';
import { validateLogoutToken } from '../src/backchannel_logout.js';
import {
  type ResolvedClientConfig,
  resolveClientConfigValue,
  validateResolvedClientConfig,
} from '../src/define_config.js';
import {
  clearDiscoveryCacheForIssuer,
  conventionEndpoints,
  discoverEndpoints,
  mergeEndpoints,
  type OidcEndpoints,
} from '../src/discovery.js';
import {
  type IdTokenClaims,
  type ValidateIdTokenOptions,
  validateIdToken,
} from '../src/id_token.js';
import { getJwks } from '../src/jwks.js';
import { contextTenancyEnabled } from '../src/observability/context_bridge.js';
import { exchangeToken, refreshTokens } from '../src/oidc_login.js';
import { authkitOrgLabels, installOrgLabeler } from '../src/org_labels.js';
import type { ResolverFactory } from '../src/resolvers/factory.js';
import { type AuthkitTenant, createTenantOf } from '../src/tenant_of.js';
import type { TokenSet } from '../src/types.js';

interface SessionLike {
  get(key: string): unknown;
  put(key: string, value: unknown): void;
  forget(key: string): void;
}

type CtxWithSession = HttpContext & { session?: SessionLike };

/** Margem (ms) antes do `expiresAt` em que o access token é renovado proativamente. */
const REFRESH_SKEW_MS = 60_000;

/**
 * O que fica guardado em `${sessionKey}_impersonator` durante uma impersonação:
 * o token set do ATOR mais o vínculo com a sessão que o guardou.
 *
 * Versões <= 0.14 guardavam o TokenSet cru, sem vínculo — ver {@link readParked}.
 */
interface ParkedImpersonation {
  tokenSet: TokenSet;
  binding: string;
}

/** Aceita só o formato COM vínculo; o formato legado (TokenSet cru) vira `null`. */
function readParked(value: unknown): ParkedImpersonation | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<ParkedImpersonation>;
  if (typeof candidate.binding !== 'string' || !candidate.binding) return null;
  if (!candidate.tokenSet || typeof candidate.tokenSet !== 'object') return null;
  return candidate as ParkedImpersonation;
}

/** Deps injetáveis (relógio/fetch) para testar `maybeRefresh` sem rede/tempo real. */
export interface RefreshDeps {
  now?: () => number;
  fetchImpl?: typeof fetch;
}

/** The slice of the AdonisJS logger the manager uses. */
export interface AuthkitClientLogger {
  warn(obj: object, msg: string): void;
}

export interface AuthkitClientManagerDeps {
  /** Where best-effort failures (refresh, logout without end_session) are reported. */
  logger?: AuthkitClientLogger;
  /** fetch used for discovery (tests). */
  fetchImpl?: typeof fetch;
  /**
   * Key function for id_token and logout_token signatures, replacing the
   * discovered `jwks_uri` (tests, or a JWKS shipped with the app).
   */
  keys?: JWTVerifyGetKey;
  /**
   * Provider-supplied resolver used by {@link AuthkitClientManager.reload}: no input re-resolves
   * `config/authkit_client.ts` (including a `configProvider`); an input validates/applies that
   * config directly.
   *
   * @internal
   */
  resolveConfig?: (input?: unknown) => Promise<ResolvedClientConfig>;
}

/** A stable print of the app-calls block (functions fixed at boot compare equal). */
function appCallsFingerprint(calls: ResolvedClientConfig['appCalls']): string {
  if (!calls) return '';
  const catalog =
    typeof calls.catalog === 'function'
      ? `fn:${String((calls.catalog as { name?: unknown }).name ?? '')}`
      : calls.catalog;
  return JSON.stringify({
    name: calls.name,
    partition: calls.partition,
    clientId: calls.clientId ?? null,
    clientSecret: calls.clientSecret ?? null,
    environment: calls.environment ?? null,
    nodeHttp: calls.nodeHttp,
    prewarmTimeoutMs: calls.prewarmTimeoutMs,
    origins: [...calls.origins.entries()].sort(([a], [b]) => a.localeCompare(b)),
    catalog: catalog ?? null,
    catalogEndpoint: calls.catalogEndpoint ?? null,
  });
}

/** The IdP as this client talks to it: its endpoints and the keys its tokens are signed with. */
interface ResolvedIdp {
  endpoints: OidcEndpoints;
  keys: JWTVerifyGetKey;
}

export class AuthkitClientManager {
  #resolverCache?: SessionResolver;
  #config: ResolvedClientConfig;
  /**
   * Refreshes in-flight por sessionId (dedup thundering herd). A promise resolve com o
   * TokenSet renovado (já mesclado) ou `null` se falhou — nunca rejeita. Guarda também
   * o refresh token de origem, pra quem espera saber se é da mesma linhagem.
   */
  #refreshPromises = new Map<string, { refreshToken: string; promise: Promise<TokenSet | null> }>();
  #logger: AuthkitClientLogger;
  /** Serializes concurrent reloads so the last applied config is consistent. */
  #reloadQueue: Promise<void> = Promise.resolve();
  constructor(
    config: ResolvedClientConfig,
    private deps: AuthkitClientManagerDeps = {},
  ) {
    this.#config = config;
    this.#logger = deps.logger ?? { warn: () => {} };
  }

  #extraResolvers = new WeakMap<ResolverFactory, Promise<SessionResolver>>();

  #buildResolver(config: ResolvedClientConfig, factory: ResolverFactory): Promise<SessionResolver> {
    return factory.resolver({
      issuer: config.issuer,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      sessionKey: config.sessionKey,
      globalRolesClaim: config.globalRolesClaim,
      endpoints: () => this.endpoints(),
      logger: this.#logger,
    });
  }

  async #getResolver(factory?: ResolverFactory): Promise<SessionResolver> {
    const config = this.#config;
    if (factory && factory !== config.resolverFactory) {
      let resolver = this.#extraResolvers.get(factory);
      if (!resolver) {
        resolver = this.#buildResolver(config, factory);
        this.#extraResolvers.set(factory, resolver);
      }
      return resolver;
    }
    if (!this.#resolverCache) {
      this.#resolverCache = await this.#buildResolver(config, config.resolverFactory);
    }
    return this.#resolverCache;
  }

  /**
   * The resolved config currently served by this manager. The same manager instance is kept
   * across {@link reload}, so callers holding it always read the new values here.
   */
  get config(): ResolvedClientConfig {
    return this.#config;
  }

  /**
   * Applies a new config without redeploy, IN PLACE (same manager / `services/main` singleton).
   *
   * - Without arguments: re-resolves the stored source `config/authkit_client.ts` (a
   *   `configProvider` is run again; a plain object/input is re-read) through
   *   {@link resolveClientConfigValue}.
   * - With an argument: validates and applies that config directly (resolved config, input or
   *   config provider).
   *
   * Validation and the next resolver build happen before the swap; if anything throws, the error
   * propagates and the previous config, resolver, discovery cache and app-call/key caches keep
   * working. Reload covers `issuer`, `clientId`, `clientSecret`, `redirectUri`, `scopes`,
   * `sessionKey`, `globalRolesClaim`, `endpoints`/`discovery`/`resilience`, `resolver`/`resolveUser`,
   * back-channel callbacks/store, tenancy, `accountConsole` and `orgLabels`; config-dependent
   * caches are dropped: resolver, discovery (old/new issuer), app-caller verifier, key directory
   * client, tenant tokens. Boot-wired `service`/`apps` changes are refused (the global
   * calls-between-apps interceptor and middleware are installed at boot).
   */
  reload(nextConfig?: unknown): Promise<ResolvedClientConfig> {
    const run = this.#reloadQueue.then(
      () => this.#performReload(nextConfig),
      () => this.#performReload(nextConfig),
    );
    this.#reloadQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async #performReload(nextConfig?: unknown): Promise<ResolvedClientConfig> {
    const previous = this.#config;
    let next: ResolvedClientConfig;
    if (this.deps.resolveConfig) {
      next = await this.deps.resolveConfig(nextConfig);
    } else if (nextConfig === undefined) {
      throw new Error(
        '[authkit-client] reload() without a config needs config/authkit_client.ts as a config provider (boot the AuthkitClientProvider first)',
      );
    } else {
      next = await resolveClientConfigValue(undefined, nextConfig);
    }
    next = validateResolvedClientConfig(next);

    if (appCallsFingerprint(previous.appCalls) !== appCallsFingerprint(next.appCalls)) {
      throw new Error(
        'authkit-client: changing `service`/`apps` on reload requires a restart (the calls-between-apps interceptor and middleware are wired at boot)',
      );
    }

    // Build the next resolver BEFORE swapping so a throwing factory leaves the old one serving.
    const nextResolver = await this.#buildResolver(next, next.resolverFactory);

    // Atomic swap: same manager instance, all config-dependent caches dropped.
    this.#config = next;
    this.#resolverCache = nextResolver;
    this.#extraResolvers = new WeakMap();
    this.#appCallerVerifier = undefined;
    this.#appKeysClient?.stop();
    this.#appKeysClient = undefined;
    this.#tenants.clear();
    clearDiscoveryCacheForIssuer(previous.issuer);
    clearDiscoveryCacheForIssuer(next.issuer);
    return next;
  }

  /**
   * The IdP endpoints this client talks to: discovered from
   * `{issuer}/.well-known/openid-configuration` (cached, 15 min by default) with
   * the config's `endpoints` overrides applied on top. With `discovery: false`,
   * the authkit-server convention plus the overrides — no network.
   *
   * Throws `OidcDiscoveryError` when discovery fails and nothing was discovered
   * before; the next call retries.
   */
  async endpoints(): Promise<OidcEndpoints> {
    const { discovery, endpoints: overrides, issuer } = this.#config;
    if (discovery === false) return mergeEndpoints(conventionEndpoints(issuer), overrides);
    return discoverEndpoints(issuer, {
      overrides,
      cacheTtlMs: discovery.cacheTtlMs,
      resilience: this.#config.resilience,
      fetchImpl: this.deps.fetchImpl,
      onError: 'throw',
    });
  }

  /** {@link endpoints} plus the key function every token signature is checked with. */
  async #idp(): Promise<ResolvedIdp> {
    const endpoints = await this.endpoints();
    return { endpoints, keys: this.deps.keys ?? getJwks(endpoints.jwksUri) };
  }

  /**
   * Starts a login: authorize URL with fresh `state`, `nonce` and PKCE, built from
   * this client's config and endpoints. Store `pending` in the session and pass it
   * to {@link completeAuthorization} in the callback.
   *
   * ```ts
   * const { url, pending } = await authkit.createAuthorizationRequest({ extraParams: { prompt: 'login' } })
   * session.put('oidc_pending', pending)
   * return response.redirect(url)
   * ```
   */
  async createAuthorizationRequest(
    options: Partial<
      Pick<CreateAuthorizationRequestParams, 'scopes' | 'extraParams' | 'maxAge'>
    > = {},
  ): Promise<AuthorizationRequest> {
    return createAuthorizationRequest({
      issuer: this.#config.issuer,
      clientId: this.#config.clientId,
      redirectUri: this.#config.redirectUri,
      scopes: options.scopes ?? this.#config.scopes,
      extraParams: options.extraParams,
      maxAge: options.maxAge,
      endpoints: await this.endpoints(),
    });
  }

  /**
   * Finishes a login: checks `state`/`iss`, exchanges the code and validates the
   * id_token (`nonce` included). Does NOT touch the session — call
   * {@link startSession} with the returned `tokens`.
   *
   * Throws `OidcCallbackError`; `error.restartable` means "send them back to login".
   */
  async completeAuthorization(
    params: Pick<CompleteAuthorizationParams, 'pending' | 'callbackParams'>,
  ): Promise<CompletedAuthorization> {
    // Before discovery: a stale or forged callback is restartable even while the IdP is down.
    assertCallbackBelongs(params.pending, params.callbackParams);
    const { endpoints, keys } = await this.#idp();
    return completeAuthorization({
      ...params,
      issuer: this.#config.issuer,
      clientId: this.#config.clientId,
      clientSecret: this.#config.clientSecret,
      redirectUri: this.#config.redirectUri,
      endpoints,
      idToken: { keys },
      resilience: this.#config.resilience,
    });
  }

  /** Validates an id_token issued to this client (issuer, client_id and keys filled in). */
  async validateIdToken(
    idToken: string,
    options: Omit<ValidateIdTokenOptions, 'issuer' | 'clientId' | 'jwksUri' | 'keys'> = {},
  ): Promise<IdTokenClaims> {
    const { endpoints, keys } = await this.#idp();
    return validateIdToken(idToken, {
      ...options,
      issuer: endpoints.issuer,
      clientId: this.#config.clientId,
      keys,
    });
  }

  get clientConfig(): ResolvedClientConfig {
    return this.#config;
  }

  /**
   * Lê o id_token armazenado no token set da sessão. Usado pelo logout federado
   * (RP-initiated) como `id_token_hint` ao redirecionar para `end_session_endpoint`.
   */
  getIdToken(ctx: HttpContext): string | undefined {
    const tokenSet = (ctx as CtxWithSession).session?.get(this.#config.sessionKey) as
      | TokenSet
      | undefined;
    return tokenSet?.idToken || undefined;
  }

  /**
   * Renova o TokenSet da sessão proativamente se o access token estiver perto de
   * expirar (dentro de REFRESH_SKEW_MS) e houver refresh_token, e persiste o resultado
   * de {@link #renew} — incluindo o refresh_token ROTACIONADO — de volta na sessão.
   *
   * Dedup por sessionId: requests concorrentes da mesma sessão (ex.: autosave + vários
   * GETs chegando juntos quando o access token vence) disparam UM refresh só. Quem
   * chegou depois espera o refresh in-flight e grava o TokenSet renovado na SUA
   * PRÓPRIA sessão — cada request tem seu objeto de sessão, e sem isso ele seguiria
   * com o access token vencido (→ 401) e com o refresh token antigo, já invalidado
   * pela rotação, que ele poderia gravar de volta e envenenar a sessão.
   *
   * Best-effort: uma falha (token revogado, IdP fora) vai para o logger e não lança —
   * o resolver lida com a sessão expirada no fluxo normal. Chamado pelo middleware.
   */
  async maybeRefresh(ctx: HttpContext, deps: RefreshDeps = {}): Promise<void> {
    const session = (ctx as CtxWithSession).session;
    if (!session) return;
    const tokenSet = session.get(this.#config.sessionKey) as TokenSet | undefined;
    const refreshToken = tokenSet?.refreshToken;
    if (!tokenSet || !refreshToken) return;

    const now = deps.now ?? Date.now;
    // Sem expiresAt conhecido, não renova proativamente (evita refresh a cada request).
    if (!tokenSet.expiresAt || tokenSet.expiresAt - now() > REFRESH_SKEW_MS) return;

    // Dedup: se já há um refresh in-flight pra esta sessão, espera ele ao invés de
    // disparar outro. O refresh token ROTACIONA — N requests concorrentes chegando
    // juntos fariam N refreshes + N-1 falhas com refresh token já inválido.
    const sessionId = (session as unknown as { sessionId?: string }).sessionId;
    if (sessionId) {
      const inFlight = this.#refreshPromises.get(sessionId);
      // Só aproveita o refresh in-flight se ele partiu do MESMO refresh token que esta
      // request tem — senão o TokenSet renovado é de outra linhagem (ex.: a sessão
      // trocou de token set no meio do caminho) e não pode ser gravado aqui.
      if (inFlight && inFlight.refreshToken === refreshToken) {
        const refreshed = await inFlight.promise;
        if (refreshed) {
          session.put(this.#config.sessionKey, {
            ...refreshed,
            // O vínculo é por sessão (mesmo sessionId → mesmo vínculo); mantém o desta
            // request e só cai no do refresh se esta não tiver.
            impersonationBinding: tokenSet.impersonationBinding ?? refreshed.impersonationBinding,
          } satisfies TokenSet);
        }
        return;
      }
      // Linhagem diferente: segue e faz o próprio refresh (a entrada do mapa passa a
      // ser a desta request; a anterior não a apaga — ver o `finally`).
    }

    // Promise que NUNCA rejeita: resolve com o TokenSet gravado, ou `null` se a
    // renovação falhou — aí o TokenSet original fica como está (o resolver decide).
    const promise: Promise<TokenSet | null> = this.#renew(tokenSet, refreshToken, deps)
      .then((renewed) => {
        session.put(this.#config.sessionKey, renewed);
        return renewed;
      })
      .catch((error: unknown) => {
        // Still best-effort — the resolver handles the expired session — but no
        // longer silent: a misconfigured token endpoint used to fail here forever.
        this.#logger.warn(
          { err: error, issuer: this.#config.issuer },
          'authkit-client: token refresh failed; keeping the current token set',
        );
        return null;
      });

    if (!sessionId) {
      await promise;
      return;
    }

    const entry = { refreshToken, promise };
    this.#refreshPromises.set(sessionId, entry);
    try {
      await promise;
    } finally {
      // Só remove se a entrada ainda é a nossa.
      if (this.#refreshPromises.get(sessionId) === entry) this.#refreshPromises.delete(sessionId);
    }
  }

  /**
   * Um refresh: tokens novos do IdP, id_token reemitido validado, mesclados sobre
   * `tokenSet`. Preserva o id_token / refresh_token anteriores quando o IdP não os
   * reemite, e TAMBÉM o `impersonationBinding`: renovar o token do alvo não muda a
   * sessão, então não pode invalidar o vínculo e trancar o ator na impersonação.
   */
  async #renew(tokenSet: TokenSet, refreshToken: string, deps: RefreshDeps): Promise<TokenSet> {
    const { endpoints, keys } = await this.#idp();
    const next = await refreshTokens({
      issuer: this.#config.issuer,
      clientId: this.#config.clientId,
      clientSecret: this.#config.clientSecret,
      refreshToken,
      tokenEndpoint: endpoints.tokenEndpoint,
      fetchImpl: deps.fetchImpl,
      resilience: this.#config.resilience,
    });
    // OIDC Core §12.2: a re-issued id_token must be valid and about the same
    // end-user. No nonce here — none is sent on refresh.
    if (next.idToken) {
      await validateIdToken(next.idToken, {
        issuer: endpoints.issuer,
        clientId: this.#config.clientId,
        keys,
        subject: subjectOf(tokenSet.idToken),
      });
    }
    return {
      idToken: next.idToken || tokenSet.idToken,
      accessToken: next.accessToken,
      refreshToken: next.refreshToken ?? refreshToken,
      expiresAt: next.expiresAt,
      impersonationBinding: tokenSet.impersonationBinding,
    };
  }

  /**
   * Recebe o POST `application/x-www-form-urlencoded` de OIDC Back-Channel Logout. Lê o
   * `logout_token` do body, valida (assinatura + regras do spec), consulta o SessionIndex
   * (se houver) e invoca `onBackchannelLogout` p/ o host destruir as sessões locais.
   *
   * Retorna 200 em sucesso e 400 `{ error: 'invalid_request' }` em validação inválida.
   * Sempre seta `Cache-Control: no-store` (exigência do spec).
   */
  async handleBackchannelLogout(ctx: HttpContext): Promise<unknown> {
    const { request, response } = ctx;
    response.header('Cache-Control', 'no-store');

    const token = request.input('logout_token') as string | undefined;
    if (!token || typeof token !== 'string') {
      return response.badRequest({ error: 'invalid_request' });
    }

    let idp: ResolvedIdp;
    try {
      idp = await this.#idp();
    } catch (error) {
      // Not the token's fault: tell the OP to retry instead of rejecting it.
      this.#logger.warn(
        { err: error, issuer: this.#config.issuer },
        'authkit-client: back-channel logout received while discovery is failing',
      );
      return response.status(503).send({ error: 'temporarily_unavailable' });
    }

    let validated: { sid?: string; sub?: string };
    try {
      validated = await validateLogoutToken(token, {
        issuer: idp.endpoints.issuer,
        clientId: this.#config.clientId,
        keys: idp.keys,
      });
    } catch {
      return response.badRequest({ error: 'invalid_request' });
    }

    // Atualiza o índice local (se configurado) — revoga as sessões mapeadas.
    const index = this.#config.sessionIndex;
    if (index) {
      if (validated.sid) await index.revokeBySid(validated.sid);
      else if (validated.sub) await index.revokeBySub(validated.sub);
    }

    // Delega ao host a destruição efetiva das sessões locais.
    await this.#config.onBackchannelLogout?.({
      sid: validated.sid,
      sub: validated.sub,
    });

    return {};
  }

  /**
   * Answers the IdP's account console (`GET`/`POST /.well-known/agora-account-extensions`): the
   * manifest of this app's account extensions, or one call to them. 404 unless
   * `accountConsole.remote` is on. Mounted by {@link registerOidcClient}.
   */
  async handleAccountExtensions(ctx: HttpContext): Promise<unknown> {
    const { request, response } = ctx;
    response.header('Cache-Control', 'no-store');
    const settings = this.#config.accountConsole;
    if (!settings?.remote) return response.status(404).send({ error: { code: 'not_found' } });
    let idp: ResolvedIdp;
    try {
      idp = await this.#idp();
    } catch (error) {
      this.#logger.warn(
        { err: error, issuer: this.#config.issuer },
        'authkit-client: account extensions called while discovery is failing',
      );
      return response.status(503).send({ error: { code: 'temporarily_unavailable' } });
    }
    const resolver = ctx.containerResolver;
    const registry = (await resolver.make(ACCOUNT_EXTENSIONS_BINDING as never)) as {
      contract: number;
      extensions?: () => readonly any[];
    };
    const method = request.method();
    const raw = method === 'POST' ? request.raw() : null;
    const answer = await serveAccountExtensions({
      method,
      authorization: request.header('authorization'),
      rawBody: typeof raw === 'string' ? raw : null,
      extensions: typeof registry.extensions === 'function' ? registry.extensions() : [],
      contract: registry.contract,
      verifier: { issuer: idp.endpoints.issuer, clientId: this.#config.clientId, keys: idp.keys },
      config: settings,
      make: (binding) => resolver.make(binding as never),
      log: (message) => this.#logger.warn({}, message),
    });
    for (const [name, value] of Object.entries(answer.headers ?? {})) response.header(name, value);
    return response.status(answer.status).send(answer.body);
  }

  /** Chave de sessão onde o token set ORIGINAL fica guardado durante a impersonação. */
  get #impersonatorKey(): string {
    return `${this.#config.sessionKey}_impersonator`;
  }

  /**
   * Impersona `requestedSubject` via token-exchange (RFC 8693): guarda o token set
   * atual e o substitui pelo do alvo. Encapsula o malabarismo de session keys que o
   * consumidor fazia à mão. A AUTORIZAÇÃO (quem pode impersonar quem) é responsabilidade
   * do chamador (ex.: Bouncer) ANTES de chamar este método.
   */
  async impersonate(ctx: HttpContext, requestedSubject: string): Promise<void> {
    const session = (ctx as CtxWithSession).session;
    if (!session) throw new Error('Sem sessão ativa para impersonar a partir dela');
    const current = session.get(this.#config.sessionKey) as TokenSet | undefined;
    if (!current?.accessToken) {
      throw new Error('Sem sessão ativa para impersonar a partir dela');
    }
    const impersonated = await exchangeToken({
      issuer: this.#config.issuer,
      clientId: this.#config.clientId,
      clientSecret: this.#config.clientSecret,
      subjectToken: current.accessToken,
      requestedSubject,
      tokenEndpoint: (await this.endpoints()).tokenEndpoint,
      resilience: this.#config.resilience,
    });
    // Vínculo: o mesmo nonce nos dois lados. O lado ATIVO mora dentro do token set
    // da sessão, o único slot que todo caminho de fim-de-sessão já limpa.
    const binding = randomUUID();
    session.put(this.#impersonatorKey, {
      tokenSet: current,
      binding,
    } satisfies ParkedImpersonation);
    session.put(this.#config.sessionKey, { ...impersonated, impersonationBinding: binding });
  }

  /**
   * Encerra a impersonação restaurando o token set do ator — SE a sessão que pede
   * ainda for aquela para a qual a credencial foi guardada.
   *
   * A credencial parqueada é um refresh token vivo; sem essa conferência o restore
   * a entrega a quem estiver de posse do cookie jar depois (logout do ator + login
   * de outra identidade). A prova é o `impersonationBinding`: um nonce escrito ao
   * mesmo tempo dentro do token set ATIVO e do registro parqueado. Só `impersonate()`
   * o escreve e só o `maybeRefresh` o propaga — qualquer troca de identidade
   * reescreve o slot da sessão e o vínculo some.
   *
   * As conferências ÓBVIAS não servem, e é por isso que o vínculo existe:
   *  - `sub === sub do ator`: durante uma impersonação legítima a sessão é a do
   *    ALVO, então isso nunca é verdade — trancaria o ator dentro da impersonação;
   *  - "o token parqueado é de um admin?": sempre verdade; o atacante não alega
   *    ser o ator, ele pede a credencial do ator;
   *  - gate por papel: o ator impersonando carrega os papéis do ALVO nesse momento.
   *
   * Recusa é FAIL-CLOSED: a credencial órfã é DESCARTADA (nunca devolvida) e o
   * token set da sessão também cai — uma recusa não é uma tentativa a repetir, e
   * ninguém fica preso impersonando.
   *
   * LIMITE HONESTO: quem controla o cookie jar DURANTE uma impersonação ativa é
   * indistinguível do ator — é literalmente a mesma sessão, e o vínculo viaja nela.
   * Isso é o modelo de sessão, não esta conferência. O que fecha é a janela em que
   * a credencial sobrevive à sessão que a guardou.
   *
   * @returns `true` só quando o ator foi restaurado.
   */
  async stopImpersonating(ctx: HttpContext): Promise<boolean> {
    const session = (ctx as CtxWithSession).session;
    if (!session) return false;

    const raw = session.get(this.#impersonatorKey);
    if (raw === undefined || raw === null) return false;

    const parked = readParked(raw);
    const live = session.get(this.#config.sessionKey) as TokenSet | undefined;

    // `parked === null` cobre o formato pré-0.15 (TokenSet cru, sem vínculo nenhum):
    // é justamente a credencial que não dá pra atribuir. Recusada como qualquer outra.
    if (!parked || !live?.impersonationBinding || live.impersonationBinding !== parked.binding) {
      session.forget(this.#impersonatorKey);
      session.forget(this.#config.sessionKey);
      return false;
    }

    const { impersonationBinding: _binding, ...original } = parked.tokenSet;
    session.put(this.#config.sessionKey, original satisfies TokenSet);
    session.forget(this.#impersonatorKey);
    return true;
  }

  /**
   * Indica se a request corrente está impersonando (p/ exibir banner na UI). Exige o
   * mesmo vínculo do `stopImpersonating` — uma credencial órfã de outra sessão não
   * faz o banner aparecer para quem não está impersonando ninguém.
   */
  isImpersonating(ctx: HttpContext): boolean {
    const session = (ctx as CtxWithSession).session;
    if (!session) return false;
    const parked = readParked(session.get(this.#impersonatorKey));
    if (!parked) return false;
    const live = session.get(this.#config.sessionKey) as TokenSet | undefined;
    return live?.impersonationBinding === parked.binding;
  }

  /**
   * Encerra a sessão do AuthKit: remove o token set E qualquer credencial de
   * impersonação parqueada. Todo caminho da lib que derruba a sessão passa por aqui
   * — logout RP-initiated (`registerOidcClient`) e revogação back-channel.
   *
   * Existe porque um `session.forget(sessionKey)` solto deixava o refresh token do
   * ATOR parqueado no browser depois de uma revogação central — o mecanismo que o
   * operador usa justamente para matar a sessão.
   */
  endSession(ctx: HttpContext): void {
    const session = (ctx as CtxWithSession).session;
    if (!session) return;
    session.forget(this.#config.sessionKey);
    session.forget(this.#impersonatorKey);
    // A sessão acabou localmente: o índice do back-channel não precisa mais dela.
    const sessionId = (session as { sessionId?: unknown }).sessionId;
    const unregister = this.#config.sessionIndex?.unregister;
    if (unregister && typeof sessionId === 'string' && sessionId !== '') {
      Promise.resolve()
        .then(() => unregister.call(this.#config.sessionIndex, sessionId))
        .catch((error) => {
          this.#logger.warn(
            { err: error },
            'authkit-client: sessionIndex.unregister failed on local logout',
          );
        });
    }
  }

  /**
   * Instala o token set de um login recém-concluído, descartando o que sobrou da
   * sessão anterior no mesmo cookie jar.
   *
   * O `stopImpersonating` já recusa uma credencial órfã — o token set novo nasce sem
   * `impersonationBinding`, então o vínculo não fecha. Mas recusar é só não DEVOLVER:
   * sem esta limpeza o refresh token do ator continua serializado no cookie de sessão
   * de outra identidade até a sessão expirar. Não devolver e não guardar são coisas
   * diferentes, e a segunda é a que mantém a invariante — a credencial parqueada nunca
   * sobrevive à sessão que a parqueou.
   */
  startSession(ctx: HttpContext, tokenSet: TokenSet): void {
    const session = (ctx as CtxWithSession).session;
    if (!session) return;
    session.forget(this.#impersonatorKey);
    session.put(this.#config.sessionKey, tokenSet);
  }

  /**
   * Whether `authkit_context_middleware` resolves the session at request start, so
   * the tenant is in `@adonis-agora/context` before any handler runs. `tenancy.eager`
   * when set; otherwise `true` only when context tenancy is enabled and the resolver
   * is `resolvers.jwt()` (local verify, no network).
   */
  eagerTenancy(): boolean {
    const eager = this.#config.tenancy?.eager;
    if (typeof eager === 'boolean') return eager;
    return this.#config.resolverFactory?.kind === 'jwt' && contextTenancyEnabled();
  }

  /**
   * Registers the org labeler (see `orgLabels` in `config/authkit_client.ts`) on
   * `@adonis-agora/context`. `false` when it is off, the client has no secret, or the
   * context is not installed.
   */
  installOrgLabeler(): boolean {
    const cfg = this.#config;
    if (cfg.orgLabels === false || !cfg.clientSecret) return false;
    const options = cfg.orgLabels ?? {};
    return installOrgLabeler(
      authkitOrgLabels({
        issuer: cfg.issuer,
        clientId: cfg.clientId,
        clientSecret: cfg.clientSecret,
        ...(options.endpoint ? { endpoint: options.endpoint } : {}),
        ...(options.ttlMs !== undefined ? { ttlMs: options.ttlMs } : {}),
        ...(this.deps.fetchImpl ? { fetch: this.deps.fetchImpl } : {}),
      }),
    );
  }

  /**
   * Verifies service tokens addressed to this app (`urn:agora:app:<service.name>`), or
   * `null` when `service` is not configured.
   */
  appCallerVerifier(): AppCallerVerifier | null {
    const calls = this.#config.appCalls;
    if (!calls) return null;
    if (this.#appCallerVerifier) return this.#appCallerVerifier;
    const { discovery, endpoints: overrides } = this.#config;
    this.#appCallerVerifier = new AppCallerVerifier({
      issuer: this.#config.issuer,
      name: calls.name,
      ...(calls.environment ? { environment: calls.environment } : {}),
      discovery: {
        ...(overrides ? { overrides } : {}),
        ...(discovery !== false && discovery.cacheTtlMs !== undefined
          ? { cacheTtlMs: discovery.cacheTtlMs }
          : {}),
        ...(this.#config.resilience ? { resilience: this.#config.resilience } : {}),
        ...(this.deps.fetchImpl ? { fetchImpl: this.deps.fetchImpl } : {}),
      },
    });
    return this.#appCallerVerifier;
  }

  #appCallerVerifier: AppCallerVerifier | undefined;

  /**
   * Sets `ctx.agora.caller` when the request carries a valid service token for this app
   * (what the server middleware runs). No-op without `service`.
   */
  async resolveAppCaller(ctx: HttpContext): Promise<void> {
    const verifier = this.appCallerVerifier();
    if (verifier) await resolveAppCaller(ctx, verifier, this.#logger);
  }

  /**
   * Installs the outbound side of calls between apps: `fetch` (and, with
   * `service.nodeHttp`, `node:http`) requests to an app in `apps` carry its service token.
   * `null` when there is nothing to install.
   */
  /**
   * Publishes this app's permission catalog (`service.catalog`) to the authkit server in the
   * background, retrying a few times. Returns the stop function, or `null` when there is no
   * `service` with credentials.
   */
  publishAppCatalog(): (() => void) | null {
    const calls = this.#config.appCalls;
    if (!calls?.clientId || !calls.clientSecret || calls.catalog === false) return null;
    return publishAppCatalogInBackground({
      issuer: this.#config.issuer,
      clientId: calls.clientId,
      clientSecret: calls.clientSecret,
      source: calls.catalog,
      ...(calls.catalogEndpoint ? { endpoint: calls.catalogEndpoint } : {}),
      ...(this.deps.fetchImpl ? { fetch: this.deps.fetchImpl } : {}),
      logger: this.#logger,
    });
  }

  /**
   * Publishes one of this app's public keys to the authkit key directory under `purpose`
   * (e.g. `console:durable`), with the service client's id and secret. Resolves after the first
   * attempt and retries a failure in the background; never rejects. Without
   * `service: { clientId, clientSecret }` it logs a warning and publishes nothing.
   */
  async publishAppKey(input: { purpose: string; jwk: OkpJwk }): Promise<void> {
    const keys = this.#appKeys();
    if (!keys) {
      this.#logger.warn(
        { purpose: input?.purpose },
        'authkit: publishAppKey needs `service: { name, clientId, clientSecret }` in config/authkit_client.ts; nothing published',
      );
      return;
    }
    await keys.publish(input);
  }

  /**
   * Another app's current public key for `purpose` from the authkit key directory, or `null`
   * when it published none (or `service` credentials are not configured). Cached 5 minutes;
   * a miss asks again on the next call.
   */
  async appKey(input: { app: string; purpose: string }): Promise<OkpJwk | null> {
    return (await this.#appKeys()?.get(input)) ?? null;
  }

  #appKeysClient: AppKeysClient | null | undefined;

  #appKeys(): AppKeysClient | null {
    if (this.#appKeysClient !== undefined) return this.#appKeysClient;
    const calls = this.#config.appCalls;
    this.#appKeysClient =
      calls?.clientId && calls.clientSecret
        ? new AppKeysClient({
            issuer: this.#config.issuer,
            clientId: calls.clientId,
            clientSecret: calls.clientSecret,
            ...(this.deps.fetchImpl ? { fetch: this.deps.fetchImpl } : {}),
            logger: this.#logger,
          })
        : null;
    return this.#appKeysClient;
  }

  /** Stops background work of the key directory (publish retries). */
  stopAppKeys(): void {
    this.#appKeysClient?.stop();
  }

  /** The resolved calls-between-apps config, or `undefined` without `service`. */
  appCallsConfig() {
    return this.#config.appCalls;
  }

  /** The service tokens of calls between apps, once {@link installAppCalls} ran. */
  appCallTokens() {
    return this.#installedAppCalls?.tokens;
  }

  /**
   * This app as a tenant of the control plane for `resource` (e.g. `'urn:agora:telescope'`),
   * from `service` in `config/authkit_client.ts`: what an Agora library in
   * `topology: 'tenant'` needs, so its config can leave `tenant` out.
   *
   * - `url`: the control plane's URL, discovered from the issuer (`controlPlaneUrl`).
   * - `token`: a service token for `resource` (client credentials of `service`), cached
   *   until near expiry; `token.reset()` drops it.
   * - `partition`: `service.partition`, else `service.name`.
   *
   * The same object is returned for the same resource (one token cache per resource).
   * Throws when `service` (with `clientId`/`clientSecret`) is not configured.
   */
  tenantOf(resource: string): AuthkitTenant {
    const existing = this.#tenants.get(resource);
    if (existing) return existing;
    const { discovery, endpoints: overrides, issuer } = this.#config;
    const tokenEndpoint =
      overrides?.tokenEndpoint ??
      (discovery === false ? conventionEndpoints(issuer).tokenEndpoint : undefined);
    const tenant = createTenantOf(resource, {
      issuer,
      calls: this.#config.appCalls,
      ...(tokenEndpoint ? { tokenEndpoint } : {}),
      ...(this.deps.fetchImpl ? { fetch: this.deps.fetchImpl } : {}),
      ...(discovery !== false && discovery.cacheTtlMs !== undefined
        ? { cacheTtlMs: discovery.cacheTtlMs }
        : {}),
      ...(this.#config.resilience ? { resilience: this.#config.resilience } : {}),
    });
    this.#tenants.set(resource, tenant);
    return tenant;
  }

  #tenants = new Map<string, AuthkitTenant>();

  #installedAppCalls: InstalledAppCalls | undefined;

  installAppCalls(): InstalledAppCalls | null {
    const calls = this.#config.appCalls;
    if (!calls) return null;
    const { discovery, endpoints: overrides, issuer } = this.#config;
    const tokenEndpoint =
      overrides?.tokenEndpoint ??
      (discovery === false ? conventionEndpoints(issuer).tokenEndpoint : undefined);
    const installed = installAppCalls({
      calls,
      issuer,
      ...(tokenEndpoint ? { tokenEndpoint } : {}),
      warn: (message) => this.#logger.warn({}, message),
    });
    this.#installedAppCalls = installed ?? undefined;
    return installed;
  }

  /**
   * The request's {@link Authenticator}. `options.resolver` replaces the configured
   * resolver for this authenticator only (e.g. a guard for bearer-token API routes).
   */
  async createAuthenticator(
    ctx: HttpContext,
    options: { resolver?: ResolverFactory } = {},
  ): Promise<Authenticator> {
    const resolver = await this.#getResolver(options.resolver);
    const sessionKey = this.#config.sessionKey;
    return new Authenticator(ctx, {
      resolver,
      resolveUser: this.#config.resolveUser,
      tenancy: this.#config.tenancy,
      getAccessToken: () => {
        const tokenSet = (ctx as CtxWithSession).session?.get(sessionKey) as TokenSet | undefined;
        return tokenSet?.accessToken;
      },
    });
  }
}

export default class AuthkitClientProvider {
  constructor(protected app: ApplicationService) {}

  #appCalls: InstalledAppCalls | undefined;
  #stopCatalog: (() => void) | undefined;
  #readyManager: AuthkitClientManager | undefined;

  /**
   * Live config reload without redeploy: delegates to the singleton manager's `reload()`
   * (`nextConfig` applies a config directly; omitted re-resolves `config/authkit_client.ts`).
   */
  async reload(nextConfig?: unknown): Promise<ResolvedClientConfig> {
    const manager = await this.app.container.make(AuthkitClientManager);
    return manager.reload(nextConfig);
  }

  register() {
    // `ctx.agora` (the request context shared by the Agora libs) is always an object.
    installAgoraContext(HttpContext as never);
    // Bound by class, like the first-party packages do, so `@inject()` works with
    // `AuthkitClientManager` as a constructor type.
    const resolveConfig = (input?: unknown): Promise<ResolvedClientConfig> => {
      const raw = input === undefined ? this.app.config.get('authkit_client') : input;
      return resolveClientConfigValue(this.app, raw);
    };
    this.app.container.singleton(AuthkitClientManager, async (resolver) => {
      const config = await resolveConfig();
      const logger = await resolver.make('logger');
      return new AuthkitClientManager(config, { logger, resolveConfig });
    });
    // The string key resolves the class binding on every lookup — the same singleton — rather
    // than being an `alias`: the container follows an alias before it checks bound values, so
    // `bindValue('authkit.client', fake)`, how apps replaced the manager in tests before it was
    // bound by class, would silently get the real one. Not cached here, so a `swap` of the class
    // also reaches the string key, even after its first use.
    this.app.container.bind('authkit.client', (resolver) => resolver.make(AuthkitClientManager));
    // Account console extensions register here from their `boot()`, exactly as next to
    // authkit-server. When authkit-server is in this app too, its registry is the one bound.
    if (!this.app.container.hasBinding(ACCOUNT_EXTENSIONS_BINDING as never)) {
      const registry = new ClientAccountExtensionRegistry({
        production: () => this.app.inProduction === true,
      });
      this.app.container.singleton(
        ACCOUNT_EXTENSIONS_BINDING as never,
        async () => registry as never,
      );
    }
  }

  /**
   * Calls between apps, when `service` is configured: the server middleware that exposes
   * `ctx.agora.caller` (no kernel edit) and the `fetch` interceptor that authenticates
   * calls to the apps in `apps` (in every environment: jobs and commands call apps too).
   */
  async boot() {
    let manager: AuthkitClientManager;
    try {
      manager = await this.app.container.make(AuthkitClientManager);
    } catch (error) {
      // A wrong `service` / `apps` fails the boot: a typo must not become 401s elsewhere.
      if (error instanceof AppCallsConfigError) throw error;
      return; // no usable config yet: nothing to install
    }
    // Outbound first, and whatever happens to the HTTP server: jobs and commands call apps too.
    this.#appCalls = manager.installAppCalls() ?? undefined;
    if (!manager.appCallerVerifier()) return;
    if (!this.app.container.hasBinding('server')) return; // no HTTP server here
    const server = await this.app.container.make('server');
    server.use([() => import('../src/middleware/app_caller_middleware.js')]);
  }

  /**
   * Self-check, once every provider has installed its interceptors: a `fetch` must go
   * through the app-calls interceptor, or calls to other apps would leave unauthenticated.
   * Fails the start loudly instead.
   */
  async #checkAppCalls() {
    const calls = this.#appCalls;
    if (!calls) return;
    if (!(await fetchPassesThroughAppCalls())) {
      throw new AppCallsInstallError(
        `authkit: the global fetch does not go through the calls-between-apps interceptor on Node ${process.version} (undici ${process.versions.undici ?? '?'}); calls to other apps would leave without their token. Something replaced the global dispatcher after authkit-client booted: compose onto it (dispatcher.compose) instead of replacing it.`,
      );
    }
    // node:http requests cannot wait for a token: the app is ready once the tokens of the
    // static-map apps are in (bounded). Discovered apps keep warming in the background.
    const manager = await this.app.container.make(AuthkitClientManager);
    const timeoutMs = manager.appCallsConfig()?.prewarmTimeoutMs ?? 5_000;
    const missing = await calls.prewarm(timeoutMs);
    if (missing.length) {
      const logger = await this.app.container.make('logger');
      logger.warn(
        `authkit: no service token after ${timeoutMs} ms for ${missing.join(', ')}; node:http requests to them fail until one is fetched`,
      );
    }
  }

  async shutdown() {
    this.#stopCatalog?.();
    this.#stopCatalog = undefined;
    // Publish retries of the key directory: timers are unref'd, but a clean stop leaves none.
    this.#readyManager?.stopAppKeys();
    this.#appCalls?.uninstall();
    this.#appCalls = undefined;
  }

  /**
   * Org labels for the consoles' org pickers, when authkit-server is not in this app (it
   * serves them locally through `tenancy.label: authkitTenantLabels()`). Best effort: a
   * config that cannot resolve here fails later, on first use, as before.
   */
  async ready() {
    await this.#checkAppCalls();
    // The web server publishes what this app accepts from the other apps (commands, jobs and
    // tests do not).
    if (this.app.getEnvironment() === 'web') {
      try {
        const manager = await this.app.container.make(AuthkitClientManager);
        this.#readyManager = manager;
        this.#stopCatalog = manager.publishAppCatalog() ?? undefined;
      } catch {
        // no usable config: nothing to publish
      }
    }
    if (this.app.container.hasBinding('authkit.server' as never)) return;
    try {
      const manager = await this.app.container.make(AuthkitClientManager);
      manager.installOrgLabeler();
    } catch {
      // no usable config yet: nothing to install
    }
  }
}

/** `sub` of a stored id_token, or undefined when there is none / it is unreadable. */
function subjectOf(idToken: string | undefined): string | undefined {
  if (!idToken) return undefined;
  try {
    const sub = decodeJwt(idToken).sub;
    return typeof sub === 'string' ? sub : undefined;
  } catch {
    return undefined;
  }
}
