import type { OidcService } from '../provider/oidc_service.js';
import { AdminClientsService } from './admin_clients_service.js';
import { authkitOrigin } from './origin.js';

function hasUnsafeChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || value[i] === '\\') return true;
  }
  return false;
}

/**
 * Valida o `?redirect=` pós-definição de senha contra open redirect: aceita path
 * relativo same-origin (`/foo`, nunca `//`, `/\`, backslash ou caracteres de
 * controle) ou URL `http(s)` cuja origem coincide com o próprio host ou com
 * algum `redirect_uri` cadastrado em clients OIDC (persistidos no adapter).
 * Qualquer outro valor é descartado silenciosamente.
 */
export async function resolveSafeResetRedirect(
  raw: unknown,
  oidc: OidcService,
): Promise<string | undefined> {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return undefined;
  // Controle (TAB/LF/CR) e barra invertida são normalizados pelo parser de URL
  // do navegador: `/<TAB>/evil.com` ou `/\evil.com` viram `//evil.com`. Rejeita
  // antes de qualquer parse para não transformar path relativo em off-origin.
  if (hasUnsafeChars(trimmed)) return undefined;

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return undefined;
    // Confirma que a resolução WHATWG permanece na mesma origem (pega truques
    // como `/..//evil.com` que normalizam para um path começando em `//`).
    try {
      const base = new URL('https://same-origin.invalid');
      const resolved = new URL(trimmed, base);
      if (resolved.origin !== base.origin) return undefined;
      if (resolved.pathname.startsWith('//')) return undefined;
    } catch {
      return undefined;
    }
    return trimmed;
  }

  let target: URL;
  try {
    target = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') return undefined;

  const allowedOrigins = new Set<string>();
  const addOrigin = (uri: string) => {
    try {
      const parsed = new URL(uri);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        allowedOrigins.add(parsed.origin);
      }
    } catch {
      // ignora URI inválida ou de esquema nativo
    }
  };
  try {
    addOrigin(oidc.config.issuer);
  } catch {
    // config mínimo de teste/edge sem issuer
  }
  try {
    addOrigin(authkitOrigin(oidc.config));
  } catch {
    // idem
  }
  if (allowedOrigins.has(target.origin)) return target.toString();

  try {
    const dynamicClients = await new AdminClientsService(oidc).list();
    for (const client of dynamicClients) {
      for (const uri of client.redirectUris) addOrigin(uri);
    }
  } catch {
    // best-effort: se o adapter não listar, mantém apenas origens do issuer
  }
  return allowedOrigins.has(target.origin) ? target.toString() : undefined;
}
