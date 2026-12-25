import { createAdminClient } from '@/lib/supabase/admin';
import { webPageCanReceive, vaultCallbackUrl } from '@/lib/oauth/vaultLogin';

/** Schemes a browser runs or opens itself, instead of handing them to a site or an app. */
const BROWSER_SCHEMES = new Set([
  'about:', 'blob:', 'chrome:', 'data:', 'file:', 'filesystem:', 'intent:', 'javascript:', 'resource:', 'vbscript:', 'view-source:',
]);

/** A web address or an app's own scheme (`myapp://…`, `com.example.app:/…`). Throws on anything else. */
export function parseRedirect(redirectUri: string): URL {
  let parsed: URL;
  try { parsed = new URL(redirectUri); }
  catch { throw new Error('Invalid redirect_uri'); }
  if (parsed.username || parsed.password || parsed.hash) throw new Error('Invalid redirect_uri');
  if (BROWSER_SCHEMES.has(parsed.protocol) || !/^[a-z][a-z0-9+.-]*:\//i.test(redirectUri)) {
    throw new Error('Invalid redirect_uri');
  }
  return parsed;
}

/** The callback URLs a developer saves for an app. Throws with the first one no sign-in could use. */
export function parseCallbackUrls(raw: unknown): string[] | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (!Array.isArray(raw)) throw new Error('callback_urls must be a list');
  for (const url of raw) {
    try { parseRedirect(url); }
    catch { throw new Error(`Invalid callback URL: ${String(url).slice(0, 200)}`); }
  }
  return raw.length ? raw : null;
}

/**
 * OAuth redirect validation for web, universal links and app schemes.
 *
 * Backward-compatible posture: the exact-match callback allowlist is **opt-in**.
 * - No `app_id` (older SDK clients) → basic URL sanity only, as before app_id
 *   was threaded through the flow.
 * - `app_id` present but the app has no `callback_urls` configured → allowed.
 * - `app_id` present and `callback_urls` configured → enforce exact match.
 *
 * This lets apps that register callbacks in the console lock the flow down,
 * without breaking every app that hasn't (all of them, today).
 */
export async function validateAppRedirect(
  appId: string | null | undefined,
  redirectUri: string | null,
  requireRegistered = false,
): Promise<string> {
  if (!redirectUri) throw new Error('Missing redirect_uri');
  parseRedirect(redirectUri);
  // No app to scope against → sanity-checked URL is enough (pre-app_id behavior).
  if (!appId) {
    if (requireRegistered) throw new Error('Missing app_id');
    return redirectUri;
  }

  const { data: app, error } = await createAdminClient()
    .from('apps')
    .select('callback_urls,vault_login,is_active')
    .eq('id', appId)
    .single();
  if (error || !app?.is_active) throw new Error('Invalid app_id');
  return checkRedirectAllowlist(
    { callbackUrls: app.callback_urls ?? [], vaultLogin: app.vault_login === true },
    redirectUri,
    requireRegistered,
  );
}

/**
 * The allowlist half of `validateAppRedirect`, for a caller that already holds
 * the app's row and should not read it a second time.
 */
export function checkRedirectAllowlist(
  app: { callbackUrls: string[]; vaultLogin: boolean },
  redirectUri: string,
  requireRegistered = false,
): string {
  const parsed = parseRedirect(redirectUri);
  if (redirectUri === vaultCallbackUrl()) return redirectUri;
  if (app.vaultLogin && webPageCanReceive(parsed)) {
    throw new Error('This app signs in through the Cavos vault. Upgrade @cavos/kit.');
  }
  const allowlist = app.callbackUrls;
  // Only enforce when the app has actually registered callbacks.
  if ((requireRegistered && allowlist.length === 0) || (allowlist.length > 0 && !allowlist.includes(redirectUri))) {
    throw new Error('redirect_uri is not registered for this app');
  }
  return redirectUri;
}
