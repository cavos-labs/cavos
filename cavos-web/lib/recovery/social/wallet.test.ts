import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { pickWallet, type WalletRow } from './wallet'

const row = (id: string, network: string, user = 'ana'): WalletRow => ({ id, network, user_social_id: user, address: '0xA' })

describe('pickWallet', () => {
  it('finds nothing among nothing', () => {
    assert.equal(pickWallet([], new Set()), null)
  })

  it('finds an address of another chain than the one being opened', () => {
    assert.equal(pickWallet([row('1', 'solana-mainnet')], new Set(['1']), 'evm-mainnet')?.id, '1')
  })

  it('uses the row with the sealed key, whichever network was asked for', () => {
    const rows = [row('1', 'evm-mainnet'), row('2', 'evm-testnet')]
    assert.equal(pickWallet(rows, new Set(['2']), 'evm-mainnet')?.id, '2')
    assert.equal(pickWallet(rows, new Set(['1']), 'evm-testnet')?.id, '1')
    assert.equal(pickWallet(rows, new Set(), 'evm-testnet')?.id, '2')
    assert.equal(pickWallet(rows, new Set(['1', '2']), 'evm-testnet')?.id, '2')
  })

  it('never crosses to another user who claimed the address on another network', () => {
    const rows = [row('1', 'evm-testnet', 'mallory'), row('2', 'evm-mainnet')]
    assert.equal(pickWallet(rows, new Set(['1']), 'evm-mainnet')?.id, '2')
  })

  it('takes the oldest row from a kit that sends no network', () => {
    const rows = [row('1', 'solana-devnet'), row('2', 'solana-mainnet')]
    assert.equal(pickWallet(rows, new Set())?.id, '1')
    assert.equal(pickWallet(rows, new Set(['2']))?.id, '2')
  })
})
