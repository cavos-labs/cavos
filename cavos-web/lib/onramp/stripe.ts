/**
 * Minimal client for Stripe's Crypto Onramp API.
 *
 * stripe-node (23.x) does not expose onramp sessions, so this calls the REST
 * API directly and verifies webhook signatures with node:crypto.
 * Refs: https://docs.stripe.com/api/crypto/onramp_sessions
 *       https://docs.stripe.com/webhooks/signature
 */

import { createHmac, timingSafeEqual } from 'node:crypto';

const BASE = 'https://api.stripe.com/v1/crypto/onramp_sessions';
const STRIPE_VERSION = '2026-11-18.endive';

export type StripeNetwork = 'solana' | 'stellar';
export type OnrampStatus =
    | 'initialized'
    | 'requires_payment'
    | 'fulfillment_processing'
    | 'fulfillment_complete'
    | 'rejected';

/**
 * Cavos networks the onramp serves. A live key only serves mainnets and a test
 * key only test networks: an address is the same on every cluster, so a live
 * session for a devnet wallet would deliver real USDC.
 */
export const ONRAMP_NETWORKS: Record<string, { stripe: StripeNetwork; live: boolean }> = {
    'solana-mainnet': { stripe: 'solana', live: true },
    'solana-devnet': { stripe: 'solana', live: false },
    'stellar-mainnet': { stripe: 'stellar', live: true },
    'stellar-testnet': { stripe: 'stellar', live: false },
};

export interface OnrampSession {
    id: string;
    livemode: boolean;
    status: OnrampStatus;
    redirect_url: string | null;
    metadata: Record<string, string>;
    transaction_details: {
        destination_amount: string | null;
        destination_network: string | null;
        source_amount: string | null;
        source_currency: string | null;
        /** On-chain hash, set once fulfillment completes. */
        transaction_id: string | null;
        wallet_address: string | null;
    };
}

export class OnrampError extends Error {
    constructor(
        readonly code: string,
        readonly httpStatus: number,
        message: string,
    ) {
        super(message);
        this.name = 'OnrampError';
    }
}

/** Codes Stripe says mean "do not offer the onramp to this customer". */
export const UNAVAILABLE_CODES = new Set([
    'crypto_onramp_unsupported_country',
    'crypto_onramp_unsupportable_customer',
]);

function secretKey(): string {
    const key = process.env.STRIPE_ONRAMP_SECRET_KEY;
    if (!key) throw new Error('STRIPE_ONRAMP_SECRET_KEY is not set');
    return key;
}

/** Whether the configured key is a live one; null when none is configured. */
export function isLiveKey(key = process.env.STRIPE_ONRAMP_SECRET_KEY): boolean | null {
    if (!key) return null;
    return /^(sk|rk)_live_/.test(key);
}

async function call(path: string, method: 'GET' | 'POST', form?: URLSearchParams): Promise<OnrampSession> {
    const res = await fetch(`${BASE}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${secretKey()}`,
            'Stripe-Version': STRIPE_VERSION,
            ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
        },
        body: form,
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
        const err = (json as { error?: { code?: string; message?: string } } | null)?.error;
        throw new OnrampError(err?.code ?? 'stripe_error', res.status, err?.message ?? res.statusText);
    }
    return json as OnrampSession;
}

export function onrampSessionForm(p: {
    network: StripeNetwork;
    address: string;
    customerIp: string | null;
    metadata: Record<string, string>;
}): URLSearchParams {
    const f = new URLSearchParams();
    f.set(`wallet_addresses[${p.network}]`, p.address);
    f.set('lock_wallet_address', 'true');
    // A single network and currency: the user cannot switch either.
    f.append('destination_networks[]', p.network);
    f.append('destination_currencies[]', 'usdc');
    f.set('destination_network', p.network);
    f.set('destination_currency', 'usdc');
    if (p.customerIp) f.set('customer_ip_address', p.customerIp);
    for (const [k, v] of Object.entries(p.metadata)) f.set(`metadata[${k}]`, v);
    // Never send fee_responsibility: the default, "consumer", has the buyer pay
    // the fees; "merchant" would bill them to Cavos.
    return f;
}

export function createOnrampSession(p: Parameters<typeof onrampSessionForm>[0]): Promise<OnrampSession> {
    return call('', 'POST', onrampSessionForm(p));
}

export function retrieveOnrampSession(id: string): Promise<OnrampSession> {
    if (!/^cos_[A-Za-z0-9]+$/.test(id)) {
        return Promise.reject(new OnrampError('invalid_id', 400, 'invalid onramp session id'));
    }
    return call(`/${id}`, 'GET');
}

/**
 * Verify a `Stripe-Signature` header over the raw body: HMAC-SHA256 of
 * `${t}.${body}` with the endpoint secret, any `v1` matching, and `t` within
 * `toleranceSeconds` of now.
 */
export function verifyStripeSignature(
    rawBody: string,
    header: string | null,
    secret: string,
    nowSeconds = Math.floor(Date.now() / 1000),
    toleranceSeconds = 300,
): boolean {
    if (!header || !secret) return false;
    let timestamp: number | null = null;
    const signatures: string[] = [];
    for (const part of header.split(',')) {
        const eq = part.indexOf('=');
        if (eq < 0) continue;
        const key = part.slice(0, eq).trim();
        const value = part.slice(eq + 1).trim();
        if (key === 't' && /^\d+$/.test(value)) timestamp = Number(value);
        else if (key === 'v1' && /^[0-9a-f]{64}$/.test(value)) signatures.push(value);
    }
    if (timestamp === null || signatures.length === 0) return false;
    if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;
    const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest();
    return signatures.some((sig) => timingSafeEqual(Buffer.from(sig, 'hex'), expected));
}
