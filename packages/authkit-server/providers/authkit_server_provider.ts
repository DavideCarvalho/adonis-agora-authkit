// Side-effect import, and it is load-bearing: the `ContainerBindings`
// augmentation for this package's four bindings lives in the root `types.ts`,
// and this is the module that carries it into a host app's declaration graph —
// every host registers this provider in `adonisrc.ts`.
//
// The declaration used to be duplicated here as well. One copy typed the hosts
// and the other backed the `./types` subpath, and the two had drifted: this one
// declared four bindings, `types.ts` declared one. There is a single table now.
//
// It must be a bare side-effect import — the `import type {} from` form is erased
// from the emitted `.d.ts` and would drop the augmentation. `build/types.js`
// compiles down to `export {}`, so the runtime cost is nil.
import '../types.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RuntimeException } from '@adonisjs/core/exceptions';
import type { ApplicationService } from '@adonisjs/core/types';
import { setBootedApp } from '../services/booted_app.js';
import { accountExtensionRegistry } from '../src/account/mount.js';
import { keystoreCodec } from '../src/crypto/authkit_crypto.js';
import {
  defaultEncryptForStore,
  type ResolvedServerConfig,
  resolveServerConfigValue,
} from '../src/define_config.js';
import { authkitDoctorChecks } from '../src/doctor/agora_checks.js';
import { registerDoctorChecks } from '../src/doctor/agora_doctor.js';
import { resolveAppKey } from '../src/host/app_key.js';
import { resolveEffectiveKeyRotation } from '../src/host/key_rotation.js';
import { RuntimeSettings, settingsLocation } from '../src/host/runtime_settings.js';
import { toProviderJwks } from '../src/keys/keystore.js';
import { KeystoreManager, resolveKeystoreVault } from '../src/keys/keystore_manager.js';
import {
  KeyRotationScheduler,
  keyRotationSchedulerApplies,
} from '../src/provider/key_rotation_scheduler.js';
import { KeystoreReloadPoller } from '../src/provider/keystore_reload.js';
import { OidcService } from '../src/provider/oidc_service.js';
import { makeSingleFlightLock } from '../src/provider/single_flight_lock.js';
import { AuthkitSchemaError } from '../src/schema/tables_location.js';
import {
  buildAppGraph,
  cachedAppGraphReader,
  publishAppGraph,
} from '../src/service_tenants/app_graph.js';

export default class AuthkitServerProvider {
  #service: OidcService | undefined;
  /** Last successful resolution of `config/authkit.ts` for boot-time factories (reload is fresh). */
  #cachedConfig: ResolvedServerConfig | undefined;
  #reloadPoller: KeystoreReloadPoller | undefined;
  #stopKeystoreWatch: (() => void | Promise<void>) | undefined;
  constructor(protected app: ApplicationService) {}

  /** Stops the keystore reload watcher/poller on application shutdown. */
  async shutdown() {
    this.#reloadPoller?.stop();
    this.#reloadPoller = undefined;
    const stop = this.#stopKeystoreWatch;
    this.#stopKeystoreWatch = undefined;
    if (stop) await Promise.resolve(stop()).catch(() => {});
  }

  /**
   * Live config reload without redeploy: delegates to the singleton service's `reload()`
   * (`nextConfig` applies a config directly; omitted re-resolves `config/authkit.ts`).
   */
  async reload(nextConfig?: unknown): Promise<ResolvedServerConfig> {
    const service =
      this.#service ?? ((await this.app.container.make('authkit.server')) as OidcService);
    return service.reload(nextConfig);
  }

  async boot() {
    // `node ace agora:doctor` reads these after boot, from the registry every @adonis-agora lib
    // shares. Registered here rather than in `register()`, which AdonisJS does not await.
    await registerDoctorChecks(this.app.container, authkitDoctorChecks());

    // EAGER + LOUD (fail-fast): se o host configurou `config/authkit.ts`, a
    // `appKey` é indispensável — o oidc-provider a usa para assinar TODOS os
    // cookies (keygrip). Antes, essa validação só rodava dentro do factory
    // lazy do `authkit.server` (registrado abaixo): sem nada que resolvesse o
    // binding no boot, o app subia normalmente e o erro só aparecia (a) na
    // 1ª request que tocasse uma rota do authkit, como um 500 sem contexto
    // fora do modo dev, OU (b) nunca, porque `#startKeystoreReloadPoll`/
    // `#startKeyRotationScheduler` engolem qualquer erro do `container.make`
    // via `.catch(() => null)`. Validar aqui, fora do try/catch fail-safe
    // abaixo, propaga o erro para `app.boot()` e derruba o boot do processo
    // com a mensagem certa — em vez de um 500 misterioso depois.
    if (this.app.config.get('authkit')) {
      resolveAppKey(this.app);
    }

    // Calls between apps in-process: without authkit-client in this app (e.g. the Agora Hub),
    // the other Agora libs still find `authkit.client` (structurally: app-call tokens, the caller
    // verifier and the key directory), served by this server's own issuer, keys and tables.
    // authkit-client binds it in `register()`, so when it is installed it wins.
    if (this.app.config.get('authkit')) {
      const { bindInProcessAppCalls } = await import(
        '../src/service_tenants/in_process_app_calls.js'
      );
      bindInProcessAppCalls(this.app);
    }

    // The apps and what links them (who may call whom, what each accepts), for the other Agora
    // libs (telescope's Architecture page), on a global slot. Built lazily, on first read.
    if (this.app.config.get('authkit')) {
      publishAppGraph(
        cachedAppGraphReader(async () => {
          const service = (await this.app.container.make('authkit.server')) as any;
          const { AdminClientsService } = await import('../src/host/admin_clients_service.js');
          const { appCatalogStoreOf } = await import('../src/service_tenants/app_catalog.js');
          const clients = new AdminClientsService(service);
          return buildAppGraph(
            clients.canList ? await clients.list() : [],
            await appCatalogStoreOf(service, () => this.app.container.make('lucid.db' as any)),
          );
        }),
      );
    }

    // Config locks + stash dos bits de routing + auto-montagem: tudo sai do config RESOLVIDO.
    //
    // A resolução pode falhar AQUI e dar certo um instante depois: o `jwks` de um keystore
    // criptografado precisa do serviço de encryption, que nem sempre está pronto durante o boot
    // dos providers. Antes, o catch engolia a falha e nada derivado do config valia — locks,
    // `sudo.methods`, headless, personal agents — sem um aviso. Agora a falha aqui é tentada de
    // novo no `booted` (todos os providers prontos, ANTES do preload `start/routes.ts`), e só a
    // segunda falha desiste, com warning.
    if (this.app.config.get('authkit')) {
      let config: ResolvedServerConfig | null | undefined;
      try {
        config = await this.#resolveConfig();
      } catch {
        this.app.booted(async () => {
          let late: ResolvedServerConfig | null;
          try {
            late = await this.#resolveConfig();
          } catch (error) {
            const logger = await this.app.container.make('logger');
            logger.warn(
              { err: error },
              'authkit: config não resolveu no boot — locks, stash de rotas (registerAuthHost) e config.routes não foram aplicados',
            );
            return;
          }
          if (late) await this.#applyResolvedConfig(late);
        });
      }
      if (config) await this.#applyResolvedConfig(config);
    }

    // Registra o disco "authkit" no edge.js para que os templates sejam referenciados
    // como `authkit::login`, `authkit::account/tokens`, etc.
    // Resolve o diretório das views tanto em produção (provider compilado em
    // `build/providers/`, views copiadas para `build/host/views`) quanto em dev
    // (rodando de `providers/` via ts-exec; views em `build/host/views` após build
    // ou em `src/host/views` sem build).
    const candidates = [
      new URL('../host/views', import.meta.url), // prod: build/providers → build/host/views
      new URL('../build/host/views', import.meta.url), // dev: providers → build/host/views
      new URL('../src/host/views', import.meta.url), // dev sem build: providers → src/host/views
    ];
    const viewsUrl = candidates.find((u) => existsSync(fileURLToPath(u)));
    if (!viewsUrl) return; // nenhum dir de views resolvível

    try {
      const edge = await import('edge.js');
      const edgeInstance = (edge as any).default ?? edge;
      edgeInstance.mount('authkit', viewsUrl);
    } catch {
      // edge.js ausente (host headless/Inertia-only que não usa edgeRenderer) — ignora.
    }
  }

  async #resolveConfig(raw?: unknown, fresh = false): Promise<ResolvedServerConfig | null> {
    const fromSource = raw === undefined;
    if (fromSource && !fresh && this.#cachedConfig) return this.#cachedConfig;
    const value = fromSource ? this.app.config.get('authkit') : raw;
    const resolved = await resolveServerConfigValue(this.app, value);
    // Cache only successful resolutions of the config file source; a retry after boot failure
    // (`provider_boot_late_config`) still re-runs it, and `reload()` always resolves fresh.
    if (resolved && fromSource) this.#cachedConfig = resolved;
    return resolved;
  }

  /**
   * What a successful config reload updates outside the OidcService itself: the settings locks /
   * read-only keys derived from config, the MCP-clients settings source (schema location), and
   * the container bindings for the stores and metrics recorder. Boot-wired pieces (routes,
   * authHostConfig stash, extensions' `boot()`, federated channels) stay as configured at boot.
   */
  async #applyConfigReload(next: ResolvedServerConfig): Promise<void> {
    const { setLockedSettingKeys, setReadOnlySettingKeys, deriveReadOnlySettingKeys } =
      await import('../src/host/config_locks.js');
    setLockedSettingKeys(next.lockedSettingKeys ?? []);
    setReadOnlySettingKeys(deriveReadOnlySettingKeys(next));

    const { setMcpClientsSettingsSource } = await import('../src/mcp/mcp_clients.js');
    let mcpSettings: RuntimeSettings | null | undefined;
    const appRef = this.app;
    setMcpClientsSettingsSource(async () => {
      if (mcpSettings === undefined) {
        const db = await appRef.container.make('lucid.db' as any).catch(() => null);
        mcpSettings = db ? new RuntimeSettings(db, settingsLocation(next)) : null;
      }
      return mcpSettings;
    });

    try {
      const container = this.app.container;
      container.singleton('authkit.accountStore', async () => next.accountStore);
      container.singleton('authkit.patStore', async () => {
        if (!next.patStore) {
          throw new RuntimeException(
            'patStore não configurado em "config/authkit.ts" — necessário para fluxos de PAT.',
          );
        }
        return next.patStore;
      });
      const service = this.#service;
      if (service) container.singleton('authkit.metrics', async () => service.recorder);
    } catch {
      // A test double container may not expose re-binding; the service itself still switched.
    }
  }

  /**
   * Aplica o que o boot deriva do config resolvido: os locks de settings, o stash que o
   * `registerAuthHost` lê e a auto-montagem de `config.routes` (cuja falha propaga).
   */
  async #applyResolvedConfig(config: ResolvedServerConfig): Promise<void> {
    const { setLockedSettingKeys, setReadOnlySettingKeys, deriveReadOnlySettingKeys } =
      await import('../src/host/config_locks.js');
    if (config.lockedSettingKeys?.length) setLockedSettingKeys(config.lockedSettingKeys);
    // `jwks.readOnly`: `key_rotation` é da instância que escreve o keystore (lê, não grava).
    setReadOnlySettingKeys(deriveReadOnlySettingKeys(config));
    // Stash dos bits de routing p/ o registerAuthHost ler do config (dedup). Roda antes do
    // preload start/routes.ts (no boot, ou no `booted` quando o boot não conseguiu resolver).
    const { setAuthHostConfig } = await import('../src/host/auth_host_config.js');
    setAuthHostConfig({
      mountPath: config.mountPath,
      issuer: config.issuer,
      mcpResources: config.mcpClients?.allowed ? config.mcpClients.resources : [],
      social: config.social,
      rateLimit: config.rateLimit,
      adminEnabled: config.admin.enabled,
      adminApiEnabled: config.adminApi.enabled,
      // `config.sudo.methods` passa a decidir também o que é MONTADO — sem isto o host teria de
      // repetir a lista no `registerAuthHost`, e as duas divergiriam (tela oferecendo endpoint
      // que dá 404).
      sudoMethods: config.sudo?.methods,
      // Defaults estruturais de `config.routes` (o argumento ainda vence).
      routes: typeof config.routes === 'object' ? config.routes : undefined,
      lockedRouteOptions: config.lockedRouteOptions,
      consoleNeedsLoginUrl:
        config.accountSession?.acceptIdpSession === false && config.authMethods?.password === false,
      accountConsole: config.accountConsole,
      personalAgents: config.personalAgents
        ? {
            prefix: config.personalAgents.prefix,
            ...(config.personalAgents.extensions?.length
              ? { extensions: config.personalAgents.extensions }
              : {}),
          }
        : undefined,
      // API headless — repassa pro registerAuthHost montar as rotas.
      headless: config.headless
        ? {
            baseUrl: config.headless.baseUrl,
            resolveAccountId: config.headless.resolveAccountId,
          }
        : undefined,
    });

    // Login de clientes MCP: a setting `mcp_clients` é lida por request (o provider do
    // oidc-provider não tem o HttpContext), da conexão das tabelas do authkit.
    const { setMcpClientsSettingsSource } = await import('../src/mcp/mcp_clients.js');
    let mcpSettings: RuntimeSettings | null | undefined;
    setMcpClientsSettingsSource(async () => {
      if (mcpSettings === undefined) {
        const db = await this.app.container.make('lucid.db' as any).catch(() => null);
        mcpSettings = db ? new RuntimeSettings(db, settingsLocation(config)) : null;
      }
      return mcpSettings;
    });
    // Uma linha no boot do servidor quando ligou sozinho (os resources já se registraram).
    if (config.mcpClients?.allowed && this.app.getEnvironment() === 'web') {
      this.app.ready(async () => {
        const { describeMcpClientsState, mcpClientsState } = await import(
          '../src/mcp/mcp_clients.js'
        );
        const state = await mcpClientsState(config.mcpClients);
        if (!state.enabled) return;
        const logger = await this.app.container.make('logger').catch(() => null);
        logger?.info(`authkit: MCP client login ${describeMcpClientsState(state)}`);
      });
    }

    // Admin console without `admin.authorize`: open outside production, 403 in production.
    // Said once, at boot.
    if (config.admin.enabled && !config.admin.authorize) {
      const { warnAdminConsoleUnauthorized } = await import('../src/host/admin_console_warning.js');
      const logger = await this.app.container.make('logger').catch(() => null);
      warnAdminConsoleUnauthorized(logger);
    }

    // Agora dev tools over MCP: the admin console's tools join the hub `@adonis-agora/agent`
    // binds at `'agora.devTools'` (no import of the agent; nothing happens without it).
    if (config.admin.enabled) {
      const { registerAuthkitDevTools } = await import('../src/dev_tools/register.js');
      try {
        await registerAuthkitDevTools(this.app, config);
      } catch (error) {
        const logger = await this.app.container.make('logger').catch(() => null);
        logger?.warn({ err: error }, 'authkit: could not register the Agora dev tools');
      }
    }

    // `personalAgents.extensions`: o boot de cada uma (slots globais, etc.).
    for (const extension of config.personalAgents?.extensions ?? []) {
      await extension.boot?.();
    }

    // Auto-montagem das rotas (`config.routes`). Chama a MESMA função exportada que o
    // `start/routes.ts` chamaria; não há segunda implementação. "As rotas não subiram" não pode
    // degradar em silêncio: uma falha aqui propaga.
    if (config.routes) {
      const router = await this.app.container.make('router');
      const { autoMountAuthHost } = await import('../src/host/register_auth_host.js');
      autoMountAuthHost(router);
    }
  }

  register() {
    // Entrega o app BOOTADO ao singleton de `services/main` (e ao
    // `recordSubRevocation` do AdminSessionsService) para que nunca precisem
    // `import`ar uma cópia de `@adonisjs/core`/`services/app` que pode não ser a
    // que o `bin/server` bootou — dual-package hazard do core (ver
    // `services/booted_app.ts`).
    setBootedApp(this.app);

    // Account console extensions: other packages register pages here from their `boot()`. No
    // config to resolve, so `hasBinding` + `make` never boots the auth server.
    this.app.container.singleton('authkit.accountExtensions', async () =>
      accountExtensionRegistry(),
    );

    this.app.container.singleton('authkit.server', async () => {
      const config = await this.#resolveConfig();
      if (!config) {
        throw new RuntimeException(
          'Config inválido em "config/authkit.ts". Use o método defineConfig de @adonis-agora/authkit-server.',
        );
      }

      // `app.appKey` pode ser uma string crua ou um `Secret` do AdonisJS — ver
      // `resolveAppKey` para o porquê e para a mensagem de erro (agora também
      // validada EAGER no `boot()`, acima; mantida aqui para o caso raro de
      // alguém resolver `authkit.server` diretamente sem passar pelo boot do
      // provider, ex.: testes unitários do binding).
      const appKey = resolveAppKey(this.app);
      const metrics = await this.app.container.make('authkit.metrics');

      const jwksInput = config.jwksConfig;
      let jwksLoader: (() => Promise<{ keys: Record<string, any>[] }>) | undefined;
      let keystoreHead: (() => Promise<string | null>) | undefined;
      let keystoreWatch:
        | ((onChange: () => void) => Promise<(() => void | Promise<void>) | void>)
        | undefined;
      let keystoreManager: (() => Promise<KeystoreManager>) | undefined;
      if (jwksInput?.source === 'managed' && jwksInput?.store) {
        const appRef = this.app;
        const resolveVault = () =>
          resolveKeystoreVault(jwksInput.store as any, {
            makePath: (p) => appRef.makePath(p),
            container: appRef.container,
          });
        const buildManager = async () => {
          const vault = resolveVault();
          const encrypt =
            (jwksInput as any).encrypt ?? defaultEncryptForStore(jwksInput.store as any);
          // best-effort (≠ boot, que lança): se a encryption sumir em runtime, o reload
          // degrada para "sem hot-reload" (o onError do poller engole) em vez de derrubar o processo.
          return new KeystoreManager(
            vault,
            await keystoreCodec(encrypt, config.crypto, { required: false }),
            jwksInput.algorithm ?? 'RS256',
            { readOnly: jwksInput.readOnly === true },
          );
        };
        jwksLoader = async () => {
          const m = await buildManager();
          // readOnly: nunca cria — keystore sumido lança e o reload mantém as chaves atuais.
          const store = m.readOnly
            ? await m.readRequired()
            : ((await m.read()) ?? (await m.ensure()));
          return toProviderJwks(store);
        };
        keystoreHead = async () => {
          const m = await buildManager();
          return m.head();
        };
        keystoreWatch = async (onChange) => {
          const vault = resolveVault();
          return vault.watch ? vault.watch(onChange) : undefined;
        };
        keystoreManager = async () => buildManager();
      }

      const service = new OidcService(config, appKey, metrics, {
        jwksLoader,
        keystoreHead,
        keystoreWatch,
        keystoreManager,
        resolveConfig: async (input) => {
          const next = await this.#resolveConfig(input, input === undefined);
          if (!next) {
            throw new RuntimeException(
              'Config inválido em "config/authkit.ts". Use o método defineConfig de @adonis-agora/authkit-server.',
            );
          }
          return next;
        },
        createRecorder: async (next) => {
          const { createMetricsRecorder } = await import('../src/observability/metrics_service.js');
          return createMetricsRecorder(next.observability ?? {}, 'authkit-server');
        },
        onConfigReload: (next) => this.#applyConfigReload(next),
      });
      this.#service = service;
      return service;
    });

    this.app.container.singleton('authkit.metrics', async () => {
      const config = await this.#resolveConfig();
      const { createMetricsRecorder } = await import('../src/observability/metrics_service.js');
      return createMetricsRecorder(config?.observability ?? {}, 'authkit-server');
    });

    this.app.container.singleton('authkit.accountStore', async () => {
      const config = await this.#resolveConfig();
      if (!config?.accountStore) {
        throw new RuntimeException(
          'accountStore não configurado em "config/authkit.ts". Use defineConfig de @adonis-agora/authkit-server.',
        );
      }
      return config.accountStore;
    });

    this.app.container.singleton('authkit.patStore', async () => {
      const config = await this.#resolveConfig();
      if (!config?.patStore) {
        throw new RuntimeException(
          'patStore não configurado em "config/authkit.ts" — necessário para fluxos de PAT.',
        );
      }
      return config.patStore;
    });
  }

  /**
   * Gestão automática de schema: com `schema.autoManage` (default), garante
   * as tabelas do authkit no start — cria as que faltam e adiciona colunas
   * novas (aditivo). Falha de DB aqui não derruba o boot: loga warning e as
   * features degradam como sempre degradaram (capability probing).
   */
  async start() {
    try {
      const config = await this.#resolveConfig();
      if (!config?.schema?.autoManage) return;

      const db = await this.app.container.make('lucid.db' as any).catch(() => null);
      if (!db) return; // host sem @adonisjs/lucid — nada a gerenciar

      const { ensureAuthkitSchema } = await import('../src/schema/ensure.js');
      const report = await ensureAuthkitSchema(db, {
        connection: config.schema.connection,
        schema: config.schema.name,
        accountTable: config.accountStore?.accountTable,
        accountConnection: config.accountStore?.connectionName,
        tables: config.personalAgents?.extensions?.flatMap((e) => e.tables ?? []),
      });

      const logger = await this.app.container.make('logger').catch(() => null);
      if (report.created.length > 0) {
        logger?.info('authkit: created tables %s', report.created.join(', '));
      }
      for (const [table, columns] of Object.entries(report.altered)) {
        logger?.info('authkit: added columns to %s: %s', table, columns.join(', '));
      }
      if (!report.loginMethods.ensured) {
        // Sem este aviso o host não tinha como saber: a coluna não foi criada e a
        // preferência de método de login por conta fica no-op em silêncio.
        logger?.warn(
          'authkit: tabela da conta "%s" não existe — a coluna `login_methods` não foi ' +
            'garantida e a preferência de método de login por conta não vai funcionar. ' +
            'Defina `accountStore.accountTable` (ou crie a tabela) se o nome estiver errado.',
          report.loginMethods.table,
        );
      }
    } catch (error) {
      // `schema.name` que o banco não aceita (SQLite, schema que o role não pode criar):
      // derruba o boot com a mensagem — nunca segue com tabelas fora do schema pedido.
      if (error instanceof AuthkitSchemaError) throw error;
      const logger = await this.app.container.make('logger').catch(() => null);
      logger?.warn(
        { err: error },
        'authkit: schema auto-manage failed — features degrade gracefully; ' +
          'run ensureAuthkitSchema() in a migration or fix DB connectivity',
      );
    }

    await this.#startKeystoreReloadPoll();
    await this.#startKeyRotationScheduler();
  }

  /**
   * Inicia o poll de reload do keystore: a cada intervalo lê um `head` barato do
   * cofre e dispara `reloadKeys()` quando ele muda, propagando rotações feitas
   * por outro processo (`authkit:key rotate`) ou instância sem restart. Só roda
   * no ambiente `web` (evita pollers em comandos ace/testes) e só quando o
   * OidcService de fato tem um `keystoreHead` (managed + store). Fail-safe:
   * qualquer erro vira no-op (logado como warning); `unref()` impede o timer de
   * manter o processo vivo.
   */
  async #startKeystoreReloadPoll() {
    if (this.app.getEnvironment() !== 'web') return;
    const svc = await this.app.container.make('authkit.server').catch(() => null);
    if (!svc) return;

    const logger = await this.app.container.make('logger').catch(() => null);
    // 2.x: push first — when the vault can watch, rotations propagate immediately and
    // there is no idle head() GET every 60 s per instance.
    if (svc.keystoreWatch) {
      try {
        const stop = await svc.keystoreWatch(() => {
          void svc.reloadKeys().catch((err) => {
            logger?.warn({ err }, 'authkit: keystore reload falhou (fail-safe)');
          });
        });
        if (stop) {
          this.#stopKeystoreWatch = stop;
          return;
        }
      } catch (err) {
        logger?.warn({ err }, 'authkit: keystore watch indisponível — usando poll (fail-safe)');
      }
    }

    const headFn = svc.keystoreHead;
    if (!headFn) return;
    const poller = new KeystoreReloadPoller({
      head: () => headFn(),
      reload: () => svc.reloadKeys(),
      intervalMs: 60_000,
      onError: (err) => logger?.warn({ err }, 'authkit: keystore reload poll falhou (fail-safe)'),
    });
    this.#reloadPoller = poller;
    poller.start();
  }

  /**
   * Inicia o scheduler de rotação age-based (housekeeping). Só no ambiente `web` e
   * só quando o OidcService tem keystore gerenciável (rotateKeys disponível). Lê a
   * política via RuntimeSettings (construída a partir do lucid.db, sem request);
   * single-flight via @adonisjs/lock (opt-in). Fail-safe.
   */
  async #startKeyRotationScheduler() {
    if (this.app.getEnvironment() !== 'web') return;
    const svc: any = await this.app.container.make('authkit.server').catch(() => null);
    if (!(await keyRotationSchedulerApplies(svc))) return;

    const db = await this.app.container.make('lucid.db' as any).catch(() => null);
    if (!db) return; // sem Lucid → sem settings → política seria defaults(disabled); nada a agendar

    const logger = await this.app.container.make('logger').catch(() => null);

    // Resolve a connection do schema config para que RuntimeSettings use a mesma
    // conexão que o resto do authkit (mesmo padrão do expire_scan_command).
    const config = await this.#resolveConfig().catch(() => null);
    // RuntimeSettings sem request (mesmo padrão de expire_scan_command / security_notice_service).
    const settings = new RuntimeSettings(db, settingsLocation(config));

    // Com `schema.name`, a chave do lock leva o schema: duas instalações em schemas
    // diferentes do mesmo banco não disputam o mesmo lock.
    const schemaName = config?.schema?.name;
    const withLock = makeSingleFlightLock({
      key: schemaName ? `authkit:${schemaName}:keys:rotate` : 'authkit:keys:rotate',
      ttlMs: 5 * 60_000,
    });
    const scheduler = new KeyRotationScheduler({
      policy: () => resolveEffectiveKeyRotation(settings),
      ageDays: () => svc.keystoreAgeDays(),
      rotateKeys: (keep: number) => svc.rotateKeys(keep),
      withLock,
      intervalMs: 60 * 60_000, // 1h
      onError: (err) => logger?.warn({ err }, 'authkit: key rotation scheduler falhou (fail-safe)'),
    });
    scheduler.start();
  }
}
