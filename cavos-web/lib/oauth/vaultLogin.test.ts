import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.OAUTH_STATE_SECRET = 'test-secret'

import { checkRedirectAllowlist, parseCallbackUrls } from './redirects'
import { scriptJson } from './scriptJson'
import { signOAuthState } from './state'
import { loginResultUrl, redirectOfState, vaultCallbackUrl, vaultErrorRedirect } from './vaultLogin'
import { isMailboxId, isSealed, mailboxHash } from '../vault/mailbox'

const VAULT = 'https://vault.cavos.xyz/vault/login/callback'
const PAGE = 'https://app.example/callback'
const NATIVE = 'myapp://callback'
const callbackUrls = [PAGE, NATIVE]

test('an app on vault login delivers web sign-ins to the vault only', () => {
  const app = { callbackUrls, vaultLogin: true }
  assert.equal(checkRedirectAllowlist(app, VAULT, true), VAULT)
  assert.throws(() => checkRedirectAllowlist(app, PAGE, true), /signs in through the Cavos vault/)
  assert.throws(() => checkRedirectAllowlist(app, 'http://localhost:3000/', true), /signs in through the Cavos vault/)
  // A page can register itself as the handler of these.
  assert.throws(() => checkRedirectAllowlist({ ...app, callbackUrls: ['web+app://cb'] }, 'web+app://cb', true), /vault/)
})

test('a page cannot receive a sign-in through a scheme it registered itself for', () => {
  for (const url of ['web+app://cb', 'matrix://cb', 'mailto://cb']) {
    assert.throws(() => checkRedirectAllowlist({ callbackUrls: [url], vaultLogin: true }, url, true), /Cavos vault/, url)
  }
})

test('a sign-in is delivered only to a site or an app scheme, even when something else is registered', () => {
  const refused = [
    'javascript:alert(1)//', 'JavaScript://app.example/%0aalert(1)', 'data:text/html,x', 'vbscript:x', 'blob:https://app.example/1',
    'file:///etc/hosts', 'about:blank', 'view-source:https://app.example', 'myapp:callback', ' javascript:alert(1)', 'java\tscript:alert(1)',
  ]
  for (const url of refused) {
    assert.throws(() => checkRedirectAllowlist({ callbackUrls: [url], vaultLogin: false }, url, true), /Invalid redirect_uri/, url)
    assert.throws(() => parseCallbackUrls([PAGE, url]), /Invalid callback URL/, url)
  }
  const accepted = [PAGE, NATIVE, 'http://localhost:3000/', 'com.example.app:/oauth', 'exp://127.0.0.1:19000/--/cb']
  assert.deepEqual(parseCallbackUrls(accepted), accepted)
  assert.equal(parseCallbackUrls([]), null)
  assert.equal(parseCallbackUrls(null), null)
  assert.throws(() => parseCallbackUrls('https://app.example'), /list/)
})

test('a value written into a page cannot leave its script', () => {
  const value = `x</script><script>alert('1')</script>\u2028"\\`
  const literal = scriptJson(value)
  assert.doesNotMatch(literal, /[<>\u2028]/)
  assert.equal(JSON.parse(literal), value)
})

test('it still delivers to a registered app scheme, which no web page can receive', () => {
  assert.equal(checkRedirectAllowlist({ callbackUrls, vaultLogin: true }, NATIVE, true), NATIVE)
  assert.throws(() => checkRedirectAllowlist({ callbackUrls, vaultLogin: true }, 'other://callback', true))
})

test('nothing but the exact vault address counts as the vault', () => {
  const app = { callbackUrls: [], vaultLogin: true }
  for (const url of [
    `${VAULT}/`,
    `${VAULT}?next=https://evil.example`,
    'https://vault.cavos.xyz.evil.example/vault/login/callback',
    'http://vault.cavos.xyz/vault/login/callback',
    'https://vault.cavos.xyz/vault/login',
    'https://user@vault.cavos.xyz/vault/login/callback',
  ]) {
    assert.throws(() => checkRedirectAllowlist(app, url, true), /Cavos vault|Invalid redirect_uri/, url)
  }
})

test('with the setting off, registered redirects work as before and the vault is accepted too', () => {
  const app = { callbackUrls, vaultLogin: false }
  assert.equal(checkRedirectAllowlist(app, PAGE, true), PAGE)
  assert.equal(checkRedirectAllowlist(app, VAULT, true), VAULT)
  assert.throws(() => checkRedirectAllowlist(app, 'https://app.example/other', true), /not registered/)
})

test('only the vault is told which app a code belongs to', () => {
  const toVault = new URL(loginResultUrl({ redirectUri: vaultCallbackUrl(), appId: 'app-1', code: 'c' }))
  assert.equal(toVault.searchParams.get('app_id'), 'app-1')
  const toPage = new URL(loginResultUrl({ redirectUri: PAGE, appId: 'app-1', code: 'c' }))
  assert.equal(toPage.searchParams.get('app_id'), null)
  assert.equal(toPage.searchParams.get('cavos_auth_code'), 'c')
})

test('a refused sign-in returns to the vault, and never to an address the state does not sign', () => {
  const state = signOAuthState({ redirect_uri: VAULT })
  const response = vaultErrorRedirect(redirectOfState(state))
  assert.equal(response?.status, 303)
  assert.equal(response?.headers.get('location'), `${VAULT}?login_error=1`)
  assert.equal(vaultErrorRedirect(redirectOfState(signOAuthState({ redirect_uri: PAGE }))), null)
  assert.equal(redirectOfState(`${state}x`), null)
  assert.equal(redirectOfState(null), null)
})

test('mailboxes take a 256-bit id and a bounded payload, and are stored hashed', () => {
  const id = 'A'.repeat(43)
  assert.ok(isMailboxId(id))
  assert.ok(!isMailboxId('A'.repeat(42)))
  assert.ok(!isMailboxId(`${'A'.repeat(42)}/`))
  assert.ok(!isMailboxId(null))
  assert.ok(isSealed('x'.repeat(16_384)))
  assert.ok(!isSealed('x'.repeat(16_385)))
  assert.ok(!isSealed(''))
  assert.match(mailboxHash(id), /^[0-9a-f]{64}$/)
  assert.ok(!mailboxHash(id).includes(id))
})
