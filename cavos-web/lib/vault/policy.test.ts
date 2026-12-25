import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_VAULT_POLICY, parseVaultPolicy } from './policy'

const limit = (chain: string, asset: string) => ({ chain, asset, perTx: '1', perDay: '2' })
const policy = (...limits: object[]) => ({ overLimit: 'ask', limits })

describe('parseVaultPolicy', () => {
  it('accepts its own defaults, where chains share asset names', () => {
    assert.deepEqual(parseVaultPolicy(DEFAULT_VAULT_POLICY), DEFAULT_VAULT_POLICY)
  })

  it('refuses the same asset twice on one chain only', () => {
    assert.doesNotThrow(() => parseVaultPolicy(policy(limit('evm', 'USDC'), limit('starknet', 'USDC'))))
    assert.throws(() => parseVaultPolicy(policy(limit('evm', 'USDC'), limit('evm', ' USDC '))), /listed twice/)
  })

  it('refuses EVM assets the vault does not know, and unknown chains', () => {
    assert.throws(() => parseVaultPolicy(policy(limit('evm', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'))), /is not USDC or/)
    assert.throws(() => parseVaultPolicy(policy(limit('bitcoin', 'BTC'))), /chain must be/)
  })
})
