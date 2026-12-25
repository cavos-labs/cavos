import { createHash } from 'crypto'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * One sign-in result, from the vault's sign-in window to the vault frame that
 * asked for it. The mailbox id is 256 random bits known only to those two, and
 * the content is encrypted to the frame's key, so this side can lose a result
 * but not read or forge one.
 */

const TTL_MS = 2 * 60_000
const MAX_SEALED_LENGTH = 16_384
const MAILBOX_ID = /^[A-Za-z0-9_-]{43}$/

export function isMailboxId(value: unknown): value is string {
  return typeof value === 'string' && MAILBOX_ID.test(value)
}

export function isSealed(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_SEALED_LENGTH
}

/** Stored hashed, so reading the table does not give the right to collect. */
export function mailboxHash(id: string): string {
  return createHash('sha256').update(id, 'utf8').digest('hex')
}

/** Store a result. False when the mailbox was already used. */
export async function deposit(id: string, sealed: string): Promise<boolean> {
  const { error } = await createAdminClient().from('vault_login_mailbox').insert({
    mailbox_hash: mailboxHash(id),
    sealed,
    expires_at: new Date(Date.now() + TTL_MS).toISOString(),
  })
  if (error?.code === '23505') return false
  if (error) throw new Error(`Could not store the sign-in result: ${error.message}`)
  return true
}

/** Take a result, deleting it. Null when there is none yet. */
export async function collect(id: string): Promise<string | null> {
  const { data, error } = await createAdminClient()
    .from('vault_login_mailbox')
    .delete()
    .eq('mailbox_hash', mailboxHash(id))
    .gt('expires_at', new Date().toISOString())
    .select('sealed')
    .maybeSingle()
  if (error) throw new Error(`Could not read the sign-in result: ${error.message}`)
  return data?.sealed ?? null
}
