import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp } from '@/lib/api/rateLimit'
import { vaultOrigin } from '@/lib/oauth/vaultLogin'
import { deposit, isMailboxId, isSealed } from '@/lib/vault/mailbox'

/** The vault's sign-in window leaves its encrypted result here. */
export async function POST(request: Request) {
  if (request.headers.get('origin') !== vaultOrigin()) {
    return NextResponse.json({ error: 'origin_mismatch' }, { status: 403 })
  }
  const rate = checkRateLimit(`vault-mailbox:${clientIp(request)}`, 60, 60_000)
  if (!rate.allowed) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  const body = (await request.json().catch(() => null)) as { mailbox?: unknown; sealed?: unknown } | null
  if (!isMailboxId(body?.mailbox) || !isSealed(body?.sealed)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
  if (!(await deposit(body.mailbox, body.sealed))) {
    return NextResponse.json({ error: 'mailbox_used' }, { status: 409 })
  }
  return NextResponse.json({ status: 'stored' })
}
