import { NextResponse } from 'next/server'
import { verifyOAuthState } from '@/lib/oauth/state'

/**
 * Sign-in that finishes in the vault.
 *
 * A provider's answer opens the user's wallet, so where it is delivered decides
 * who can. For an app with `apps.vault_login` on, a web sign-in is delivered
 * only to the Cavos vault, never to the app's own pages.
 *
 * App schemes (`myapp://`) are unaffected: the system hands those to an app.
 */

const DEFAULT_VAULT_ORIGIN = 'https://vault.cavos.xyz'

export function vaultOrigin(): string {
  return new URL(process.env.VAULT_ORIGIN || DEFAULT_VAULT_ORIGIN).origin
}

/** The one web address a vault sign-in is delivered to. Every app may use it. */
export function vaultCallbackUrl(): string {
  return `${vaultOrigin()}/vault/login/callback`
}

/** Schemes besides `web+…` that a page may register itself to handle, from the HTML standard. */
const PAGE_HANDLED_SCHEMES = new Set(
  'bitcoin ftp ftps geo im irc ircs magnet mailto matrix mms news nntp openpgp4fpr sftp sip sms smsto ssh tel urn webcal wtai xmpp'
    .split(' ')
    .map((scheme) => `${scheme}:`),
)

export function webPageCanReceive(url: URL): boolean {
  const { protocol } = url
  return protocol === 'https:' || protocol === 'http:' || protocol.startsWith('web+') || PAGE_HANDLED_SCHEMES.has(protocol)
}

/** Where the browser goes with a finished sign-in's one-time code. */
export function loginResultUrl(input: { redirectUri: string; appId: string; code: string }): string {
  const url = new URL(input.redirectUri)
  url.searchParams.set('cavos_auth_code', input.code)
  // The vault serves every app, so it has to be told whose code this is.
  if (input.redirectUri === vaultCallbackUrl()) url.searchParams.set('app_id', input.appId)
  return url.toString()
}

/**
 * Tell the vault that the provider refused, usually because the user cancelled.
 * Null for an app's own redirect, which has no way to hear it.
 */
export function vaultErrorRedirect(redirectUri: string | null | undefined): NextResponse | null {
  if (redirectUri !== vaultCallbackUrl()) return null
  // 303 turns Apple's form POST into a GET.
  return NextResponse.redirect(`${redirectUri}?login_error=1`, 303)
}

/** The redirect a signed OAuth state names, or null when the state is not ours or has expired. */
export function redirectOfState(state: string | null): string | null {
  try {
    return state ? (verifyOAuthState<{ redirect_uri?: string; issued_at?: number }>(state).redirect_uri ?? null) : null
  } catch {
    return null
  }
}
