import { ACCOUNT_EXPORT_TIMEOUT_MS } from '@adonis-agora/authkit-core';
import type { AuthAccount } from '../accounts/account_store.js';
import type { ResolvedServerConfig } from '../define_config.js';
import { resolveAccountRoles } from '../host/account_roles.js';
import type { AccountExtension, AccountExtensionContext } from './extension.js';
import { accountExtensionRegistry } from './mount.js';
import { accountExportState } from './runtime.js';

/** What one package (in this app, or in one behind this IdP) keeps about the account. */
export interface AccountExportExtension {
  id: string;
  /** Client id of the app it is in; `null` for this one. */
  app: string | null;
  data: unknown;
}

export interface AccountExportExtensions {
  extensions: AccountExportExtension[];
  /** Who has data that is NOT here, because it could not be read: ask again later. */
  incomplete: Array<{ id: string | null; app: string | null }>;
}

/**
 * Asks every account extension for what it keeps about `account`. One that fails or takes too long
 * is named in `incomplete`: a person must be able to tell a full export from a partial one.
 */
export async function collectExtensionData(
  account: AuthAccount,
  cfg: Pick<ResolvedServerConfig, 'accountConsole'> & { locale?: string },
  options: { make: (binding: string) => Promise<any>; log?: (message: string) => void },
): Promise<AccountExportExtensions> {
  const log = options.log ?? ((message: string) => console.error(message));
  const { registry, remote } = accountExportState();
  const out: AccountExportExtensions = { extensions: [], incomplete: [] };

  const targets: Array<{ app: string | null; extension: AccountExtension }> = [];
  // Without the console mounted (a worker), the extensions of this app are still registered.
  for (const extension of (registry ?? accountExtensionRegistry()).extensions())
    targets.push({ app: null, extension });
  if (remote) {
    for (const source of await remote.sources()) {
      if (!source.reached) out.incomplete.push({ id: null, app: source.clientId });
      for (const extension of source.extensions) {
        targets.push({ app: source.clientId, extension });
      }
    }
  } else {
    // This process never mounted the console (a worker), so it cannot reach them.
    for (const source of cfg.accountConsole?.remote ?? []) {
      out.incomplete.push({ id: null, app: source.clientId });
    }
  }

  const person: AccountExtensionContext['account'] = {
    id: account.id,
    email: account.email,
    name: account.name ?? null,
    roles: await resolveAccountRoles(cfg as ResolvedServerConfig, account),
  };
  const subject = cfg.accountConsole?.subject
    ? await cfg.accountConsole.subject(person, { activeOrg: null, tenant: null })
    : { type: 'User', id: account.id };
  const ctx: AccountExtensionContext = {
    account: person,
    activeOrg: null,
    tenant: null,
    subject,
    impersonatedBy: null,
    locale: cfg.locale ?? 'en',
    query: {},
    url: () => '/',
    make: options.make,
    now: () => new Date(),
  };

  await Promise.all(
    targets.map(async ({ app, extension }) => {
      // Also of an extension whose pages the app turned off: what it keeps is still kept.
      if (!extension.exportData) return;
      try {
        const data = await within(extension.exportData(ctx), ACCOUNT_EXPORT_TIMEOUT_MS);
        if (data !== null && data !== undefined) {
          out.extensions.push({ id: extension.id, app, data });
        }
      } catch (error) {
        log(
          `authkit: account export of "${extension.id}"${app ? ` in "${app}"` : ''} failed: ${String(error)}`,
        );
        out.incomplete.push({ id: extension.id, app });
      }
    }),
  );
  const key = (entry: { id: string | null; app: string | null }) => `${entry.app}:${entry.id}`;
  out.extensions.sort((a, b) => key(a).localeCompare(key(b)));
  out.incomplete.sort((a, b) => key(a).localeCompare(key(b)));
  return out;
}

async function within<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
