import type {
  AccessTokenFormat,
  AccessTokensConfig,
  JwksConfig,
  KeystoreStoreConfig,
  ObservabilityConfig,
  TtlConfig,
} from '@adonis-agora/authkit-core';
import { configProvider } from '@adonisjs/core';
import type { HttpContext } from '@adonisjs/core/http';
import type { ApplicationService } from '@adonisjs/core/types';
import type { AccountConsoleConfig } from './account/runtime.js';
import type { AccountStore, AuthAccount } from './accounts/account_store.js';
import {
  type AdapterFactory,
  adapters,
  adapterTargetOf,
  type OidcAdapterClass,
} from './adapters/factory.js';
import {
  type PersonalAgentsConfigInput,
  type ResolvedPersonalAgentsConfig,
  resolvePersonalAgentsConfig,
} from './agents/config.js';
import { assertDelegationSigningKey } from './agents/signer.js';
import type { AuditSink } from './audit/audit_sink.js';
import type { ConsoleAuthorize } from './console_authorize.js';
import { type AuthkitCryptoConfig, bindCrypto, keystoreCodec } from './crypto/authkit_crypto.js';
import type { OkpJwk } from './crypto-kit/index.js';
import {
  composeAuditSink,
  type EventsConfigInput,
  resolveEvents,
  resolveWebhookSigningKeys,
} from './events/dispatcher.js';
import { resolveAppKey } from './host/app_key.js';
import {
  type BotProtectionConfigInput,
  type ResolvedBotProtectionConfig,
  resolveBotProtection,
} from './host/bot_protection.js';
import { type BrandingConfig, type BrandingConfigInput, resolveBranding } from './host/branding.js';
import {
  deriveLockedRouteOptions,
  deriveLockedSettingKeys,
  type PolicyRouteOption,
} from './host/config_locks.js';
import type { CustomLoginMethods } from './host/custom_login.js';
import type { CustomMfaMethods } from './host/custom_mfa.js';
import type { ResolveGeo } from './host/geo.js';
import {
  type AuthMessages,
  type I18nConfig,
  registerExtensionMessages,
  resolveMessages,
} from './host/i18n.js';
import {
  type OtpLoginConfigInput,
  type ResolvedOtpLoginConfig,
  resolveOtpLoginConfig,
} from './host/otp_login.js';
import type { AuthHostOptions } from './host/register_auth_host.js';
import { edgeRenderer } from './host/renderers/edge_renderer.js';
import type { AuthkitScreenRenderer } from './host/screen_props.js';
import { warnUnsatisfiableSudoConfig } from './host/sudo/satisfiability.js';
import type { SudoMethod } from './host/sudo/types.js';
import {
  type ResolvedTrustedDevicesConfig,
  resolveTrustedDevices,
  type TrustedDevicesConfigInput,
} from './host/trusted_device.js';
import type { WhatsappCodeSenderBinding } from './host/whatsapp_code_sender.js';
import { generateJwks } from './keys/jwks_manager.js';
import { toProviderJwks } from './keys/keystore.js';
import { KeystoreManager, resolveKeystoreVault } from './keys/keystore_manager.js';
import {
  assertNoLegacyMcpKey,
  type McpClientsConfigInput,
  type ResolvedMcpClientsConfig,
  resolveMcpClients,
} from './mcp/mcp_clients.js';
import { mcpClientRegistration } from './mcp/mcp_oauth.js';
import type { PatStore } from './pat/pat_store.js';
import {
  OPEN_REGISTRATION_REDIRECT_POLICY,
  type RedirectUriPolicy,
  type ResolvedRedirectUriPolicy,
  resolveRedirectUriPolicy,
  type ValidateRegistrationHook,
} from './provider/registration_policy.js';
import {
  assertSchemaSupported,
  authkitTablesClient,
  bindTablesLocation,
  validateSchemaName,
} from './schema/tables_location.js';
import {
  type ResolvedServiceTenantsConfig,
  resolveServiceTenants,
  type ServiceTenantsConfigInput,
} from './service_tenants/config.js';
import { describeStackUse, hostOf, lucidUse, redisUse, type StackUse, usesOf } from './stack.js';

export type { AuthAccount };
export { adapters };

export type AuthHostRenderer = (
  ctx: HttpContext,
  view: string,
  props: Record<string, unknown>,
) => unknown;

/**
 * Quando o login social pede o 2º fator da conta:
 *  - `'enrolled'` (default): pede se a conta tem um fator cadastrado (TOTP,
 *    passkey ou método custom de `mfa`). Quem ativou o fator espera que ele
 *    valha em qualquer porta de entrada, inclusive "Continuar com Google".
 *  - `'required'`: exige sempre; conta sem fator vê a tela de "configure o MFA"
 *    (não há o que desafiar). Cuidado: tranca quem ainda não cadastrou fator.
 *  - `'never'`: confia só no provider (o comportamento antigo).
 */
export type SocialSecondFactorPolicy = 'enrolled' | 'required' | 'never';

export interface AuthSocialConfig {
  providers: string[];
  /**
   * 2º fator no login social. Aceita uma política fixa ou uma função por conta
   * (ex.: `'required'` só para papéis administrativos). Default: `'enrolled'`.
   *
   * Omitido, a política vem da setting `social_second_factor` do console admin
   * (política + papéis que sempre exigem o fator). Declarado, TRAVA essa setting.
   *
   * `roles` vem da MESMA fonte do claim de papéis: `resolveTokenRoles` quando o
   * host o configura (ex.: `@adonis-agora/authz`), senão `account.globalRoles`.
   * Só é resolvido quando a política é uma função.
   */
  secondFactor?:
    | SocialSecondFactorPolicy
    | ((account: {
        id: string;
        email: string;
        roles: string[];
      }) => SocialSecondFactorPolicy | Promise<SocialSecondFactorPolicy>);
}

/**
 * O app (client OIDC) a que um e-mail transacional pertence — ver o campo `client`
 * dos hooks `mail.on*`.
 */
export interface MailHookClient {
  /** `client_id` da interaction/login em curso. */
  clientId: string;
  /** `branding.clients[clientId].appName`, senão o `client_name` do client; ausente se nenhum. */
  appName?: string;
}

/**
 * Hooks de e-mail plugáveis (best-effort). Quando ausentes, o host-kit cai no
 * fallback de log em dev (sem enviar e-mail). O envio real fica a cargo do host
 * (ex.: @adonisjs/mail), mantendo a lib agnóstica de transporte.
 */
export interface MailHooks {
  /** Disparado após gerar o token de redefinição de senha. */
  onPasswordReset?: (data: { email: string; resetUrl: string; token: string }) => Promise<void>;
  /** Disparado após gerar o token de verificação de e-mail. */
  onEmailVerification?: (data: {
    email: string;
    verifyUrl: string;
    token: string;
    /**
     * O app (client OIDC) a que o fluxo pertence: `clientId` da interaction/login em curso e
     * `appName` (`branding.clients[clientId].appName`, senão o `client_name` registrado).
     * Ausente quando não há client (ex.: páginas da conta fora de um login).
     */
    client?: MailHookClient;
  }) => Promise<void>;
  /** Disparado após gerar o magic link de login (passwordless). */
  onMagicLink?: (data: {
    email: string;
    magicUrl: string;
    token: string;
    /**
     * Código OTP, de login ou de cadastro (`kind: 'signup'`), presente APENAS quando
     * `login.otp.enabled` está ligado. O host pode montar o próprio e-mail com link E código. Ausente no
     * fluxo só-magic-link (back-compat).
     */
    code?: string;
    /**
     * Canal escolhido no seletor "choose-first": `'code'` = o host deveria
     * renderizar SÓ o código, `'link'` = SÓ o link. Ausente = ambos (histórico).
     * Puramente de superfície — os dois tokens continuam emitidos co-locados;
     * hosts existentes simplesmente ignoram este campo (back-compat).
     */
    channel?: 'code' | 'link';
    /**
     * `'signup'`: link de confirmação do cadastro passwordless (a conta é criada
     * ao abri-lo, ou ao confirmar o `code`). Ausente = login por magic link. O host pode trocar o texto do
     * e-mail ("confirme seu cadastro"); ignorar o campo continua funcionando.
     */
    kind?: 'signup';
    /**
     * O app (client OIDC) a que o fluxo pertence: `clientId` da interaction/login em curso e
     * `appName` (`branding.clients[clientId].appName`, senão o `client_name` registrado).
     * Ausente quando não há client (ex.: páginas da conta fora de um login).
     */
    client?: MailHookClient;
  }) => Promise<void>;
  /**
   * Envia o link de CONFIRMAÇÃO DE IDENTIDADE (sudo). Distinto de
   * `onMagicLink`: aquele autentica, este só concede sudo a quem já está
   * logado.
   *
   * OPCIONAL, como todo hook de e-mail daqui: sem ele o próprio host-kit envia
   * pelo mailer default (`@adonisjs/mail`), com branding e i18n. Antes a
   * ausência deste hook tornava `sudoMethods.magicLink()` INDISPONÍVEL, e num
   * host passwordless isso fechava o deadlock de sudo — o único método sem
   * credencial prévia dependia de alguém ter escrito um hook.
   */
  onSudoLink?: (data: { email: string; sudoUrl: string }) => Promise<void>;
  /**
   * Disparado num login bem-sucedido a partir de um IP NOVO para a conta (nenhum
   * `login.success` anterior desse IP no audit sink), quando `notifications.newLoginEmail`
   * está ligado. Best-effort, fire-and-forget: uma falha aqui NUNCA quebra o login.
   * Quando ausente mas o mail estiver configurado, o host-kit envia o e-mail default de
   * "novo login". O `login.new_ip_notified` é auditado nos dois casos.
   */
  onNewLogin?: (data: {
    account: { id: string; email: string };
    ip: string;
    userAgent?: string | null;
    timestamp: string;
    /**
     * O app (client OIDC) a que o fluxo pertence: `clientId` da interaction/login em curso e
     * `appName` (`branding.clients[clientId].appName`, senão o `client_name` registrado).
     * Ausente quando não há client (ex.: páginas da conta fora de um login).
     */
    client?: MailHookClient;
  }) => Promise<void>;
  /**
   * Disparado num login bem-sucedido a partir de um dispositivo NOVO (sem cookie
   * de dispositivo confiável válido para a conta). Best-effort, fire-and-forget:
   * uma falha aqui NUNCA quebra o login. Quando ausente mas o mail estiver
   * configurado, o host-kit envia o e-mail default de "novo dispositivo".
   */
  onNewDeviceLogin?: (data: {
    account: { id: string; email: string | null };
    ip?: string | null;
    userAgent?: string | null;
    timestamp: string;
    /**
     * O app (client OIDC) a que o fluxo pertence: `clientId` da interaction/login em curso e
     * `appName` (`branding.clients[clientId].appName`, senão o `client_name` registrado).
     * Ausente quando não há client (ex.: páginas da conta fora de um login).
     */
    client?: MailHookClient;
  }) => Promise<void>;
  /**
   * Disparado ao criar um convite de organização.
   *
   * OPTIONAL, like every other mail hook here: without it the host-kit itself
   * sends the invitation email through the default mailer (`@adonisjs/mail`),
   * branded and translated. Best-effort — a delivery failure never breaks the
   * invitation.
   */
  onOrgInvitation?: (data: {
    email: string;
    invitationId: string;
    orgName: string;
    orgSlug: string;
    role: string;
    acceptUrl: string;
    token: string;
  }) => Promise<void>;
  /**
   * Disparado quando o usuário solicita troca de e-mail: envia o link de
   * confirmação para o NOVO endereço. Quando ausente, o host-kit envia o
   * e-mail default. Best-effort, fire-and-forget.
   */
  onEmailChangeConfirm?: (data: {
    /** Novo e-mail que receberá o link de confirmação. */
    email: string;
    confirmUrl: string;
    token: string;
    /** E-mail ATUAL da conta (para contexto no template). */
    oldEmail: string;
  }) => Promise<void>;
  /**
   * Disparado quando o usuário solicita troca de e-mail: envia aviso de
   * segurança para o endereço ATUAL. Quando ausente, o host-kit envia o
   * e-mail default. Best-effort, fire-and-forget.
   */
  onEmailChangeNotice?: (data: {
    /** E-mail ATUAL que receberá o aviso. */
    email: string;
    /** Novo e-mail solicitado (para informação). */
    newEmail: string;
  }) => Promise<void>;
  /**
   * Disparado quando o fator OTP (TOTP/recovery) fica travado por excesso de
   * tentativas falhas. Envia o link de desbloqueio para o e-mail da conta.
   * Best-effort, fire-and-forget.
   */
  onOtpUnlock?: (data: {
    email: string;
    unlockUrl: string;
    token: string;
    /**
     * O app (client OIDC) a que o fluxo pertence: `clientId` da interaction/login em curso e
     * `appName` (`branding.clients[clientId].appName`, senão o `client_name` registrado).
     * Ausente quando não há client (ex.: páginas da conta fora de um login).
     */
    client?: MailHookClient;
  }) => Promise<void>;
  /**
   * Disparado pelo `authkit:expire-scan` quando uma conta está prestes a ser
   * desativada por inatividade. Substitui o e-mail default de aviso quando
   * fornecido. Best-effort, fire-and-forget; deduplicado pela janela de
   * `warnDays` da setting `account_expiration`, então cada conta recebe no
   * máximo um aviso por janela.
   */
  onAccountExpirationWarning?: (data: {
    /** E-mail da conta que será desativada. */
    email: string;
    /** Dias restantes até a desativação. */
    expiresInDays: number;
  }) => Promise<void>;
  /**
   * Disparado após um evento de segurança (senha alterada, MFA habilitado/desabilitado,
   * passkey adicionada/removida, e-mail alterado). Substitui o e-mail default quando
   * fornecido. Best-effort, fire-and-forget. Quando ausente, o host-kit envia o e-mail
   * default correspondente a cada kind.
   */
  onSecurityNotice?: (data: {
    account: { id: string; email: string };
    kind:
      | 'password_changed'
      | 'mfa_enabled'
      | 'mfa_disabled'
      | 'passkey_added'
      | 'passkey_removed'
      | 'email_changed';
    ip?: string | null;
    userAgent?: string | null;
    timestamp: string;
    /** Metadados extras (ex.: oldEmail/newEmail para email_changed). */
    metadata?: Record<string, string>;
  }) => Promise<void>;
  /**
   * Remetente (`from`) dos e-mails que a PRÓPRIA lib envia (alertas de novo acesso/
   * dispositivo, reset de senha, verificação, magic link default, avisos de segurança).
   * Tem PRIORIDADE sobre o `from` global do `config/mail.ts` do host — permite que o auth
   * use um remetente próprio (ex.: `Segurança <no-reply-auth@dominio>`) sem trocar o
   * remetente dos e-mails gerais do app. Quando ausente, cai no `config.mail.from` do host
   * e, por fim, no default do @adonisjs/mail. Não afeta os hooks customizados (onMagicLink
   * etc.): nesses o host monta o próprio `from`.
   */
  from?: string | { address: string; name?: string };
  /**
   * Escape hatch: origem (`scheme://host[:port]`) usada para montar os links
   * EMAILADOS (reset de senha, magic link, desbloqueio OTP, convites de
   * organização, verificação/troca de e-mail, avisos de segurança), no lugar
   * do `issuer` resolvido.
   *
   * Por default (campo ausente) os links usam `new URL(issuer).origin` — NUNCA
   * `request.host()` / `X-Forwarded-Host`, que são client-supplied e abrem
   * "password-reset poisoning" (ver `host/origin.ts`). Use este campo apenas
   * quando o mesmo issuer é servido legitimamente sob MÚLTIPLOS hostnames
   * públicos e os links devem seguir um hostname fixo diferente do issuer —
   * o comportamento normal (issuer único) não precisa disto.
   */
  origin?: string;
}

/** Bucket de rate-limit: pontos (requests) permitidos por janela de duração. */
export interface RateLimitBucket {
  /** Número de requests permitidos na janela. */
  points: number;
  /** Duração da janela (ex.: '1 min', '15 mins', 60). */
  duration: string;
}

/**
 * Rate-limiting para as rotas sensíveis do host-kit.
 * Backed pelo `@adonisjs/limiter` (o host precisa tê-lo configurado: config/limiter.ts).
 * Ligado por default; se o limiter não estiver configurado, o throttle vira no-op
 * (fail-safe, sem quebra). Passe `enabled: false` para montar as rotas SEM throttle.
 *
 * Política (buckets login/introspection) é gerenciada em runtime via setting `rate_limit`
 * no admin console ou Admin API — sem necessidade de redeploy.
 */
export interface RateLimitConfigInput {
  /** Liga o rate-limit. Default: true. Infra — permanece no config estático. */
  enabled?: boolean;
  /** Nome do store configurado em config/limiter.ts a usar. Infra — permanece no config estático. */
  store?: string;
}

export interface ResolvedRateLimitConfig {
  enabled: boolean;
  login: RateLimitBucket;
  introspection: RateLimitBucket;
  /**
   * Bucket por IP do grupo admin-api (R6). Anti-brute-force REAL da Bearer key:
   * limita as tentativas vindas do MESMO IP independentemente de qual key foi
   * usada (M8). Default: 30/min — generoso para uso legítimo machine-to-machine,
   * apertado o suficiente para conter um ataque de força bruta por IP.
   */
  adminIp: RateLimitBucket;
  /**
   * Bucket das rotas dos métodos de sudo (`/account/confirm/*`). SEPARADO do
   * `login` de propósito, mesmo tendo os MESMOS limites: os dois orçamentos
   * respondem a perguntas diferentes.
   *
   * `login` conta tentativas de um usuário ANÔNIMO adivinhando credenciais.
   * `sudo` conta reprovas de identidade de um usuário JÁ AUTENTICADO, que
   * chegou na tela de confirmação para uma operação sensível. Compartilhar o
   * bucket cruza os dois: quem erra a senha algumas vezes no `/account/confirm`
   * gasta o orçamento de login do próprio IP (e passa a não conseguir logar em
   * outra aba), e um ataque de credencial no login tranca a confirmação de quem
   * está legitimamente logado atrás do mesmo NAT.
   *
   * Os limites são os mesmos do login (10/min) porque não há razão para
   * afrouxar — o ponto é separar a CONTAGEM, não o teto.
   */
  sudo: RateLimitBucket;
  /**
   * Bucket da verificação de código OTP de login (`/auth/interaction/:uid/otp-verify`),
   * keyed por IP. MAIS APERTADO que o login (5/min vs 10/min): um código de 6
   * dígitos é adivinhável, então o teto por IP é a primeira barreira anti-brute
   * force ANTES do lockout por interaction (contador persistido no slot do código).
   */
  otpLogin: RateLimitBucket;
  /**
   * Bucket das actions das páginas de extension do console de conta
   * (`POST /account/<página>/actions/*`), keyed pela CONTA. Default 30/min.
   */
  accountActions?: RateLimitBucket;
  /**
   * Bucket por IP dos endpoints OAuth de máquina das extensions de agente (ex.: o
   * `POST {prefix}/oauth/token` do Poppy), que não têm sessão. Default 120/min —
   * folgado para um agente legítimo, mas limita quem varre identificadores (cada
   * e-mail novo é um bucket novo no limite por agente).
   */
  agentToken?: RateLimitBucket;
  /**
   * Bucket por IP dos POSTs de máquina do provider OIDC (token, registro dinâmico,
   * device authorization, PAR, revogação, introspecção, CIBA) — só esses, dentro do
   * wildcard `${mountPath}/*`. Default 120/min, como o `agentToken`, mas contado à parte.
   */
  oidcToken?: RateLimitBucket;
  store?: string;
}

const RATE_LIMIT_DEFAULTS: {
  login: RateLimitBucket;
  introspection: RateLimitBucket;
  adminIp: RateLimitBucket;
  sudo: RateLimitBucket;
  otpLogin: RateLimitBucket;
  accountActions: RateLimitBucket;
  agentToken: RateLimitBucket;
  oidcToken: RateLimitBucket;
} = {
  login: { points: 10, duration: '1 min' },
  introspection: { points: 60, duration: '1 min' },
  adminIp: { points: 30, duration: '1 min' },
  // Mesmos limites do login, bucket separado — ver `ResolvedRateLimitConfig.sudo`.
  sudo: { points: 10, duration: '1 min' },
  // Mais apertado que o login — verificação de código adivinhável.
  otpLogin: { points: 5, duration: '1 min' },
  // Actions das extensions do console de conta, por conta.
  accountActions: { points: 30, duration: '1 min' },
  // Endpoints OAuth de máquina das extensions de agente, por IP.
  agentToken: { points: 120, duration: '1 min' },
  // POSTs de máquina do provider OIDC, por IP.
  oidcToken: { points: 120, duration: '1 min' },
};

export function resolveRateLimit(input?: RateLimitConfigInput): ResolvedRateLimitConfig {
  const enabled = input?.enabled ?? true;
  return {
    enabled,
    login: RATE_LIMIT_DEFAULTS.login,
    introspection: RATE_LIMIT_DEFAULTS.introspection,
    adminIp: RATE_LIMIT_DEFAULTS.adminIp,
    sudo: RATE_LIMIT_DEFAULTS.sudo,
    otpLogin: RATE_LIMIT_DEFAULTS.otpLogin,
    accountActions: RATE_LIMIT_DEFAULTS.accountActions,
    agentToken: RATE_LIMIT_DEFAULTS.agentToken,
    oidcToken: RATE_LIMIT_DEFAULTS.oidcToken,
    store: input?.store,
  };
}

/**
 * Bloqueio progressivo de conta (anti-brute-force keyed por EMAIL, complementar ao
 * rate-limit por IP). Backed pelo mesmo `@adonisjs/limiter` do host (peer/opt-in) —
 * SEM migração nem DB. Ligado por default; vira no-op se o limiter não existir.
 *
 * Política (enabled/maxAttempts/windowSec/etc.) é gerenciada em runtime via setting
 * `lockout` no admin console ou Admin API — sem necessidade de redeploy.
 */
export interface LockoutConfigInput {
  /** Store do `config/limiter.ts` a usar. Infra — permanece no config estático. */
  store?: string;
}

export interface ResolvedLockoutConfig {
  enabled: boolean;
  maxAttempts: number;
  windowSec: number;
  baseLockoutSec: number;
  maxLockoutSec: number;
  store?: string;
}

export function resolveLockout(input?: LockoutConfigInput): ResolvedLockoutConfig {
  return {
    enabled: true,
    maxAttempts: 5,
    windowSec: 900,
    baseLockoutSec: 60,
    maxLockoutSec: 3600,
    store: input?.store,
  };
}

export interface ResolvedNotificationsConfig {
  newLoginEmail: boolean;
  newDeviceEmail: boolean;
}

export function resolveNotifications(): ResolvedNotificationsConfig {
  return {
    newLoginEmail: true,
    newDeviceEmail: true,
  };
}

/**
 * Registro dinâmico de clients (OIDC Dynamic Client Registration — RFC 7591).
 *
 * Quando habilitado, o oidc-provider expõe o endpoint de registro (`/reg`) e os
 * clients criados ali são PERSISTIDOS pelo MESMO adapter usado para os demais
 * artefatos OIDC, junto dos clients criados pelo console admin, pela Admin API e
 * pelo `node ace authkit:client create`.
 */
export interface DynamicRegistrationConfigInput {
  /** Liga o endpoint de registro dinâmico. Default: false (comportamento atual). */
  enabled: boolean;
  /**
   * Exige um Initial Access Token (IAT) como bearer para registrar (RFC 7591 §3).
   * Quando ausente/false, o registro é ABERTO (qualquer um pode registrar um client) —
   * isso raramente é desejável em produção; prefira sempre definir um IAT.
   */
  initialAccessToken?: string;
  /**
   * Habilita o Registration Management (RFC 7592): ler/atualizar/deletar o client
   * registrado via o `registration_access_token` devolvido no registro. Default: false.
   */
  management?: boolean;
  /**
   * Política de redirect URIs aplicada a TODO registro (`POST /reg`) e update
   * (`PUT /reg/:id`) ANTES do oidc-provider. Com a política ativa, o client
   * também fica restrito ao fluxo de código (`authorization_code` +
   * `refresh_token`, `response_type=code`; PKCE já é obrigatório no IdP), e
   * um client só-loopback/app instalado é registrado como `application_type: native`.
   *
   * Default:
   *   - registro ABERTO (sem `initialAccessToken`): `{ loopback: true }` — só
   *     `http://localhost|127.0.0.1|[::1]` em qualquer porta. Callbacks web de
   *     fornecedores (ex.: `https://claude.ai/api/mcp/auth_callback`) e esquemas
   *     de app (`cursor`, `vscode`) precisam ser listados em `exact`/`appSchemes`.
   *   - registro com `initialAccessToken`: sem política (quem tem o IAT é confiável).
   *
   * `false` desliga a política explicitamente (comportamento puro do oidc-provider).
   */
  redirectUriPolicy?: RedirectUriPolicy | false;
  /**
   * Gancho do host rodado depois da política de redirect: valida/ajusta o
   * metadata do registro. Lance {@link RegistrationPolicyError} para recusar com
   * `400`; retorne um objeto para substituir o metadata.
   */
  validateRegistration?: ValidateRegistrationHook;
}

export interface ResolvedDynamicRegistrationConfig {
  enabled: boolean;
  initialAccessToken?: string;
  management: boolean;
  /** `null` = sem política de redirect (oidc-provider puro). */
  redirectUriPolicy: ResolvedRedirectUriPolicy | null;
  validateRegistration?: ValidateRegistrationHook;
}

/**
 * Resolve a config de registro dinâmico e VALIDA invariantes em tempo de resolução.
 * O Registration Management (RFC 7592) só faz sentido com o registro habilitado
 * (RFC 7591) — `management: true` com `enabled: false` é um erro de configuração.
 */
export function resolveDynamicRegistration(
  input?: DynamicRegistrationConfigInput,
): ResolvedDynamicRegistrationConfig {
  const enabled = input?.enabled ?? false;
  const management = input?.management ?? false;
  if (management && !enabled) {
    throw new Error(
      'authkit: dynamicRegistration.management (RFC 7592) requer ' +
        'dynamicRegistration.enabled: true (RFC 7591). Habilite o registro dinâmico ' +
        'ou desligue o management.',
    );
  }
  const declared = input?.redirectUriPolicy;
  const redirectUriPolicy =
    declared === false
      ? null
      : declared
        ? resolveRedirectUriPolicy(declared)
        : input?.initialAccessToken
          ? null
          : { ...OPEN_REGISTRATION_REDIRECT_POLICY };
  return {
    enabled,
    initialAccessToken: input?.initialAccessToken,
    management,
    redirectUriPolicy,
    validateRegistration: input?.validateRegistration,
  };
}

/**
 * O registro dinâmico dos clientes MCP quando o app não declarou o seu: aberto, só para os
 * redirects dos clientes MCP, pedindo `offline_access` para quem quer refresh token. Montado no
 * provider sempre que `mcpClients` permite; a cada request ele só aceita com o login de clientes
 * MCP ligado (ver `mcp/mcp_clients.ts`).
 */
function mcpDynamicRegistration(
  mcpClients: ResolvedMcpClientsConfig,
): DynamicRegistrationConfigInput | undefined {
  if (mcpClients.dynamicRegistration !== 'mcp') return undefined;
  return {
    enabled: true,
    redirectUriPolicy: mcpClients.redirectUriPolicy,
    validateRegistration: (metadata) => mcpClientRegistration(metadata),
  };
}

/**
 * Device Authorization Grant (RFC 8628). Quando habilitado, o oidc-provider expõe
 * o `device_authorization_endpoint` (`/device/auth`) e a tela de verificação de
 * user-code (`/device`). O grant `urn:ietf:params:oauth:grant-type:device_code`
 * deve ser concedido ao client (lista `grants`) para o fluxo funcionar.
 */
export interface DeviceFlowConfigInput {
  /** Liga o Device Authorization Grant. Default: false. */
  enabled: boolean;
}

export interface ResolvedDeviceFlowConfig {
  enabled: boolean;
}

export function resolveDeviceFlow(input?: DeviceFlowConfigInput): ResolvedDeviceFlowConfig {
  return { enabled: input?.enabled ?? false };
}

/**
 * Uploads — usa o `@adonisjs/drive` JÁ configurado no app (mesmo princípio do
 * mailer/limiter: a infra do host por padrão, sobreponível aqui). Hoje cobre o
 * upload de avatar no console de conta. Se o drive estiver ausente, a feature
 * degrada para o input de URL.
 */
export interface UploadsConfigInput {
  avatars?: {
    /**
     * Backend de storage do avatar. Default: `'auto'` (media se
     * `@adonis-agora/media` estiver presente/configurado, senão o drive builtin).
     * `'builtin'` força o `@adonisjs/drive`; `'media'` força o media (degrada para
     * o input de URL se indisponível).
     */
    storage?: 'auto' | 'builtin' | 'media';
    /** Disk do `@adonisjs/drive` a usar (backend builtin). Default: o disk DEFAULT do app. */
    disk?: string;
    /** Diretório/prefixo das chaves (backend builtin). Default: 'authkit/avatars'. */
    directory?: string;
    /** Collection single-file do media (backend media). Default: 'avatar'. */
    collection?: string;
    /** ownerType do media (backend media). Default: 'AuthAccount'. */
    ownerType?: string;
    /** Tamanho máximo em MB. Default: 5. */
    maxSizeMb?: number;
  };
}

export interface ResolvedUploadsConfig {
  avatars: {
    /** Backend ativo (default 'auto'). */
    storage: 'auto' | 'builtin' | 'media';
    /** Disk explícito; `undefined` = disk DEFAULT do app (backend builtin). */
    disk?: string;
    directory: string;
    /** Collection single-file do media (backend media). */
    collection: string;
    /** ownerType do media (backend media). */
    ownerType: string;
    maxSizeMb: number;
  };
}

export function resolveUploads(input?: UploadsConfigInput): ResolvedUploadsConfig {
  return {
    avatars: {
      storage: input?.avatars?.storage ?? 'auto',
      disk: input?.avatars?.disk,
      directory: input?.avatars?.directory ?? 'authkit/avatars',
      collection: input?.avatars?.collection ?? 'avatar',
      ownerType: input?.avatars?.ownerType ?? 'AuthAccount',
      maxSizeMb: input?.avatars?.maxSizeMb ?? 5,
    },
  };
}

/**
 * DPoP — Demonstrating Proof of Possession (RFC 9449). Quando habilitado, o
 * oidc-provider aceita DPoP proofs e emite tokens sender-constrained
 * (`token_type: DPoP`, com `cnf.jkt`). A discovery passa a anunciar
 * `dpop_signing_alg_values_supported`. Os resolvers do authkit-client aceitam o
 * token via introspecção (a cnf viaja no resultado) — a geração de provas DPoP no
 * client está fora de escopo (documentado como trabalho futuro).
 */
export interface DpopConfigInput {
  /** Liga o DPoP. Default: false. */
  enabled: boolean;
}

export interface ResolvedDpopConfig {
  enabled: boolean;
}

export function resolveDpop(input?: DpopConfigInput): ResolvedDpopConfig {
  return { enabled: input?.enabled ?? false };
}

/**
 * PAR — Pushed Authorization Requests (RFC 9126). Quando habilitado, o
 * oidc-provider expõe o `pushed_authorization_request_endpoint` (`/request`): o
 * client POSTa os parâmetros de authorize e recebe um `request_uri` opaco para
 * usar no `/auth`. Com `requirePushedAuthorizationRequests`, o `/auth` SÓ aceita
 * requests via `request_uri` (parâmetros inline são rejeitados).
 */
export interface ParConfigInput {
  /** Liga o PAR. Default: false. */
  enabled: boolean;
  /** Exige que TODO authorize venha via request_uri do PAR. Default: false. */
  requirePushedAuthorizationRequests?: boolean;
}

export interface ResolvedParConfig {
  enabled: boolean;
  requirePushedAuthorizationRequests: boolean;
}

export function resolvePar(input?: ParConfigInput): ResolvedParConfig {
  return {
    enabled: input?.enabled ?? false,
    requirePushedAuthorizationRequests: input?.requirePushedAuthorizationRequests ?? false,
  };
}

/**
 * Step-up authentication via `acr_values` (MVP pragmático de MFA por requisição).
 * Quando o client solicita `acr_values` contendo `mfaAcr`, o login EXIGE o 2º
 * fator: contas com MFA enrolado passam pelo desafio (o `acr` do id_token vira
 * `mfaAcr` e `amr` recebe `['mfa', método]`); contas SEM MFA enrolado têm o login
 * bloqueado naquela requisição com a instrução de configurar MFA no console.
 */
export interface StepUpConfigInput {
  /** Lista de acr_values anunciados como suportados (discovery). */
  acrValues?: string[];
  /** O acr que dispara a exigência de MFA. Default: 'urn:authkit:mfa'. */
  mfaAcr?: string;
}

export interface ResolvedStepUpConfig {
  acrValues: string[];
  mfaAcr: string;
}

export function resolveStepUp(input?: StepUpConfigInput): ResolvedStepUpConfig {
  const mfaAcr = input?.mfaAcr ?? 'urn:authkit:mfa';
  // Garante que o mfaAcr esteja sempre na lista anunciada como suportada.
  const acrValues = Array.from(new Set([...(input?.acrValues ?? []), mfaAcr]));
  return { acrValues, mfaAcr };
}

/**
 * Login passwordless. Duas vias independentes e opcionais:
 *   - `magicLink`: na tela de senha, oferece "me envie um link de login". Um token
 *     de uso único e curta duração é enviado por e-mail; abrir o link finaliza o
 *     login (amr `['email']`). Sempre responde "link enviado" (não vaza contas).
 *   - `passkeyFirst`: na tela de senha, se a conta tem passkeys, oferece "entrar
 *     com passkey" ANTES da senha. Verificar a passkey já conta como o 2º fator
 *     (amr `['webauthn']`) — não pede senha nem MFA.
 *
 * Ambas exigem que o accountStore implemente a capacidade correspondente
 * (MagicLinkCapability / WebauthnCapability), senão a opção fica oculta.
 */
export interface PasswordlessConfigInput {
  /** Liga o login por magic link (e-mail). Default: false. */
  magicLink?: boolean;
  /** Liga o "entrar com passkey" antes da senha. Default: false. */
  passkeyFirst?: boolean;
  /**
   * Liga o cadastro público passwordless: o signup pede só e-mail + nome (sem
   * senha) e envia um link de confirmação (`onMagicLink` com `kind: 'signup'`).
   * A conta só é criada quando o dono do e-mail abre o link: nasce com o e-mail
   * verificado e uma senha aleatória inutilizável, e o login segue pelo magic
   * link. E-mail que já tem conta recebe um magic link de login. Com `login.otp`
   * ligado, os dois casos também levam um código para concluir no mesmo navegador.
   * Default: false.
   * Exige que o accountStore implemente {@link MagicLinkCapability} e o serviço de
   * encryption do app (APP_KEY), que assina o link; sem a capacidade o cadastro
   * passwordless fica indisponível e o fluxo de senha segue valendo.
   */
  signup?: boolean;
}

export interface ResolvedPasswordlessConfig {
  magicLink: boolean;
  passkeyFirst: boolean;
  signup: boolean;
}

export function resolvePasswordless(input?: PasswordlessConfigInput): ResolvedPasswordlessConfig {
  return {
    magicLink: input?.magicLink ?? false,
    passkeyFirst: input?.passkeyFirst ?? false,
    signup: input?.signup ?? false,
  };
}

/**
 * Fixa métodos de login PELO ARQUIVO DE CONFIG, com PRIORIDADE sobre o runtime
 * setting `auth_methods` (o inverso do default — normalmente o runtime manda).
 *
 * Cada campo declarado aqui é AUTORITATIVO: o console admin não sobrescreve em
 * runtime (a UI mostra o toggle travado, "definido no config"). Campos omitidos
 * continuam controlados pelo runtime → default por capability.
 *
 * Guards preservados no resolver:
 *   - Fixar um método em `true` só o liga se a CAPACIDADE existir (ex.: `magicLink: true`
 *     sem store capaz continua oculto). Fixar em `false` é sempre respeitado.
 *   - Fail-safe all-off: se pins + runtime zerarem TODOS os métodos, volta ao default
 *     (nunca trancar todo mundo pra fora).
 *
 * @example
 * // Login sem senha (magic-link + passkey), travado pelo config — sem comando por ambiente:
 * authMethods: { password: false }
 */
export interface AuthMethodsConfigInput {
  /** Fixa o login por senha. */
  password?: boolean;
  /** Fixa o login por magic link (respeitando a capacidade do store). */
  magicLink?: boolean;
  /** Fixa o "entrar com passkey" (respeitando a capacidade do store). */
  passkey?: boolean;
  /** Fixa o link "esqueci a senha" (só aparece com senha ligada, de qualquer forma). */
  forgotPassword?: boolean;
}

/** authMethods resolvido: só os campos que o config FIXOU (os demais ficam a cargo do runtime). */
export type ResolvedAuthMethodsConfig = AuthMethodsConfigInput;

/** Normaliza o input: mantém só os campos booleanos declarados (os pins). */
export function resolveAuthMethodsConfig(
  input?: AuthMethodsConfigInput,
): ResolvedAuthMethodsConfig {
  if (!input) return {};
  const out: ResolvedAuthMethodsConfig = {};
  if (typeof input.password === 'boolean') out.password = input.password;
  if (typeof input.magicLink === 'boolean') out.magicLink = input.magicLink;
  if (typeof input.passkey === 'boolean') out.passkey = input.passkey;
  if (typeof input.forgotPassword === 'boolean') out.forgotPassword = input.forgotPassword;
  return out;
}

/**
 * Política de login por senha/identidade. Hoje cobre `requireVerifiedEmail`:
 * quando ligado, TODO fluxo de login que materializa uma sessão (login por senha,
 * magic link e passkey-first) rejeita contas cujo e-mail ainda NÃO foi verificado,
 * com a instrução de verificar o e-mail.
 *
 * Capability-probed: a checagem depende do accountStore expor
 * {@link EmailVerificationStatusCapability} (`isEmailVerified`). Se o store não
 * tem noção de "e-mail verificado", a feature degrada para NO-OP (não bloqueia
 * ninguém) e o `authkit:doctor` avisa.
 */
export interface LoginConfigInput {
  /** Exige e-mail verificado para autenticar (senha/magic link/passkey-first). Default: false. */
  requireVerifiedEmail?: boolean;
  /**
   * Login por OTP (código digitável) — extensão do magic link. Quando ligado, o
   * MESMO e-mail passa a carregar link E código, os dois completando a mesma
   * interaction. Default: **desligado** (opt-in; sem a config o comportamento é
   * idêntico ao de antes, e-mail idêntico). Ver `host/otp_login.ts`.
   */
  otp?: OtpLoginConfigInput;
  /**
   * Selo "último usado" na tela de login: o método com que este dispositivo
   * entrou da última vez (senha, link, código, passkey, social) fica num cookie
   * sem identidade e a tela o destaca. Por dispositivo, nunca por conta — não
   * vaza como uma conta entra. Default: **ligado**. Ver `host/last_login_method.ts`.
   */
  lastUsedMethod?: boolean;
}

export interface ResolvedLoginConfig {
  requireVerifiedEmail: boolean;
  otp: ResolvedOtpLoginConfig;
  lastUsedMethod: boolean;
}

export function resolveLogin(input?: LoginConfigInput): ResolvedLoginConfig {
  return {
    requireVerifiedEmail: input?.requireVerifiedEmail ?? false,
    otp: resolveOtpLoginConfig(input?.otp),
    lastUsedMethod: input?.lastUsedMethod ?? true,
  };
}

/**
 * Configuração de cadastro público (signup). Controla se novos usuários podem
 * se auto-registrar. Quando `enabled: false`, a tela de signup mostra uma
 * mensagem de "registro desabilitado" e o POST rejeita. Fluxos administrativos
 * (admin create + org invite) NÃO são afetados — são fluxos privilegiados.
 *
 * O runtime setting `registration` (em `auth_settings`) sobrescreve este valor
 * em tempo de execução sem necessidade de redeploy.
 */
export interface RegistrationConfigInput {
  /** Permite o cadastro público (signup). Default: true. */
  enabled?: boolean;
}

export interface ResolvedRegistrationConfig {
  enabled: boolean;
}

export function resolveRegistration(input?: RegistrationConfigInput): ResolvedRegistrationConfig {
  return {
    enabled: input?.enabled ?? true,
  };
}

/**
 * Access Tokens (RFC 9068) resolvido. `format` é o formato default; `audience` é a
 * `aud` do JWT no modo simples (default issuer). `resources` é o mapa de Resource
 * Servers (RFC 8707) com defaults já aplicados por entrada. Sempre presente — o
 * default (`opaque`, sem resources) preserva 100% o comportamento atual.
 */
export interface ResolvedAccessTokensConfig {
  format: AccessTokenFormat;
  /** `aud` do JWT no modo simples e resource indicator default. */
  audience: string;
  /** Indica se ALGUM AT deve ser JWT (modo simples jwt OU alguma resource jwt). */
  anyJwt: boolean;
  resources: Record<
    string,
    {
      audience: string;
      scopes?: string[];
      format: AccessTokenFormat;
      expiresIn?: number;
    }
  >;
}

/**
 * Resolve a config de access tokens. No modo simples (`format: 'jwt'` sem
 * `resources`), o `audience` default vira o próprio issuer e materializamos uma
 * resource implícita com essa URI para que o oidc-provider emita o JWT (um JWT AT
 * SEMPRE exige um resource indicator com `aud`). Cada entrada de `resources`
 * herda o `format` raiz quando não especifica o seu.
 */
export function resolveAccessTokens(
  issuer: string,
  input?: AccessTokensConfig,
): ResolvedAccessTokensConfig {
  const format: AccessTokenFormat = input?.format ?? 'opaque';
  const audience = input?.audience ?? issuer;
  const resources: ResolvedAccessTokensConfig['resources'] = {};

  for (const [indicator, rc] of Object.entries(input?.resources ?? {})) {
    resources[indicator] = {
      audience: rc.audience ?? indicator,
      scopes: rc.scopes,
      format: rc.format ?? format,
      expiresIn: rc.expiresIn,
    };
  }

  const anyResourceJwt = Object.values(resources).some((r) => r.format === 'jwt');
  const anyJwt = format === 'jwt' || anyResourceJwt;

  return { format, audience, anyJwt, resources };
}

/**
 * Console admin opt-in do IdP (B6). Quando habilitado, monta o grupo `/admin/*`
 * (dashboard, usuários/papéis, clients, audit) atrás de um guard que exige sessão
 * de conta E que a conta tenha pelo menos um dos `roles` nas suas roles globais.
 * Default: DESLIGADO — hosts existentes não mudam de comportamento.
 */
export interface AdminConfigInput {
  /** Liga o console admin. Default: false. */
  enabled: boolean;
  /** Roles globais que dão acesso ao /admin. Default: ['ADMIN']. */
  roles?: string[];
  /**
   * Interruptor de impersonation. Governa as DUAS superfícies:
   *
   *   1. o grant RFC 8693 `urn:ietf:params:oauth:grant-type:token-exchange`
   *      registrado no provider OIDC (`src/provider/oidc_service.ts`) — é por
   *      ele que um admin troca o próprio access token pelo de outra conta;
   *   2. o painel de impersonation do console admin
   *      (`GET {prefix}/api/impersonation/:userId`).
   *
   * `false` desliga as duas: o grant deixa de existir no provider (o token
   * endpoint passa a responder `unsupported_grant_type`) e o painel responde
   * 404. É um kill switch de verdade, não só um esconde-UI.
   *
   * Default: **`true`** — back-compat. O grant sempre foi registrado
   * incondicionalmente e há hosts que o consomem a partir do PRÓPRIO /admin,
   * sem montar o console desta lib; um default `false` os quebraria em runtime,
   * em silêncio. Virar o default para `false` (secure-by-default) é decisão de
   * major.
   *
   * Declarar esta chave também TRAVA a setting de runtime `admin_impersonation`
   * (ver `src/host/config_locks.ts`): o arquivo passa a mandar e a UI/Admin API
   * não altera mais o valor.
   */
  impersonation?: boolean;
  /**
   * Permite impersonar uma conta que também tem um dos `roles` de admin. Com
   * `false`, o token-exchange recusa alvo admin (`invalid_grant`): um admin não
   * assume a identidade de outro. Default: **`true`** (back-compat; virar o
   * default é decisão de major, mesma regra de `impersonation`).
   */
  impersonateAdmins?: boolean;
  /**
   * Access check for the console, run after `roles` (both must pass), on the shell
   * and on every `{prefix}/api/*` route. An inline function, an authorizer class
   * (`@inject()` works), a lazy import (`() => import('#policies/...')`) or
   * `authorizeByToken({ token })`. Omitted: open outside production, 403 in production.
   */
  authorize?: ConsoleAuthorize;
}

export interface ResolvedAdminConfig {
  enabled: boolean;
  roles: string[];
  impersonation: boolean;
  impersonateAdmins: boolean;
  /** `admin.authorize` as configured, or `null` when omitted. */
  authorize: ConsoleAuthorize | null;
}

export function resolveAdmin(input?: AdminConfigInput): ResolvedAdminConfig {
  return {
    enabled: input?.enabled ?? false,
    roles: input?.roles && input.roles.length > 0 ? input.roles : ['ADMIN'],
    // Default `true`: preserva o comportamento histórico (grant sempre
    // registrado). Ver o docblock de `AdminConfigInput.impersonation`.
    impersonation: input?.impersonation !== false,
    impersonateAdmins: input?.impersonateAdmins !== false,
    authorize: input?.authorize ?? null,
  };
}

/**
 * Admin REST API (R6) — superfície de gestão machine-to-machine, consumida por um
 * futuro SDK. Default: DESLIGADA. A autenticação é por API key (Bearer), checada
 * em tempo constante contra `apiKeys`. Independente do console admin (B6): pode
 * ligar uma sem a outra.
 */
export interface AdminApiConfigInput {
  /**
   * Liga a Admin REST API (`/api/authkit/v1`). Default: auto — ligada quando há
   * ao menos uma apiKey resolvida (incl. via `'env'`). Passe `false` p/ forçar off.
   */
  enabled?: boolean;
  /**
   * API keys aceitas em `Authorization: Bearer <key>`, OU `'env'` para ler de
   * `AUTHKIT_ADMIN_API_KEY` (uma ou várias, separadas por vírgula). Elimina o
   * spread condicional `...(env.get('AUTHKIT_ADMIN_API_KEY') ? {...} : {})`.
   */
  apiKeys?: string[] | 'env';
}

export interface ResolvedAdminApiConfig {
  enabled: boolean;
  apiKeys: string[];
}

/** Lê API keys de `AUTHKIT_ADMIN_API_KEY` (uma ou várias, separadas por vírgula). */
function adminApiKeysFromEnv(): string[] {
  return (process.env.AUTHKIT_ADMIN_API_KEY ?? '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);
}

export function resolveAdminApi(input?: AdminApiConfigInput): ResolvedAdminApiConfig {
  const apiKeys = input?.apiKeys === 'env' ? adminApiKeysFromEnv() : (input?.apiKeys ?? []);
  return {
    // Default inteligente: liga quando há key resolvida (a menos que enabled:false explícito).
    enabled: input?.enabled ?? apiKeys.length > 0,
    apiKeys,
  };
}

/**
 * Organizations (multi-tenancy). Feature opcional — ativa-se automaticamente
 * quando as três tabelas (`auth_organizations`, `auth_organization_members`,
 * `auth_organization_invitations`) estão presentes no DB (capability-probing).
 *
 * Roles disponíveis definem quais values são aceitos em `addMember`/`inviteByEmail`.
 * A role `'owner'` é reservada: uma org SEMPRE precisa de pelo menos um owner.
 * `allowSelfCreate`: se um usuário autenticado pode criar sua própria org (default false).
 * `invitationTtlHours`: TTL dos convites em horas (default 168 = 7 dias).
 * Os três são o default estático da política; a setting `organizations_policy`
 * os sobrescreve em runtime — exceto quando `organizations` está declarado no
 * config, o que trava a setting e faz destes campos a política efetiva.
 * `claimStrategy: 'active'`: emite claims da org ATIVA da sessão (única estratégia implementada).
 */
export interface OrganizationsConfigInput {
  /** Liga explicitamente. Default: auto (liga quando as tabelas existem). */
  enabled?: boolean;
  /**
   * Estratégia de emissão de claims. Só 'active' é suportado:
   * emite org_id/org_slug/org_role da org ativa da sessão via cookie assinado.
   * Default: 'active'.
   */
  claimStrategy?: 'active';
  /**
   * Catálogo de roles de org aceitas em convites/membros. `owner` é sempre
   * garantido. Default: `['owner', 'admin', 'member']`.
   *
   * Declarar `organizations` TRAVA a setting `organizations_policy` (ver
   * `config-locks`): com a chave travada, os campos de política daqui SÃO a
   * política efetiva. Sem eles, a política trava no default da lib — era o
   * que acontecia antes destes campos existirem (e.g. `allowSelfCreate` preso
   * em `false`, sem jeito de ligar).
   */
  roles?: string[];
  /** Usuário autenticado pode criar a própria org em `/account/orgs`. Default: false. */
  allowSelfCreate?: boolean;
  /** TTL dos convites em horas. Default: 168 (7 dias). */
  invitationTtlHours?: number;
}

export interface ResolvedOrganizationsConfig {
  /** `undefined` = auto (decide em runtime pelo capability-probing do store). */
  enabled: boolean | undefined;
  roles: string[];
  allowSelfCreate: boolean;
  invitationTtlHours: number;
  claimStrategy: 'active';
}

export function resolveOrganizations(
  input?: OrganizationsConfigInput,
): ResolvedOrganizationsConfig {
  return {
    enabled: input?.enabled,
    roles: input?.roles && input.roles.length > 0 ? input.roles : ['owner', 'admin', 'member'],
    allowSelfCreate: input?.allowSelfCreate ?? false,
    invitationTtlHours:
      typeof input?.invitationTtlHours === 'number' && input.invitationTtlHours >= 1
        ? Math.floor(input.invitationTtlHours)
        : 168,
    claimStrategy: input?.claimStrategy ?? 'active',
  };
}

/**
 * Parâmetros do Relying Party (RP) das cerimônias WebAuthn / passkeys. Quando
 * omitidos, são derivados do `issuer`: `rpId` = hostname (sem porta), `origin` =
 * origem (scheme://host[:port]) do issuer, `rpName` = nome do app/branding.
 */
export interface WebauthnConfigInput {
  /** Nome do RP mostrado pelo authenticator. Default: branding/app name. */
  rpName?: string;
  /** RP ID — hostname (sem porta) do issuer. Default: hostname do issuer. */
  rpId?: string;
  /** Origin(s) esperada(s) na verificação. Default: origem do issuer. */
  origin?: string | string[];
}

export interface ResolvedWebauthnConfig {
  rpName: string;
  rpId: string;
  origin: string | string[];
}

/**
 * Resolve os parâmetros do RP de WebAuthn a partir do `issuer` quando omitidos.
 * `rpName` cai no `fallbackName` (branding/mfaIssuer) quando ausente.
 */
export function resolveWebauthn(
  issuer: string,
  fallbackName: string,
  input?: WebauthnConfigInput,
): ResolvedWebauthnConfig {
  let host = 'localhost';
  let origin = 'http://localhost';
  try {
    const url = new URL(issuer);
    host = url.hostname;
    origin = url.origin;
  } catch {
    // issuer inválido → mantém defaults de localhost (dev).
  }
  return {
    rpName: input?.rpName ?? fallbackName,
    rpId: input?.rpId ?? host,
    origin: input?.origin ?? origin,
  };
}

/**
 * Recuperação da sessão de interaction OIDC perdida (expirada, cookie velho, F5
 * tardio, restart do servidor). Perder essa sessão é um caso NORMAL: em vez de
 * vazar o `SessionNotFound` cru do `oidc-provider`, o authkit RECUPERA.
 */
export interface InteractionRecoveryConfigInput {
  /**
   * - `'screen'` (default): renderiza a tela themeável `session-expired` (view
   *   Edge built-in `session-expired`, ou a página React do host quando listada
   *   no allowlist do `inertiaRenderer`). Props: `{ loginUrl, brand }`.
   * - `'redirect'`: responde 302 para `redirectTo` (recomeço limpo do login).
   */
  mode?: 'screen' | 'redirect';
  /**
   * Destino do link "voltar ao login" (screen) / do 302 (redirect). Default:
   * `getAccountLoginUrl()` (respeita `accountLoginUrl`). NÃO aponte para uma URL
   * de interaction — evita loop de redirect.
   */
  redirectTo?: string;
}

export interface ResolvedInteractionRecoveryConfig {
  mode: 'screen' | 'redirect';
  redirectTo?: string;
}

/** Por onde a conta nasceu — ver {@link OnAccountCreated}. */
export type AccountCreatedSource = 'signup' | 'social' | 'admin' | 'import';

/** O que `onAccountCreated` recebe. */
export interface AccountCreatedEvent {
  /** A conta recém-criada. */
  account: { id: string; email: string | null };
  /**
   * `'signup'`: cadastro na tela (senha, ou passwordless por link ou código).
   * `'social'`: primeiro login social sem conta para o e-mail.
   * `'admin'`: console admin, Admin API ou ferramentas de dev (`AdminUsersService.create`).
   * `'import'`: `authkit:users:import`.
   */
  source: AccountCreatedSource;
  /** Provider do login social (ex.: `'google'`). Só com `source: 'social'`. */
  provider?: string;
  /**
   * O app (client OIDC) da interaction em que a conta nasceu: `clientId` e `appName`
   * (`branding.clients[clientId].appName`, senão o `client_name` registrado). Ausente fora
   * de uma interaction (admin, import).
   */
  client?: { clientId: string; appName?: string };
  /** Quem criou, com `source: 'admin'`: o id do admin (`null` para chamadas sem ator). */
  actorId?: string | null;
}

/**
 * Chamado UMA vez por conta criada, depois que a conta foi gravada e o cadastro não
 * será mais desfeito, em todo caminho que cria conta. Aguardado antes de o fluxo seguir
 * (o login que vem em seguida já enxerga o que o hook gravou, ex.: um papel). Um hook
 * que lança NÃO desfaz a conta nem quebra o fluxo: o erro é logado e o fluxo continua.
 */
export type OnAccountCreated = (event: AccountCreatedEvent) => void | Promise<void>;

export interface AuthServerConfigInput {
  /** Host-defined primary authentication classes or instances, keyed by stable method ID. */
  customLoginMethods?: CustomLoginMethods;
  /** Optional enrolled factor registry and total distinct factor count (primary included). */
  mfa?: { methods?: CustomMfaMethods; requiredFactors?: number };
  /** OTP delivery only. The host remains responsible for issuing and verifying codes. */
  whatsapp?: { sender: WhatsappCodeSenderBinding };
  issuer: string;
  adapter: AdapterFactory;
  /**
   * Override do adapter pros modelos de vida curta (sessão e órbita dela —
   * ver `SESSION_SCOPED_MODELS` em `adapters/factory.ts`). O `adapter` de cima
   * continua sendo o default de TUDO (back-compat: sem `session`, nada muda);
   * com `session.adapter`, os modelos session-scoped passam a usar ele e o
   * resto (`Client` em particular) fica no `adapter`.
   *
   * O split recomendado: sessão no Redis (efêmero, TTL nativo, mesmo destino
   * da sessão do app) e o resto no banco (durável — sem o `Client` nem a tela
   * de login abre). No `session.adapter`, OMITA `connection`
   * (`adapters.redis()` puro): cai na connection DEFAULT do app, a mesma da
   * sessão do app — sem string duplicada pra divergir.
   *
   * ```ts
   * defineConfig({
   *   adapter: adapters.database({ connection: 'auth' }),
   *   session: { adapter: adapters.redis() },
   *   // ...
   * })
   * ```
   */
  session?: {
    adapter?: AdapterFactory;
  };
  /**
   * Config de JWKS, ou `'auto'` (recomendado p/ deploys efêmeros): se a env
   * `AUTHKIT_JWKS` (JSON `{"keys":[...]}`) estiver presente, usa-a inline
   * (`source: 'jwks'`) — sobrevive a restarts/deploys; senão cai no managed
   * persistido em arquivo (`tmp/authkit_jwks.json`) p/ dev. Elimina o ternário
   * env-aware que todo app escrevia.
   */
  jwks: JwksConfig | 'auto';
  ttl?: TtlConfig;
  /** Nome da CLAIM (não do scope) onde os papéis globais são emitidos. Default: 'roles'. */
  globalRolesClaim?: string;
  /**
   * Resolves the global-roles claim at token-mint time. Return the roles to embed
   * in the `<globalRolesClaim>` claim for a first-party client. Lets the host source
   * roles from an external authority (e.g. @adonis-agora/authz) or a custom store
   * instead of the account's stored `globalRoles`. Default when omitted:
   * `account.globalRoles ?? []` (unchanged behavior).
   */
  resolveTokenRoles?: (
    account: AuthAccount,
    context: {
      clientId?: string;
      activeOrg?: { orgId: string; orgSlug: string; orgRole: string } | null;
    },
  ) => string[] | Promise<string[]>;
  /**
   * Chamado uma vez para cada conta criada (cadastro, login social, admin, import). Use para
   * dar à conta nova um papel de domínio, provisionar dados etc. Erros são logados e não
   * desfazem a conta. Ver {@link AccountCreatedEvent}.
   */
  onAccountCreated?: OnAccountCreated;
  cookieKeys?: string[];
  observability?: ObservabilityConfig;
  /** Contrato primário de identidade. Deriva findAccount/verifyCredentials do provider. */
  accountStore: AccountStore;
  /** Opcional — necessário só para fluxos de Personal Access Token. */
  patStore?: PatStore;
  /** Caminho base onde o host-kit monta as rotas OIDC. Default: '/oidc'. */
  mountPath?: string;
  /**
   * Montagem AUTOMÁTICA das rotas do host-kit, sem `registerAuthHost` no
   * `start/routes.ts`.
   *
   * - ausente (default) → NÃO auto-monta. O app chama `registerAuthHost(router)`
   *   no `start/routes.ts`, como sempre (back-compat).
   * - `true` → o provider monta as rotas no boot chamando `registerAuthHost` —
   *   literalmente a mesma função, não uma segunda implementação.
   * - objeto → auto-monta usando estes valores como DEFAULTS estruturais.
   * - `false` → não auto-monta, explicitamente (o kill switch documentado).
   *
   * ⚠️ Auto-montar E chamar `registerAuthHost` no `start/routes.ts` é duplo
   * registro: a chamada manual LANÇA com a instrução de qual dos dois remover
   * (duas rotas com o mesmo nome derrubam o boot do AdonisJS).
   *
   * ⚠️ A auto-montagem roda no `boot()` do provider, ANTES do `start/routes.ts`
   * — as rotas do authkit ficam registradas primeiro, e os wildcards
   * (`${mountPath}/*`, `${adminPrefix}/*`) casam antes de rotas do app com
   * padrão sobreposto. Quem precisa da ordem inversa continua chamando
   * `registerAuthHost` na posição que quiser.
   *
   * As chaves de POLÍTICA aqui dentro (`social`, `rateLimit`, `sudoMethods`,
   * `admin`, `adminApi`) são redundantes: elas já vêm dos campos de topo do
   * config e são travadas por eles. Use este objeto para o ESTRUTURAL —
   * `accountRoutes`, `account`, `accountLoginUrl`, `mountPath`.
   */
  routes?: boolean | AuthHostOptions;
  /**
   * Destino default da área da conta: pós-login do console (sem `return_to`),
   * confirmações de e-mail e fallback de redirects. Default: '/account/security'.
   * Hosts que preferem mandar o usuário direto pro app podem apontar pra rota deles.
   */
  accountHome?: string;
  /**
   * Renderer de páginas do host (Inertia ou Edge). Default (quando omitido):
   * {@link edgeRenderer}. Sem isso, TODA request a `/account/*` e
   * `/auth/interaction/*` estourava um 500 sem explicação — `render` era
   * `undefined` e o controller chamava `render(ctx, ...)` diretamente.
   */
  render?: AuthHostRenderer;
  /**
   * Recuperação graciosa da sessão de interaction OIDC perdida. Default:
   * `{ mode: 'screen' }` — renderiza a tela themeável `session-expired`. Use
   * `{ mode: 'redirect' }` para um 302 ao login. Ver
   * {@link InteractionRecoveryConfigInput}.
   */
  interactionRecovery?: InteractionRecoveryConfigInput;
  /** Configuração de branding por cliente (`default`/`firstParty` opcionais). */
  branding?: BrandingConfigInput;
  /**
   * Allowlist dos clients FIRST-PARTY: quem recebe as claims de AUTORIZAÇÃO
   * (`<globalRolesClaim>`, `org_id`, `org_slug`, `org_role`) nos tokens.
   *
   * Ausente (default) → TODO client registrado é first-party. Isso NÃO é
   * "qualquer um vê as roles": a claim está amarrada ao escopo `roles` (ver
   * `claims` em `provider/build_provider.ts`), então o client precisa (a) ter
   * sido registrado por um admin e (b) pedir `scope=roles`. A allowlist é uma
   * terceira barreira, opcional, para quem hospeda clients de terceiros.
   *
   * Declarada → só os clients listados recebem; os demais nunca, nem pedindo
   * `scope=roles`.
   *
   * Por que existe separado de `branding.firstParty`: aquele campo vive num
   * bloco de TEMA. Quem não personalizava a aparência não declarava `branding`,
   * e o gate lia isso como "ninguém é first-party" — todo RP recebia
   * `globalRoles: []` enquanto o console admin seguia funcionando (ele lê roles
   * da sessão, não do token). Uma decisão de autorização não pode depender de o
   * host ter ou não escolhido uma cor. `branding.firstParty` continua sendo lido
   * como fallback para quem já o declarou.
   */
  firstPartyClients?: string[];
  /** Internacionalização das telas. Default: pt-BR embutido (zero config). */
  i18n?: I18nConfig;
  /** Configuração de providers sociais. */
  social?: AuthSocialConfig;
  /**
   * API headless do AuthKit (Clerk-style). Quando declarada, o host-kit monta
   * uma JSON API (`GET/PUT {baseUrl}/login-methods`) autenticada por um resolver
   * de conta fornecido pelo HOST (`resolveAccountId`) — tipicamente a própria
   * sessão do RP (`await ctx.auth.getUserOrFail()`). Assim um app usa AuthKit
   * como frontend sem expor o console `/account/*`. Default: desligado (opt-in).
   */
  headless?: {
    /** Base da JSON API headless. Default: `/api/authkit`. */
    baseUrl?: string;
    /**
     * Resolve o id da conta (na identidade do IdP) a partir do contexto da
     * request do HOST. Retorne null quando não autenticado → 401. Um `throw`
     * do resolver também vira 401. O id deve ser o mesmo `sub`/`AuthAccount.id`
     * usado pelo account store (no entre-textos, `auth.user.id === app.user.id`).
     */
    resolveAccountId: (
      ctx: import('@adonisjs/core/http').HttpContext,
    ) => string | null | Promise<string | null>;
  };
  /** Segredo para autenticar requests de introspecção de PAT. */
  patIntrospectionSecret?: string;
  /** Rate-limiting das rotas sensíveis (anti-brute-force). Default: ligado (no-op se o limiter não estiver configurado). */
  rateLimit?: RateLimitConfigInput;
  /** Bloqueio progressivo de conta por email em falhas repetidas. Default: ligado (no-op sem limiter). */
  lockout?: LockoutConfigInput;
  /** Hooks de e-mail (reset de senha / verificação). Opcional — fallback de log em dev. */
  mail?: MailHooks;
  /** Sink de auditoria (best-effort). Opcional — quando ausente, auditoria é no-op. */
  audit?: AuditSink;
  /**
   * Métodos de confirmação de identidade (sudo mode). A ordem do array é a
   * ordem de exibição; o último método usado com sucesso é promovido ao topo.
   *
   * Ausente → a lista que `registerAuthHost` MONTOU, DERIVADA contra este
   * config: `[password, passkey]` num host com senha (o comportamento
   * histórico) e `[passkey, magicLink]` num host que declarou
   * `authMethods: { password: false }` — que de outra forma não teria um único
   * método satisfazível. É a mesma resposta que os handlers dão nesse caso —
   * "vale o que tem rota, menos o que este host não consegue satisfazer" —, e é
   * o que impede a tela de oferecer um método sem endpoint ou de esconder um que
   * funciona. Ver `derivedSudoMethods` em `host/sudo/runtime.ts`.
   *
   * DECLARAR esta lista DESLIGA a derivação: ela SUBSTITUI os defaults e vale ao
   * pé da letra. Um host passwordless que a declare PRECISA incluir ao menos um
   * método que não exija credencial previamente cadastrada — `oidcStepUp()` ou
   * `magicLink()` — senão o usuário fica sem caminho para exportar/excluir os
   * próprios dados, e é isso que o aviso de boot de
   * `host/sudo/satisfiability.ts` denuncia.
   */
  sudo?: { methods?: SudoMethod[] };
  /**
   * Eventos/webhooks: o host observa CADA evento de auditoria via callback
   * in-process (`onEvent`) e/ou POST de webhook (`webhook`). Best-effort, nunca
   * lança para a request. Quando setado, o `audit` resolvido vira um fan-out
   * (sink original + onEvent + webhook).
   */
  events?: EventsConfigInput;
  /**
   * Como o AuthKit sela o que guarda em repouso (chaves privadas do JWKS, segredos TOTP). Default:
   * o serviço `encryption` do app (`config/encryption.ts`). `keys` (a primeira sela, todas abrem)
   * permite rotacionar com `authkit:crypto:reseal`; `kms` liga envelope encryption.
   */
  crypto?: AuthkitCryptoConfig;
  /**
   * Label de issuer TOTP mostrado nos apps autenticadores (MFA). Default: 'AuthKit'.
   * O `lucidAccountStore` lê isso para montar o keyuri/QR.
   */
  mfaIssuer?: string;
  /**
   * Parâmetros do RP de WebAuthn / passkeys (2º fator alternativo ao TOTP).
   * Opcional — quando omitido, é derivado do `issuer`. As passkeys só ficam
   * disponíveis quando o accountStore + o model de credenciais suportam.
   */
  webauthn?: WebauthnConfigInput;
  /**
   * Registro dinâmico de clients (RFC 7591/7592). Default: desligado. Quando ligado,
   * os clients registrados são persistidos pelo mesmo adapter OIDC.
   */
  dynamicRegistration?: DynamicRegistrationConfigInput;
  /** Device Authorization Grant (RFC 8628). Default: desligado. */
  deviceFlow?: DeviceFlowConfigInput;
  /**
   * Personal agents (PACT — https://openpactprotocol.org): plataformas de agente
   * que falam com este app em nome de um usuário. Identidade por JWT assinado
   * pelo agente (JWKS) e, com `delegation`, consentimento do usuário via device
   * flow para o agente agir na conta dele dentro de scopes do app. Default:
   * desligado.
   */
  personalAgents?: PersonalAgentsConfigInput;

  /** Uploads (avatar) via o `@adonisjs/drive` do app. Default: drive default, 5MB. */
  uploads?: UploadsConfigInput;
  /** DPoP — sender-constrained tokens (RFC 9449). Default: desligado. */
  dpop?: DpopConfigInput;
  /** Pushed Authorization Requests (RFC 9126). Default: desligado. */
  par?: ParConfigInput;
  /** Step-up auth via acr_values (MFA por requisição). Default: vazio (só o mfaAcr derivado). */
  stepUp?: StepUpConfigInput;
  /**
   * Trusted devices: pular o MFA neste dispositivo por N dias via cookie
   * encriptado (appKey-backed), sem migração. Default: ligado, 30 dias. Step-up
   * (acr_values) sempre ignora o cookie e força o MFA.
   */
  trustedDevices?: TrustedDevicesConfigInput;
  /**
   * Bot protection plugável (CAPTCHA/challenge), agnóstica de vendor. O HOST
   * fornece o `verify`; a lib injeta o widget nas telas e checa o token ANTES de
   * processar credenciais. Default: desligado. Fail-safe: erro/timeout no `verify`
   * PERMITE o fluxo (disponibilidade > proteção).
   */
  botProtection?: BotProtectionConfigInput;
  /**
   * Login passwordless (magic link por e-mail e/ou passkey-first). Default: ambos
   * desligados. Exigem as capacidades correspondentes no accountStore.
   */
  passwordless?: PasswordlessConfigInput;
  /**
   * Fixa métodos de login pelo arquivo de config, com PRIORIDADE sobre o runtime
   * setting `auth_methods`. Cada campo declarado trava o método (o console admin não
   * sobrescreve). Default: `{}` (tudo controlado pelo runtime). Ver {@link AuthMethodsConfigInput}.
   */
  authMethods?: AuthMethodsConfigInput;
  /**
   * Política de login (hoje: `requireVerifiedEmail`). Default: tudo desligado.
   * `requireVerifiedEmail` é capability-probed (precisa de `isEmailVerified` no store).
   */
  login?: LoginConfigInput;
  /**
   * Configuração de cadastro público. Default: `{ enabled: true }` (aberto).
   * O runtime setting `registration` em `auth_settings` sobrescreve este valor
   * sem necessidade de redeploy.
   */
  registration?: RegistrationConfigInput;
  /**
   * Access Tokens (RFC 9068). Default: `{ format: 'opaque' }` (comportamento atual).
   * `{ format: 'jwt' }` faz TODO AT virar JWT RFC 9068 validável via jwks_uri.
   * `resources` mapeia resource indicators (RFC 8707) para audiences/scopes/formato/TTL por API.
   */
  accessTokens?: AccessTokensConfig;
  /**
   * Service tenants: confidential `client_credentials` clients that act as a partition of
   * a resource server (e.g. a durable control plane). `resources` lists the resource
   * indicators (RFC 8707) that issue their JWT access tokens (RFC 9068), each with an
   * optional `expiresIn` (seconds, default 600), `audience` and `scopes`:
   *
   * ```ts
   * serviceTenants: { resources: { 'urn:agora:durable': { expiresIn: 600 } } }
   * ```
   *
   * `url` on a resource publishes where that control plane lives in the discovery document
   * (`agora_control_planes`), so apps find it with authkit-client's `controlPlaneUrl()`
   * instead of an env var per control plane.
   *
   * Calls between apps are on with it: a service tenant granted another app (`apps` on the
   * client, from the console, the Admin API or `authkit:client grant-app`) gets tokens for
   * `urn:agora:app:<name>`. `apps: false` turns that off; `apps: { expiresIn }` sets their
   * lifetime (default 300 s). `serviceTenants: {}` turns on only calls between apps.
   *
   * Turns on the `client_credentials` grant. Default: off.
   */
  serviceTenants?: ServiceTenantsConfigInput;
  /**
   * Login de clientes MCP (Claude Code, Claude, ChatGPT, Cursor, VS Code). AUTOMÁTICO: ligado
   * sempre que um resource MCP/OAuth está registrado com o authkit (o hub `/mcp/agora` do
   * `@adonis-agora/agent`, `mcpClients.resources`, um `oidcBearerGuard({ resource })`), avaliado a
   * cada request. Ligado, clientes MCP se registram (RFC 7591, só com os redirects deles) ou se
   * identificam por Client ID Metadata Document, ganham refresh token, e os tokens ficam
   * amarrados aos resources registrados (RFC 8707).
   *
   * `false` desliga sempre (e trava a setting `mcp_clients` do console). Um objeto ajusta:
   * `resources`, `redirectUris`, `metadataDocuments` (`false` ou `{ allowHosts, ttl }`),
   * `dynamicRegistration: false`. Um `dynamicRegistration` declarado continua mandando no registro.
   * Ver `src/mcp/mcp_clients.ts`.
   */
  mcpClients?: false | McpClientsConfigInput;
  /**
   * Console admin do IdP (B6). Default: desligado.
   *
   * Declarar esta chave TRAVA o liga/desliga: `registerAuthHost(router, { admin })`
   * passa a ser ignorado (ver `deriveLockedRouteOptions`). Não repita o
   * `enabled` no `start/routes.ts` — no máximo passe `admin: { prefix }`, que é
   * estrutural e continua valendo.
   */
  admin?: AdminConfigInput;
  /**
   * Admin REST API (R6). Default: desligada. Autenticação por API key.
   *
   * Declarar esta chave TRAVA o liga/desliga: `registerAuthHost(router, { adminApi })`
   * passa a ser ignorado (ver `deriveLockedRouteOptions`). Não repita o
   * `enabled` no `start/routes.ts` — no máximo passe `adminApi: { prefix }`, que
   * é estrutural e continua valendo.
   */
  adminApi?: AdminApiConfigInput;
  /**
   * Organizations (multi-tenancy). Default: auto (liga quando as tabelas
   * `auth_organizations`, `auth_organization_members`, `auth_organization_invitations`
   * existem no DB). Veja {@link OrganizationsConfigInput}.
   */
  organizations?: OrganizationsConfigInput;
  /**
   * Resolução de geolocalização PLUGÁVEL para o IP das sessões (console + Admin
   * API). A lib NÃO embute banco de geo: o host pluga (ex.: MaxMind/ipapi). Default:
   * ausente → as sessões mostram só o IP (sem localização). Fail-safe com timeout
   * curto: erro/timeout → sem localização.
   */
  resolveGeo?: ResolveGeo;
  /**
   * Gestão automática do schema das ONZE tabelas do authkit:
   * `authkit_oidc_payloads`, `auth_settings`, `auth_password_history`,
   * `auth_mfa`, `auth_session_revocations`, as três de organizations
   * (`auth_organizations`, `auth_organization_members`,
   * `auth_organization_invitations`) e as três de personal agents
   * (`auth_agent_device_codes`, `auth_agent_grants`,
   * `auth_agent_refresh_tokens`). Ver `TABLES` em `schema/ensure.ts` — a
   * lista aqui existe para o leitor, mas quem manda é aquele array.
   *
   * FORA desta gestão: `authkit_keystore`, criada sob demanda pelo
   * `LucidKeystoreVault` na primeira escrita, e as tabelas do MODEL do host
   * (`auth_users` etc.), que são migrations do app.
   *
   * - `autoManage` (default `true`): no boot, cria as tabelas que faltam e
   *   adiciona colunas novas (aditivo — nunca dropa nem altera tipos).
   * - `autoManage: false`: nada roda no boot; gerencie o schema você mesmo —
   *   de preferência chamando `ensureAuthkitSchema(this.db)` numa migration.
   * - `connection`: a conexão Lucid de TODAS as tabelas do authkit (default:
   *   primária) — as acima, o `authkit_keystore`, as de extensions e a do
   *   `adapters.database()`/keystore `lucid` quando eles não declaram a própria.
   *   A tabela da conta NÃO entra: fica na conexão do model da conta.
   * - `name`: o schema do banco dessas tabelas (MySQL: o database), ex.: `'auth'`
   *   → `"auth"."auth_settings"`. Vai escrito em cada statement; o boot cria o
   *   schema quando falta (com `autoManage`). Default: o schema corrente da
   *   conexão. SQLite não tem schemas: com `name`, o boot falha. NÃO use
   *   `searchPath` na conexão para isso — atrás de um PgBouncer em modo
   *   transaction, o `SET search_path` vaza para as conexões de outros clientes.
   */
  schema?: { autoManage?: boolean; connection?: string; name?: string };
  /**
   * Ciclo de vida da conta (LGPD/GDPR). OPT-IN para workflows DURÁVEIS:
   *
   * - `durable` (default `false`/ausente): comportamento SÍNCRONO de sempre — a
   *   deleção/export rodam in-process via `AccountDeletionService`/
   *   `AccountExportService` (byte-idêntico ao anterior).
   * - `durable: true`: os endpoints ENFILEIRAM os workflows duráveis
   *   (`authkit.account.delete` / `authkit.account.export`) no `WorkflowEngine` do
   *   app. O app DEVE registrar os workflows (via
   *   `@adonis-agora/authkit-server/durable`) e rodar um worker. No self-service de
   *   deleção, a sessão do ator é revogada SINCRONAMENTE (logout imediato) e o
   *   resto do cascade roda async.
   */
  accountLifecycle?: { durable?: boolean };
  /**
   * Integração OPT-IN com `@adonisjs/auth`. authkit-server autentica a área de
   * conta (`/account/*`) com sua PRÓPRIA sessão (`ACCOUNT_SESSION_KEY`, via
   * `@adonisjs/session` diretamente) — nunca chamou `@adonisjs/auth` em lugar
   * nenhum, então `ctx.auth.user`/`middleware.auth()`/Bouncer's
   * `() => ctx.auth.user` ficavam sempre `undefined` num host que os use.
   *
   * Quando `adonisAuth.guard` é setado, `AccountSessionController#login`/`logout`
   * TAMBÉM chamam `ctx.auth.use(guard).login(account)`/`.logout()` do guard
   * indicado — em paralelo ao cookie bespoke do authkit, que continua sendo a
   * fonte de verdade das rotas do próprio authkit. Requer um user provider
   * plugado nesse guard em `config/auth.ts` — veja {@link authkitUserProvider}.
   *
   * Default (ausente): comportamento de sempre, sem tocar em `ctx.auth`.
   * Degrada limpo mesmo sem `@adonisjs/auth` instalado (peer opcional): o
   * código só acessa `ctx.auth` quando esta opção está setada E a propriedade
   * existe no ctx (host com `@adonisjs/auth` de fato inicializado).
   */
  adonisAuth?: { guard: string };
  /**
   * Sessão do console de conta (`/account/*`, e o `/admin/*`).
   *
   * `acceptIdpSession: true` — SSO: o console aceita a sessão ATIVA do IdP (o
   * login feito na interaction OIDC — senha, magic link, OTP, passkey, social)
   * em vez de pedir um segundo login. A sessão de console aberta assim fica
   * amarrada à sessão do IdP: termina quando ela termina (logout OIDC,
   * expiração), e o "Sair" do console encerra também a sessão do IdP. Contas
   * desabilitadas não entram. Operações sensíveis continuam pedindo sudo.
   *
   * Default `true`: o console é mais um app do IdP. Sem sessão, `/account/*` e o
   * console admin mandam o visitante para o login do IdP (`/auth/console/sso`,
   * client interno `authkit-console`) e voltam com o console aberto. Um único
   * login, como no Keycloak, Okta e Google; o que protege as operações
   * sensíveis é o sudo, não um segundo login.
   *
   * `false`: o console só aceita a própria sessão (`POST /account/login`, por
   * senha). Com `authMethods: { password: false }` isso deixa o console sem
   * nenhum jeito de entrar, então o boot recusa a combinação, a menos que
   * `routes.accountLoginUrl` aponte para um login do próprio host.
   */
  accountSession?: { acceptIdpSession?: boolean };

  /**
   * Account console extensions: the pages other packages add to `/account/*`.
   *
   * - `subject(account, { activeOrg, tenant })`: who the account is in the app (default
   *   `{ type: 'User', id: account.id }`); every extension receives it as `ctx.subject`.
   * - `extensions`: turn off, rename or reorder pages, by extension id
   *   (`{ payments: { pages: { 'payments.invoices': { segment: 'faturas' } } } }`).
   * - `loadTimeoutMs`: budget of one page's `load()` (default 5000).
   */
  accountConsole?: AccountConsoleConfig;
}

export interface ResolvedServerConfig {
  customLoginMethods?: CustomLoginMethods;
  /** Optional enrolled factor registry and total distinct factor count (primary included). */
  mfa?: { methods?: CustomMfaMethods; requiredFactors?: number };
  /** OTP delivery only. The host remains responsible for issuing and verifying codes. */
  whatsapp?: { sender: WhatsappCodeSenderBinding };
  issuer: string;
  AdapterClass: OidcAdapterClass;
  /**
   * Adapter dos modelos session-scoped (`SESSION_SCOPED_MODELS`). Sem
   * `session.adapter` no input é a MESMA classe do `AdapterClass`.
   */
  SessionAdapterClass: OidcAdapterClass;
  jwks: { keys: Record<string, any>[] };
  /**
   * Eco do `jwks` de INPUT (source/store/algorithm) — o `jwks` resolvido acima é o
   * keyset materializado e perde esses campos; comandos como `authkit:key rotate`
   * precisam do shape original para localizar o keystore.
   */
  jwksConfig: JwksConfig;
  /**
   * Chaves PRIVADAS Ed25519 dos webhooks (a primeira assina); as públicas saem na discovery
   * (`authkit_webhook_jwks`). Vazio com `events.signing: false`.
   */
  webhookSigningKeys?: OkpJwk[];
  /** `crypto` de entrada: como o AuthKit sela o que guarda em repouso. */
  crypto?: AuthkitCryptoConfig;
  ttl: {
    accessToken: number;
    refreshToken: number;
    idToken: number;
    session: number;
  };
  globalRolesClaim: string;
  /**
   * Resolves the global-roles claim at token-mint time (first-party only). When
   * omitted, the mint falls back to `account.globalRoles ?? []` (unchanged behavior).
   */
  resolveTokenRoles?: (
    account: AuthAccount,
    context: {
      clientId?: string;
      activeOrg?: { orgId: string; orgSlug: string; orgRole: string } | null;
    },
  ) => string[] | Promise<string[]>;
  /** Hook de conta criada (ver `AuthServerConfigInput.onAccountCreated`). */
  onAccountCreated?: OnAccountCreated;
  cookieKeys: string[];
  observability: ObservabilityConfig;
  findAccount: (sub: string) => Promise<AuthAccount | null>;
  verifyCredentials: (email: string, password: string) => Promise<{ id: string } | null>;
  accountStore: AccountStore;
  patStore?: PatStore;
  mountPath: string;
  /** Destino default pós-confirmação do console (sudo mode) e demais fallbacks de conta. Default: '/account/security'. */
  accountHome?: string;
  /** O renderer das telas, tipado por view (ver `AuthkitScreenProps`). */
  render?: AuthkitScreenRenderer;
  /** Recuperação de sessão de interaction perdida resolvida (default `{ mode: 'screen' }`). */
  interactionRecovery: ResolvedInteractionRecoveryConfig;
  /** Branding resolvido: sempre presente (default neutro quando o host não declara `branding`). */
  branding: BrandingConfig;
  /**
   * Allowlist resolvida de clients first-party, ou `undefined` quando o host não
   * declarou nenhuma — caso em que todo client registrado é first-party. Ver
   * {@link AuthServerConfigInput.firstPartyClients}.
   */
  firstPartyClients?: string[];
  social?: AuthSocialConfig;
  patIntrospectionSecret?: string;
  /** API headless resolvida (Clerk-style). Presente só quando o host a declarou. */
  headless?: {
    baseUrl: string;
    resolveAccountId: (
      ctx: import('@adonisjs/core/http').HttpContext,
    ) => string | null | Promise<string | null>;
  };
  rateLimit: ResolvedRateLimitConfig;
  /** Bloqueio progressivo de conta resolvido (sempre presente; default ligado). */
  lockout: ResolvedLockoutConfig;
  /** Notificações de segurança resolvidas (sempre presente; default ligado). */
  notifications: ResolvedNotificationsConfig;
  mail?: MailHooks;
  audit?: AuditSink;
  /** Métodos de sudo configurados pelo host. Ausente → defaults do controller. */
  sudo?: { methods?: SudoMethod[] };
  mfaIssuer: string;
  /** RP de WebAuthn resolvido (sempre presente; derivado do issuer por default). */
  webauthn: ResolvedWebauthnConfig;
  dynamicRegistration: ResolvedDynamicRegistrationConfig;
  /** Device Authorization Grant resolvido (default desligado). */
  deviceFlow: ResolvedDeviceFlowConfig;
  /** Personal agents resolvido (undefined = desligado). */
  personalAgents?: ResolvedPersonalAgentsConfig;
  /** Uploads resolvido (avatar via drive do app; sempre presente). */
  uploads: ResolvedUploadsConfig;
  /** DPoP resolvido (default desligado). */
  dpop: ResolvedDpopConfig;
  /** PAR resolvido (default desligado). */
  par: ResolvedParConfig;
  /** Step-up auth resolvido (mfaAcr sempre presente). */
  stepUp: ResolvedStepUpConfig;
  /** Trusted devices resolvido (default ligado, 30 dias). */
  trustedDevices: ResolvedTrustedDevicesConfig;
  /** Bot protection resolvido (undefined quando não configurado). */
  botProtection?: ResolvedBotProtectionConfig;
  /** Passwordless resolvido (default tudo desligado). */
  passwordless: ResolvedPasswordlessConfig;
  /** Métodos de login fixados pelo config (prioridade sobre runtime; default `{}`). */
  authMethods: ResolvedAuthMethodsConfig;
  /** Política de login resolvida (requireVerifiedEmail; default desligado). */
  login: ResolvedLoginConfig;
  /** Configuração de cadastro público resolvida (enabled; default true). */
  registration: ResolvedRegistrationConfig;
  /** Access Tokens resolvido (RFC 9068; default opaque). */
  accessTokens: ResolvedAccessTokensConfig;
  /** Service tenants (always present; `enabled: false` when no resource is declared). */
  serviceTenants: ResolvedServiceTenantsConfig;
  /** Login de clientes MCP (automático; ver `mcp/mcp_clients.ts`). */
  mcpClients: ResolvedMcpClientsConfig;
  /** Console admin resolvido (sempre presente; default desligado). */
  admin: ResolvedAdminConfig;
  /** Admin REST API resolvida (sempre presente; default desligada). */
  adminApi: ResolvedAdminApiConfig;
  /** Organizations resolvido (sempre presente; default auto). */
  organizations: ResolvedOrganizationsConfig;
  /** Resolver de geo plugável (undefined quando o host não plugou). */
  resolveGeo?: ResolveGeo;
  /** Catálogo de mensagens ativo (locale resolvido), pronto para os renderers. */
  messages: AuthMessages;
  /** Locale ativo (default 'pt-BR'). */
  locale: string;
  /** Gestão automática de schema resolvida (default ligada). */
  schema: { autoManage: boolean; connection?: string; name?: string };
  /**
   * Ciclo de vida da conta resolvido. `durable` default `false` → caminho
   * síncrono de sempre. `true` → endpoints enfileiram os workflows duráveis.
   */
  accountLifecycle: { durable: boolean };
  /** Keys de `auth_settings` travadas por terem sido definidas no defineConfig. */
  lockedSettingKeys: string[];
  /** Auto-montagem das rotas do host-kit. Ver {@link AuthServerConfigInput.routes}. */
  routes?: boolean | AuthHostOptions;
  /**
   * Opções de POLÍTICA de `registerAuthHost` travadas por terem sido definidas
   * no defineConfig (config vence sobre o argumento). Ver `deriveLockedRouteOptions`.
   */
  lockedRouteOptions: PolicyRouteOption[];
  /** Integração opt-in com `@adonisjs/auth` (ausente = não integrado; comportamento de sempre). */
  adonisAuth?: { guard: string };
  /** Sessão do console. Ver {@link AuthServerConfigInput.accountSession}. */
  accountSession: { acceptIdpSession: boolean };
  /** Account console extensions. Ver {@link AuthServerConfigInput.accountConsole}. */
  accountConsole?: AccountConsoleConfig;
}

const UNITS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

export function toSeconds(value: string | number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value === 'number') return value;
  const m = /^(\d+)\s*([smhd])$/.exec(value.trim());
  if (!m) throw new Error(`TTL inválido: ${value}`);
  return Number(m[1]) * UNITS[m[2]];
}

/**
 * Default backend-aware de encryption: file/drive/lucid/redis ON; vaults reais OFF.
 * Evita gravar chaves privadas em texto claro em stores que não gerenciam segredos
 * (blobs burros). Vaults reais (aws-secrets-manager, etc.) cuidam da criptografia
 * internamente — encrypt OFF para não duplo-encriptar.
 */
export function defaultEncryptForStore(store: KeystoreStoreConfig): boolean {
  if (typeof store === 'string') return true;
  return ['file', 'drive', 'lucid', 'redis'].includes((store as any).driver);
}

/**
 * Mensagem de aviso quando `jwks: 'auto'` cai no fallback de disco (sem
 * AUTHKIT_JWKS): a chave privada será persistida em arquivo. `null` = sem aviso.
 */
export function jwksAutoFallbackWarning(storePath: string | null): string | null {
  if (!storePath) return null;
  return `AuthKit: jwks 'auto' caiu no fallback de disco (${storePath}) — a chave privada de assinatura será persistida em arquivo. Para produção, defina AUTHKIT_JWKS (secret manager) ou configure jwks.store explicitamente.`;
}

/** `@adonisjs/lucid` está registrado no container (o default do keystore managed). */
function hasLucidBinding(app: ApplicationService): boolean {
  try {
    return (app.container as any).hasBinding?.('lucid.db') === true;
  } catch {
    return false;
  }
}

async function warnLogger(app: ApplicationService, message: string): Promise<void> {
  await app.container
    .make('logger')
    .then((l: any) => l?.warn(message))
    .catch(() => {});
}

/**
 * Aviso de boot para `jwks` managed sem store (chave efêmera por processo). Em produção é alto:
 * cada processo (web, `durable:work`, workers) assina com uma chave diferente e todo restart
 * invalida os tokens emitidos. `null` fora de produção (dev/test usam chave efêmera de propósito).
 */
export function ephemeralSigningKeyWarning(app: { inProduction?: boolean }): string | null {
  if (app.inProduction !== true) return null;
  return "AuthKit: jwks is 'managed' with no shared `store`, so this process signs with its own ephemeral key: tokens it issues do not validate in the app's other processes (web, workers) and every restart invalidates them. Install/configure @adonisjs/lucid (the keystore then defaults to the database) or set `jwks.store` in config/authkit.ts (for example { driver: 'lucid' } or { driver: 'redis' }).";
}

export function defineConfig(config: AuthServerConfigInput) {
  assertNoLegacyMcpKey(config as unknown as Record<string, unknown>);
  const mcpClients = resolveMcpClients(config.mcpClients, config.dynamicRegistration !== undefined);
  const requiredFactors = config.mfa?.requiredFactors;
  if (
    requiredFactors !== undefined &&
    (!Number.isInteger(requiredFactors) || requiredFactors < 2 || requiredFactors > 8)
  ) {
    throw new Error('mfa.requiredFactors must be an integer between 2 and 8');
  }
  // Toda tabela do AuthKit vive em `schema.connection` — inclusive as que o store da
  // conta lê (auth_mfa, auth_password_history, organizations), que antes seguiam a
  // conexão do model da conta.
  const tablesSchema = validateSchemaName(config.schema?.name);
  bindCrypto(config.accountStore, config.crypto);
  bindTablesLocation(config.accountStore, {
    connection: config.schema?.connection,
    schema: tablesSchema,
  });
  const provider = configProvider.create(
    async (app: ApplicationService): Promise<ResolvedServerConfig> => {
      const tablesContext = { connection: config.schema?.connection, schema: tablesSchema };
      if (tablesSchema) {
        // Schema num dialeto sem schemas (SQLite) falha aqui, na resolução do config — nunca
        // cai em silêncio para tabelas sem schema.
        const db: any = await app.container.make('lucid.db' as any).catch(() => null);
        if (db) assertSchemaSupported(authkitTablesClient(db, tablesContext), tablesSchema);
      }
      const AdapterClass = await config.adapter.resolver(app, tablesContext);
      // `session.adapter` ausente ⇒ mesma classe do default (back-compat: o
      // dispatcher vira identidade e tudo continua no adapter único de hoje).
      const SessionAdapterClass = config.session?.adapter
        ? await config.session.adapter.resolver(app, tablesContext)
        : AdapterClass;

      // `jwks: 'auto'` → resolve env-aware: AUTHKIT_JWKS inline, senão managed em arquivo.
      const jwksInput: JwksConfig =
        config.jwks === 'auto'
          ? process.env.AUTHKIT_JWKS
            ? {
                source: 'jwks',
                keys: JSON.parse(process.env.AUTHKIT_JWKS).keys,
              }
            : {
                source: 'managed',
                algorithm: 'RS256',
                store: 'tmp/authkit_jwks.json',
              }
          : config.jwks;
      // `managed` sem `store` com Lucid no app: o keystore vai para a tabela `authkit_keystore`,
      // compartilhada por todos os processos (web, workers) e que sobrevive a restarts. Sem isso
      // cada processo gera a própria chave e os tokens de um não validam no outro.
      const storeDefaulted =
        jwksInput.source === 'managed' &&
        jwksInput.store === undefined &&
        jwksInput.readOnly !== true &&
        hasLucidBinding(app);
      const jwksBase: JwksConfig = storeDefaulted
        ? { ...jwksInput, store: { driver: 'lucid' } }
        : jwksInput.store === false
          ? ({ ...jwksInput, store: undefined } as JwksConfig)
          : jwksInput;
      // Keystore no Lucid sem conexão/schema próprios fica onde estão as tabelas do authkit.
      const jwksStore = (jwksBase as { store?: any }).store;
      let jwksConfig: JwksConfig =
        jwksStore?.driver === 'lucid' &&
        ((!jwksStore.connection && config.schema?.connection) ||
          (!jwksStore.schema && tablesSchema))
          ? ({
              ...jwksInput,
              store: {
                ...jwksStore,
                connection: jwksStore.connection ?? config.schema?.connection,
                schema: jwksStore.schema ?? tablesSchema,
              },
            } as JwksConfig)
          : jwksBase;

      if (config.jwks === 'auto' && !process.env.AUTHKIT_JWKS) {
        const warning = jwksAutoFallbackWarning((jwksConfig as { store?: string }).store ?? null);
        if (warning) {
          await app.container
            .make('logger')
            .then((l: any) => l?.warn(warning))
            .catch(() => {});
        }
      }

      const storeCfg = (jwksConfig as { store?: any }).store;
      if (
        jwksConfig.source === 'managed' &&
        storeCfg &&
        typeof storeCfg === 'object' &&
        storeCfg.driver === 'redis'
      ) {
        await app.container
          .make('logger')
          .then((l: any) =>
            l?.warn(
              'AuthKit: keystore no driver "redis" — garanta PERSISTÊNCIA (RDB/AOF). Num Redis cache-only, um flush apaga o keystore e invalida todos os tokens.',
            ),
          )
          .catch(() => {});
      }

      // Webhooks assinados com Ed25519: chaves de `events.signing`, ou derivada da APP_KEY.
      const webhookSigningKeys = resolveWebhookSigningKeys(
        config.events?.signing,
        (() => {
          try {
            return resolveAppKey(app);
          } catch {
            return undefined;
          }
        })(),
      );

      // `jwks.readOnly`: só faz sentido lendo um keystore persistido que outra instância escreve.
      if (jwksConfig.readOnly === true && (jwksConfig.source !== 'managed' || !jwksConfig.store)) {
        throw new Error(
          "AuthKit: `jwks.readOnly` needs `source: 'managed'` with a `store` (the keystore another instance writes).",
        );
      }

      let jwks: { keys: Record<string, any>[] };
      if (jwksConfig.source === 'managed') {
        const alg = jwksConfig.algorithm ?? 'RS256';
        if (jwksConfig.store) {
          const vault = resolveKeystoreVault(jwksConfig.store as any, {
            makePath: (p) => app.makePath(p),
            container: app.container,
          });
          const encrypt = jwksConfig.encrypt ?? defaultEncryptForStore(jwksConfig.store as any);
          // readOnly: só lê — ausente/ilegível derruba o boot (nunca gera chave nem cria tabela).
          let store: Awaited<ReturnType<KeystoreManager['ensure']>> | null = null;
          try {
            const manager = new KeystoreManager(
              vault,
              await keystoreCodec(encrypt, config.crypto),
              alg,
              { readOnly: jwksConfig.readOnly === true },
            );
            store =
              jwksConfig.readOnly === true ? await manager.readRequired() : await manager.ensure();
          } catch (error) {
            // O store que o authkit escolheu sozinho (Lucid) não está utilizável (sem banco,
            // sem permissão): mantém o comportamento antigo (chave efêmera) e avisa.
            if (!storeDefaulted) throw error;
            await warnLogger(
              app,
              `AuthKit: could not use the database keystore (${error instanceof Error ? error.message : String(error)}); falling back to an ephemeral signing key for this process. Set \`jwks.store\` in config/authkit.ts.`,
            );
            jwksConfig = { ...jwksConfig, store: undefined } as JwksConfig;
          }
          // Remove o metadado interno `iat` antes de entregar ao oidc-provider.
          jwks = store ? toProviderJwks(store) : await generateJwks(alg);
        } else {
          jwks = await generateJwks(alg);
        }
        if (!jwksConfig.store) {
          const warning = ephemeralSigningKeyWarning(app);
          if (warning) await warnLogger(app, warning);
        }
      } else {
        jwks = { keys: jwksConfig.keys ?? [] };
      }

      // Personal agents com delegação assinam tokens e recibos com este keystore,
      // e o PACT só admite ES256/RS256 — falha no boot, não na primeira troca de token.
      const personalAgents = resolvePersonalAgentsConfig(config.personalAgents, config.issuer);
      if (personalAgents?.delegation) assertDelegationSigningKey(jwks);
      // Debaixo do mountPath, a rota curinga do oidc-provider (`${mount}/*`)
      // engoliria as rotas dos agentes — e o `authkitCsrfExceptions` (que isenta
      // tudo que contém o mountPath) tiraria o CSRF da tela de consentimento.
      const oidcMount = (config.mountPath ?? '/oidc').replace(/\/+$/, '');
      if (
        personalAgents &&
        oidcMount &&
        (personalAgents.prefix === oidcMount || personalAgents.prefix.startsWith(`${oidcMount}/`))
      ) {
        throw new Error(
          `authkit: personalAgents.prefix "${personalAgents.prefix}" não pode ficar debaixo do mountPath do OIDC ("${oidcMount}").`,
        );
      }
      for (const extension of personalAgents?.extensions ?? []) {
        if (extension.messages) registerExtensionMessages(extension.messages);
        if (
          oidcMount &&
          (extension.prefix === oidcMount || extension.prefix.startsWith(`${oidcMount}/`))
        ) {
          throw new Error(
            `authkit: o prefixo "${extension.prefix}" de personalAgents.extensions "${extension.id}" não pode ficar debaixo do mountPath do OIDC ("${oidcMount}").`,
          );
        }
      }

      // BACKSTOP DE SUDO. Um host cujo `sudo.methods` não tem um único método
      // satisfazível por conta sem senha fica bricado para TODA operação sob
      // `requireSudo` — e hoje isso só se descobre quando um usuário não consegue
      // excluir a própria conta. Aqui é o único ponto do pacote onde `sudo.methods`,
      // `authMethods` e `passwordless` estão os três resolvidos e juntos, e este
      // callback roda no boot (`configProvider.resolve` no `boot()` do provider),
      // antes de qualquer request. Ver `host/sudo/satisfiability.ts` para as quatro
      // condições e para o porquê de ser WARN e não THROW.
      //
      // LIMITE CONHECIDO: só vê a lista que passou pelo CONFIG. Um host que declare
      // a lista APENAS no argumento `registerAuthHost(router, { sudoMethods })` não
      // é coberto — o registro de rotas acontece fora daqui e o `authMethods` não
      // chega lá. É o caso do ator informado (quem escreveu a lista à mão), não o
      // do host que herdou os defaults, que é quem o aviso existe para pegar.
      warnUnsatisfiableSudoConfig({
        methods: config.sudo?.methods,
        passwordPinnedOff: config.authMethods?.password === false,
        passwordlessSignup: config.passwordless?.signup === true,
      });

      // #9: mfaIssuer efetivo — top-level do defineConfig vence; senão o do lucidAccountStore; senão default.
      const effectiveMfaIssuer =
        config.mfaIssuer ??
        ((config.accountStore as any)?.__mfaIssuer as string | undefined) ??
        'AuthKit';

      return {
        issuer: config.issuer,
        AdapterClass,
        SessionAdapterClass,
        jwks: jwks as { keys: Record<string, any>[] },
        jwksConfig,
        crypto: config.crypto,
        ttl: {
          accessToken: toSeconds(config.ttl?.accessToken, 900),
          refreshToken: toSeconds(config.ttl?.refreshToken, 2592000),
          idToken: toSeconds(config.ttl?.idToken, 900),
          session: toSeconds(config.ttl?.session, 604800),
        },
        globalRolesClaim: config.globalRolesClaim ?? 'roles',
        resolveTokenRoles: config.resolveTokenRoles,
        onAccountCreated: config.onAccountCreated,
        cookieKeys: config.cookieKeys ?? [],
        observability: config.observability ?? {},
        findAccount: (sub: string) => config.accountStore.findById(sub),
        verifyCredentials: async (email: string, password: string) => {
          const acc = await config.accountStore.verifyCredentials(email, password);
          return acc ? { id: acc.id } : null;
        },
        accountStore: config.accountStore,
        customLoginMethods: config.customLoginMethods,
        mfa: config.mfa,
        whatsapp: config.whatsapp,
        patStore: config.patStore,
        mountPath: config.mountPath ?? '/oidc',
        accountHome: config.accountHome,
        // Default de runtime: sem isso, `render` ficava `undefined` e TODA
        // request a `/account/*`/`/auth/interaction/*` estourava um 500 sem
        // contexto (os controllers fazem `cfg.render!(...)`). `edgeRenderer()`
        // só usa `ctx.view` quando de fato invocado por uma request — não
        // importa `edge.js` eagerly, então é seguro construir mesmo em hosts
        // sem o peer opcional instalado (só quebraria se a request realmente
        // chegasse sem Edge configurado, exatamente como hoje).
        // O renderer do host recebe `(ctx, view, props)`; aqui ele é tipado por view para que
        // os controllers não possam divergir de `AuthkitScreenProps`.
        render: (config.render ?? edgeRenderer()) as AuthkitScreenRenderer,
        // Recuperação de sessão de interaction perdida: default gracioso 'screen'
        // (tela themeável `session-expired`); 'redirect' opt-in para 302 ao login.
        interactionRecovery: {
          mode: config.interactionRecovery?.mode ?? 'screen',
          redirectTo: config.interactionRecovery?.redirectTo,
        },
        branding: resolveBranding(config.branding),
        // `firstPartyClients` manda; `branding.firstParty` é o fallback de
        // back-compat. Nenhum dos dois declarado → `undefined` = sem allowlist.
        firstPartyClients: config.firstPartyClients ?? config.branding?.firstParty,
        social: config.social,
        patIntrospectionSecret: config.patIntrospectionSecret,
        rateLimit: resolveRateLimit(config.rateLimit),
        lockout: resolveLockout(config.lockout),
        notifications: resolveNotifications(),
        mail: config.mail,
        // Propaga os métodos de sudo para o config resolvido. Sem esta linha o
        // campo existiria só no config de ENTRADA e `cfg.sudo` seria sempre
        // undefined em runtime — exatamente o bug que `accountHome` tinha.
        sudo: config.sudo,
        audit: (() => {
          // Sempre compõe o fan-out: além de onEvent/webhook (quando configurados),
          // o sink composto republica TODO evento de auditoria no barramento de
          // diagnostics do Agora (best-effort, zero-config, no-op sem o slot).
          const events = resolveEvents(config.events, webhookSigningKeys[0]);
          return composeAuditSink(config.audit, events ?? {});
        })(),
        webhookSigningKeys,
        // #9: reusa mfaIssuer/webauthn declarados no lucidAccountStore quando o
        // top-level não os fornece — consumidor declara UMA vez. Top-level ainda vence.
        mfaIssuer: effectiveMfaIssuer,
        webauthn: resolveWebauthn(
          config.issuer,
          effectiveMfaIssuer,
          config.webauthn ?? ((config.accountStore as any)?.__webauthn as typeof config.webauthn),
        ),
        dynamicRegistration: resolveDynamicRegistration(
          config.dynamicRegistration ?? mcpDynamicRegistration(mcpClients),
        ),
        deviceFlow: resolveDeviceFlow(config.deviceFlow),
        personalAgents,
        uploads: resolveUploads(config.uploads),
        dpop: resolveDpop(config.dpop),
        par: resolvePar(config.par),
        stepUp: resolveStepUp(config.stepUp),
        trustedDevices: resolveTrustedDevices(config.trustedDevices),
        botProtection: resolveBotProtection(config.botProtection),
        passwordless: resolvePasswordless(config.passwordless),
        authMethods: resolveAuthMethodsConfig(config.authMethods),
        login: resolveLogin(config.login),
        headless: config.headless
          ? {
              baseUrl: config.headless.baseUrl ?? '/api/authkit',
              resolveAccountId: config.headless.resolveAccountId,
            }
          : undefined,
        registration: resolveRegistration(config.registration),
        accessTokens: resolveAccessTokens(config.issuer, config.accessTokens),
        serviceTenants: resolveServiceTenants(
          config.serviceTenants,
          config.accessTokens?.resources,
        ),
        mcpClients,
        admin: resolveAdmin(config.admin),
        adminApi: resolveAdminApi(config.adminApi),
        organizations: resolveOrganizations(config.organizations),
        resolveGeo: config.resolveGeo,
        messages: resolveMessages(config.i18n),
        locale: config.i18n?.locale ?? 'pt-BR',
        schema: {
          autoManage: config.schema?.autoManage !== false,
          connection: config.schema?.connection,
          name: tablesSchema,
        },
        // OPT-IN: default false → caminho síncrono de sempre (byte-idêntico).
        accountLifecycle: {
          durable: config.accountLifecycle?.durable === true,
        },
        // Keys de auth_settings travadas porque foram definidas no defineConfig:
        // config vence e a UI/Admin API não pode alterá-las (ver host/config_locks.ts).
        lockedSettingKeys: deriveLockedSettingKeys(config as Record<string, any>),
        routes: config.routes,
        // Mesma regra do `lockedSettingKeys`, outro eixo: config × argumento de
        // `registerAuthHost` (ver host/config_locks.ts).
        lockedRouteOptions: deriveLockedRouteOptions(config as Record<string, any>),
        // Opt-in: ausente = authkit nunca toca `ctx.auth` (comportamento de sempre).
        adonisAuth: config.adonisAuth,
        accountSession: { acceptIdpSession: config.accountSession?.acceptIdpSession !== false },
        accountConsole: config.accountConsole,
      };
    },
  );
  // `config.get('authkit')` holds this provider, not the input: telescope reads the stack here.
  return describeStackUse(provider, () => authkitStackUses(config));
}

function isPlainConfigObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** A `configProvider` value (`configProvider.create(...)`), resolved again on reload. */
export function isConfigProviderValue(
  value: unknown,
): value is { type?: unknown; resolver: (app: any) => unknown } {
  return (
    isPlainConfigObject(value) &&
    'type' in value &&
    typeof (value as { resolver?: unknown }).resolver === 'function'
  );
}

/** A config already resolved by `defineConfig` (what `OidcService` consumes). */
export function isResolvedServerConfig(value: unknown): value is ResolvedServerConfig {
  return (
    isPlainConfigObject(value) &&
    typeof (value as { AdapterClass?: unknown }).AdapterClass === 'function' &&
    'jwks' in value &&
    'ttl' in value &&
    'accountStore' in value &&
    typeof (value as { issuer?: unknown }).issuer === 'string'
  );
}

async function unwrapConfigProviders(app: ApplicationService, raw: unknown): Promise<unknown> {
  let current: unknown = raw;
  let depth = 0;
  while (isConfigProviderValue(current)) {
    if (++depth > 8) {
      throw new Error('authkit: nested config providers are too deep');
    }
    const resolved = await configProvider.resolve<unknown>(app, current);
    if (resolved === undefined || resolved === null) return null;
    current = resolved;
  }
  return current;
}

/**
 * Resolves what `config/authkit.ts` exports: a `configProvider` (from `defineConfig` or a custom
 * one, possibly nested), a plain `AuthServerConfigInput` (wrapped through `defineConfig`), or an
 * already-resolved config. Returns `null` when there is no config at all.
 */
export async function resolveServerConfigValue(
  app: ApplicationService,
  raw: unknown,
): Promise<ResolvedServerConfig | null> {
  if (raw === undefined || raw === null) return null;
  const current = await unwrapConfigProviders(app, raw);
  if (current === undefined || current === null) return null;
  if (!isPlainConfigObject(current)) return null;
  if (isResolvedServerConfig(current)) return current;
  // Plain input object (`defineConfig` output shape): resolve it through the library's own
  // `defineConfig` so validation/defaults/bindings run as they would from the config file.
  if ('adapter' in current && typeof (current as { issuer?: unknown }).issuer === 'string') {
    const provider = defineConfig(current as unknown as AuthServerConfigInput);
    return (await unwrapConfigProviders(app, provider)) as ResolvedServerConfig | null;
  }
  // Back-compat: a provider may hand back a partial resolved object (boot tests do this); keep
  // the previous behaviour of passing it through as-is.
  return current as unknown as ResolvedServerConfig;
}

/**
 * What AuthKit runs on, for telescope's Architecture page: the OIDC adapters, the keystore, the
 * account/PAT/audit stores (they describe themselves), AuthKit's own tables when they live apart
 * from the accounts, and a KMS in `crypto.kms`. Resolved as the provider resolves them: an omitted
 * connection is `schema.connection`, else the app's default one.
 */
export function authkitStackUses(config: AuthServerConfigInput): StackUse[] {
  const tables = config.schema?.connection;
  const uses: StackUse[] = [];
  const adapter = (factory: AdapterFactory | undefined, purpose: string) => {
    const target = adapterTargetOf(factory);
    if (target?.driver === 'database') uses.push(lucidUse(target.connection ?? tables, purpose));
    else if (target?.driver === 'redis') uses.push(redisUse(target.connection, purpose));
  };
  adapter(config.adapter, config.session?.adapter ? 'oidc state' : 'oidc state, sessions');
  adapter(config.session?.adapter, 'sessions');

  const accounts = usesOf(config.accountStore);
  uses.push(...accounts);
  const tablesUse = lucidUse(tables, 'auth tables');
  if (
    tablesUse.connection !== undefined &&
    !accounts.some((use) => use.connection === tablesUse.connection)
  ) {
    uses.push(tablesUse);
  }
  uses.push(...usesOf(config.patStore), ...usesOf(config.audit));

  const keystore = keystoreUse(config.jwks, tables);
  if (keystore) uses.push(keystore);
  uses.push(...usesOf(config.crypto?.kms));
  return uses;
}

const KEY_STORE = 'key store';

/** Where a managed keystore lives. Never its token, secret id or path to a credential. */
function keystoreUse(jwks: AuthServerConfigInput['jwks'], tables: string | undefined) {
  let input: JwksConfig;
  if (jwks === 'auto') {
    if (process.env.AUTHKIT_JWKS) return undefined;
    input = { source: 'managed', store: 'tmp/authkit_jwks.json' } as JwksConfig;
  } else {
    input = jwks;
  }
  if (input?.source !== 'managed' || !input.store) return undefined;
  const store = input.store as unknown;
  if (typeof store === 'string') return { tech: 'fs', label: store, purpose: KEY_STORE };
  const cfg = store as { driver?: string } & Record<string, unknown>;
  const str = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined);
  switch (cfg.driver) {
    case 'file':
      return { tech: 'fs', label: String(cfg.path), purpose: KEY_STORE };
    case 'drive':
      return { tech: 'drive', label: str(cfg.disk) ?? 'default', purpose: KEY_STORE };
    case 'lucid':
      return lucidUse(str(cfg.connection) ?? tables, KEY_STORE);
    case 'redis':
      return redisUse(str(cfg.connection), KEY_STORE);
    case 'hashicorp-vault': {
      const host = hostOf(str(cfg.endpoint));
      return {
        tech: 'vault',
        label: 'hashicorp-vault',
        ...(host ? { host } : {}),
        purpose: KEY_STORE,
      };
    }
    case 'aws-secrets-manager':
      return {
        tech: 'aws-secrets-manager',
        label: str(cfg.region) ?? 'aws',
        purpose: KEY_STORE,
      };
    case 'gcp-secret-manager':
      return { tech: 'gcp-secret-manager', label: 'gcp', purpose: KEY_STORE };
    case 'azure-key-vault': {
      const host = hostOf(str(cfg.vaultUrl));
      return {
        tech: 'azure-key-vault',
        label: 'azure',
        ...(host ? { host } : {}),
        purpose: KEY_STORE,
      };
    }
    default:
      return undefined;
  }
}
