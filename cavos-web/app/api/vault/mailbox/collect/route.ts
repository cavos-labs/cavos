import { NextResponse } from 'next/server'
import { checkRateLimit, clientIp } from '@/lib/api/rateLimit'
import { vaultOrigin } from '@/lib/oauth/vaultLogin'
import { collect, isMailboxId } from '@/lib/vault/mailbox'

/**
 * The vault frame asks for its result about once a second while the user signs
 * in, so the limit leaves room for many people behind one address.
 */
export async function POST(request: Request) {
  if (request.headers.get('origin') !== vaultOrigin()) {
    return NextResponse.json({ error: 'origin_mismatch' }, { status: 403 })
  }
  const rate = checkRateLimit(`vault-mailbox-collect:${clientIp(request)}`, 1200, 60_000)
  if (!rate.allowed) return NextResponse.json({ error: 'rate_limited' }, { status: 429 })

  const body = (await request.json().catch(() => null)) as { mailbox?: unknown } | null
  if (!isMailboxId(body?.mailbox)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }
  return NextResponse.json({ sealed: await collect(body.mailbox) }, { headers: { 'Cache-Control': 'no-store' } })
}
