import type { createAdminClient } from '@/lib/supabase/admin'

export interface WalletRow {
  id: string
  address: string
  network: string
  user_social_id: string
}

/**
 * The row a recovery request is about. An address is one row per network, and
 * on Solana, Stellar and EVM a user has the same address on mainnet and testnet.
 *
 * `network` says whose address it is when two users claim it on different
 * networks; older kits do not send it. Among that user's rows the one with a
 * sealed key wins, because the same key opens them all.
 */
export function pickWallet(
  rows: readonly WalletRow[],
  sealedIds: ReadonlySet<string>,
  network?: string,
): WalletRow | null {
  // A key can be recovered through its address on another chain, which is not on `network`.
  const named = rows.find((row) => row.network === network) ?? rows[0]
  if (!named) return null
  if (sealedIds.has(named.id)) return named
  return rows.find((row) => row.user_social_id === named.user_social_id && sealedIds.has(row.id)) ?? named
}

export async function findWallet(
  admin: ReturnType<typeof createAdminClient>,
  scope: { appId: string; environmentId: string; address: string; network?: string },
): Promise<WalletRow | null> {
  const { data: rows } = await admin
    .from('wallets')
    .select('id, address, network, user_social_id')
    .eq('app_id', scope.appId)
    .eq('environment_id', scope.environmentId)
    .eq('address', scope.address)
    .order('created_at', { ascending: true })
  if (!rows?.length) return null
  if (rows.length === 1) return pickWallet(rows as WalletRow[], new Set(), scope.network)
  const { data: sealed } = await admin
    .from('social_recovery_enrollments')
    .select('wallet_id')
    .in('wallet_id', rows.map((row) => row.id))
    .eq('onchain_status', 'active')
  return pickWallet(rows as WalletRow[], new Set((sealed ?? []).map((row) => row.wallet_id)), scope.network)
}
