/**
 * OIDC Discovery (RFC 8414 / OpenID Connect Discovery 1.0).
 *
 * The flow helpers in this package historically assumed oidc-provider's routes
 * (`/auth`, `/token`, `/jwks`…) — the authkit-server convention. Third-party IdPs
 * (Keycloak, Auth0, Okta, Entra…) use their own paths, published at
 * `{issuer}/.well-known/openid-configuration`.
 *
 * `discoverEndpoints()` resolves the IdP's real endpoints (cached per issuer).
 *
 * ```ts
 * const endpoints = await discoverEndpoints(issuer, { onError: 'throw' })
 * const url = buildAuthorizeUrl({ issuer, authorizationEndpoint: endpoints.authorizationEndpoint, ... })
 * const tokens = await exchangeCode({ issuer, tokenEndpoint: endpoints.tokenEndpoint, ... })
 * ```
 */

import { type ResiliencePolicy, resilientFetch } from './http/resilient_fetch.js';

export interface OidcEndpoints {
  /**
   * The issuer tokens are checked against (`iss`). From a discovery document it
   * is the document's exact value, so an IdP whose issuer carries a trailing
   * slash (Auth0: `https://tenant.auth0.com/`) validates no matter how the issuer
   * was written in the config; otherwise it is the configured issuer.
   */
  issuer: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  jwksUri: string;
  endSessionEndpoint?: string;
  userinfoEndpoint?: string;
  introspectionEndpoint?: string;
  /**
   * authkit-server identity pages (discovery `authkit_*_uri`), where the redirect routes of
   * `registerOidcClient` send old links: the account console base and its home, the admin
   * console, and the forgot/reset password pages. Unset when the issuer does not publish them.
   */
  accountUri?: string;
  accountHomeUri?: string;
  adminUri?: string;
  forgotPasswordUri?: string;
  resetPasswordUri?: string;
  /**
   * Where each Agora control plane lives (discovery `agora_control_planes`): resource
   * indicator (e.g. `urn:agora:telescope`) → URL. Unset when the issuer publishes none.
   */
  controlPlanes?: Record<string, string>;
}

/**
 * The oidc-provider (authkit-server) convention — used when discovery is off, and
 * as the per-field fallback of `onError: 'fallback'`.
 */
export function conventionEndpoints(issuer: string): OidcEndpoints {
  const base = issuer.replace(/\/$/, '');
  return {
    issuer,
    authorizationEndpoint: `${base}/auth`,
    tokenEndpoint: `${base}/token`,
    jwksUri: `${base}/jwks`,
    endSessionEndpoint: `${base}/session/end`,
    userinfoEndpoint: `${base}/me`,
    introspectionEndpoint: `${base}/token/introspection`,
  };
}

/**
 * Layers endpoint sources, later ones winning field by field. `undefined` never
 * overwrites, so a layer only contributes what it actually has.
 */
export function mergeEndpoints<T extends Partial<OidcEndpoints>>(
  base: T,
  ...layers: Array<Partial<OidcEndpoints> | undefined>
): T {
  const merged: Record<string, unknown> = { ...base };
  for (const layer of layers) {
    for (const [key, value] of Object.entries(layer ?? {})) {
      if (value !== undefined) merged[key] = value;
    }
  }
  return merged as T;
}

/** Thrown by `discoverEndpoints(..., { onError: 'throw' })` when discovery fails. */
export class OidcDiscoveryError extends Error {
  constructor(
    message: string,
    readonly issuer: string,
    readonly url: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'OidcDiscoveryError';
  }
}

interface CacheEntry {
  doc: DiscoveryDocument;
  fetchedAt: number;
}

/** The subset of the discovery document this package uses, already type-checked. */
interface DiscoveryDocument {
  issuer: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  jwksUri?: string;
  endSessionEndpoint?: string;
  userinfoEndpoint?: string;
  introspectionEndpoint?: string;
  accountUri?: string;
  accountHomeUri?: string;
  adminUri?: string;
  forgotPasswordUri?: string;
  resetPasswordUri?: string;
  controlPlanes?: Record<string, string>;
}

const DEFAULT_TTL_MS = 15 * 60_000;
/** Each discovery request is aborted after this long. */
const FETCH_TIMEOUT_MS = 10_000;
const cache = new Map<string, CacheEntry>();
/** One fetch per issuer at a time; concurrent callers share it. */
const inflight = new Map<string, Promise<DiscoveryDocument>>();

export interface DiscoverOptions {
  /** Manual overrides — win over the discovery document, field by field. */
  overrides?: Partial<OidcEndpoints>;
  /** Per-issuer cache TTL; past it the document is served stale while one background refetch runs. Default: 15 min. */
  cacheTtlMs?: number;
  fetchImpl?: typeof fetch;
  /**
   * OPTIONAL resilience policy for the discovery call. Without it, it is a plain
   * `fetch` (no behaviour change).
   */
  resilience?: ResiliencePolicy;
  /**
   * What to do when the document cannot be used (network error, non-2xx, invalid
   * JSON, `issuer` mismatch, missing required endpoint):
   *
   * - `'fallback'` (default, back-compat): fall back to the authkit-server
   *   convention. Fields missing from a valid document also fall back.
   * - `'throw'`: throw {@link OidcDiscoveryError}. Optional fields missing from
   *   the document stay `undefined` instead of being guessed.
   *
   * Either way a failure is never cached — the next call retries — and a
   * previously discovered document keeps being served while refetches fail.
   */
  onError?: 'fallback' | 'throw';
}

/**
 * Resolves the IdP endpoints via `/.well-known/openid-configuration`.
 *
 * - Successful documents are cached per issuer (TTL 15 min) — safe to call per request.
 *   Once the TTL runs out the cached document keeps being served while one
 *   background refetch replaces it; concurrent first calls share one fetch.
 * - The document's `issuer` must match the configured one (OIDC Discovery §4.3;
 *   a trailing-slash difference is tolerated and the document's exact value is
 *   returned in `issuer`).
 * - `overrides` always win, field by field.
 */
export async function discoverEndpoints(
  issuer: string,
  options: DiscoverOptions = {},
): Promise<OidcEndpoints> {
  const base = issuer.replace(/\/$/, '');
  const ttl = options.cacheTtlMs ?? DEFAULT_TTL_MS;
  const onError = options.onError ?? 'fallback';

  const cached = cache.get(base);
  let doc: DiscoveryDocument | undefined;
  if (cached) {
    doc = cached.doc;
    // Stale-while-revalidate (and stale-while-error): an IdP blip must not break a
    // client that already knows the endpoints. A failed refetch writes nothing, so
    // the next call retries.
    if (Date.now() - cached.fetchedAt >= ttl) refresh(base, options).catch(() => {});
  } else {
    try {
      doc = await refresh(base, options);
    } catch (error) {
      if (onError === 'throw') throw error;
    }
  }

  // Lowest to highest priority: the convention (fallback mode only — `throw`
  // mode guesses nothing), what the document publishes, the overrides.
  if (onError === 'fallback') {
    return mergeEndpoints(conventionEndpoints(issuer), doc, options.overrides);
  }
  const endpoints = mergeEndpoints({ issuer }, doc, options.overrides);
  assertRequired(base, endpoints);
  return endpoints;
}

/**
 * Fetches the issuer's discovery document now, bypassing the cache, and caches it on
 * success (concurrent callers share one fetch). Throws {@link OidcDiscoveryError} on failure,
 * leaving the cached document as it was.
 */
export async function refreshDiscovery(
  issuer: string,
  options: Pick<DiscoverOptions, 'fetchImpl' | 'resilience'> = {},
): Promise<void> {
  await refresh(issuer.replace(/\/$/, ''), options);
}

function refresh(base: string, options: DiscoverOptions): Promise<DiscoveryDocument> {
  let pending = inflight.get(base);
  if (!pending) {
    pending = fetchDiscovery(base, withTimeout(options.fetchImpl ?? fetch), options.resilience)
      .then((doc) => {
        cache.set(base, { doc, fetchedAt: Date.now() });
        return doc;
      })
      .finally(() => inflight.delete(base));
    inflight.set(base, pending);
  }
  return pending;
}

/** A fresh timeout per attempt, so a retrying resilience policy is not cut short. */
function withTimeout(fetchImpl: typeof fetch): typeof fetch {
  return ((input, init) =>
    fetchImpl(input, {
      ...init,
      signal: init?.signal
        ? AbortSignal.any([init.signal, AbortSignal.timeout(FETCH_TIMEOUT_MS)])
        : AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })) as typeof fetch;
}

async function fetchDiscovery(
  base: string,
  fetchImpl: typeof fetch,
  resilience?: ResiliencePolicy,
): Promise<DiscoveryDocument> {
  const url = `${base}/.well-known/openid-configuration`;
  const fail = (message: string, cause?: unknown): never => {
    throw new OidcDiscoveryError(`OIDC discovery failed for ${base}: ${message}`, base, url, {
      cause,
    });
  };

  let raw: Record<string, unknown>;
  try {
    const res = await resilientFetch(
      url,
      { headers: { accept: 'application/json' } },
      resilience,
      fetchImpl,
    );
    if (!res.ok) fail(`${url} returned ${res.status}`);
    raw = (await res.json()) as Record<string, unknown>;
  } catch (error) {
    if (error instanceof OidcDiscoveryError) throw error;
    return fail(`could not fetch ${url} (${(error as Error)?.message ?? error})`, error);
  }

  const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
  const docIssuer = str(raw?.issuer);
  // OIDC Discovery §4.3: the document must be about the issuer we asked for —
  // otherwise tokens from another issuer would validate against its keys.
  if (!docIssuer || docIssuer.replace(/\/$/, '') !== base) {
    return fail(
      `document issuer ${JSON.stringify(docIssuer)} does not match the configured issuer`,
    );
  }
  return {
    issuer: docIssuer,
    authorizationEndpoint: str(raw.authorization_endpoint),
    tokenEndpoint: str(raw.token_endpoint),
    jwksUri: str(raw.jwks_uri),
    endSessionEndpoint: str(raw.end_session_endpoint),
    userinfoEndpoint: str(raw.userinfo_endpoint),
    introspectionEndpoint: str(raw.introspection_endpoint),
    accountUri: str(raw.authkit_account_uri),
    accountHomeUri: str(raw.authkit_account_home_uri),
    adminUri: str(raw.authkit_admin_uri),
    forgotPasswordUri: str(raw.authkit_forgot_password_uri),
    resetPasswordUri: str(raw.authkit_reset_password_uri),
    controlPlanes: controlPlanesOf(raw.agora_control_planes),
  };
}

/** `agora_control_planes` keeping only string keys with absolute http(s) URLs. */
function controlPlanesOf(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const out: Record<string, string> = {};
  for (const [resource, url] of Object.entries(value as Record<string, unknown>)) {
    if (typeof url !== 'string' || url !== url.trim()) continue;
    const parsed = URL.parse(url);
    if (parsed && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
      out[resource] = url;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Throws when neither the document nor the overrides provide an endpoint the
 * login flow cannot work without. Only `onError: 'throw'` needs it — the
 * fallback mode fills the gap with the convention, as it always did.
 */
function assertRequired(
  base: string,
  endpoints: Partial<OidcEndpoints>,
): asserts endpoints is OidcEndpoints {
  const missing = (['authorizationEndpoint', 'tokenEndpoint', 'jwksUri'] as const).filter(
    (key) => !endpoints[key],
  );
  if (missing.length) {
    throw new OidcDiscoveryError(
      `OIDC discovery failed for ${base}: document is missing ${missing.join(', ')}`,
      base,
      `${base}/.well-known/openid-configuration`,
    );
  }
}

/**
 * Drops the cached discovery document (and any in-flight fetch) for one issuer. Called by
 * `AuthkitClientManager.reload()` so a config reload re-reads endpoints instead of serving the
 * previous document until its TTL expires.
 */
export function clearDiscoveryCacheForIssuer(issuer: string): void {
  const base = issuer.replace(/\/$/, '');
  cache.delete(base);
  inflight.delete(base);
}

/** Clears the discovery cache (tests). */
export function __clearDiscoveryCacheForTests(): void {
  cache.clear();
  inflight.clear();
}
