import { keccak_256 } from '@noble/hashes/sha3';

/** The EIP-55 form of an EVM address, or null when it is not one. Case is ignored on input. */
export function checksumAddress(address: string): string | null {
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return null;
    const lower = address.slice(2).toLowerCase();
    const digest = Buffer.from(keccak_256(new TextEncoder().encode(lower))).toString('hex');
    return `0x${[...lower].map((char, i) => (parseInt(digest[i], 16) >= 8 ? char.toUpperCase() : char)).join('')}`;
}

/**
 * Whether a registry address is written the one way the kit writes it. One form
 * per account keeps `UNIQUE (address, network)` meaning what it says.
 */
export function isCanonicalEvmAddress(address: unknown): address is string {
    return typeof address === 'string' && checksumAddress(address) === address;
}

/** The registry's EVM networks: an account is one row for every mainnet and one for every testnet. */
export const EVM_NETWORKS: readonly string[] = ['evm-mainnet', 'evm-testnet'];
