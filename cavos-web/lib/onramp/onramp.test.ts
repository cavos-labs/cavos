import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { embeddableOrigin, ONRAMP_NETWORKS, onrampKey, onrampPageUrl, onrampSessionForm, retrieveOnrampSession, verifyStripeSignature, type OnrampSession } from './stripe';
import { advances, applySession, type ApplyDeps } from './apply';

const SECRET = 'whsec_test_secret';

function sign(body: string, t: number, secret = SECRET) {
    return createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
}

describe('verifyStripeSignature', () => {
    const body = '{"id":"evt_1"}';
    const now = 1_800_000_000;

    it('accepts a valid signature', () => {
        assert.equal(verifyStripeSignature(body, `t=${now},v1=${sign(body, now)}`, SECRET, now), true);
    });

    it('accepts when any v1 matches (secret rotation)', () => {
        const header = `t=${now},v1=${sign(body, now, 'whsec_old')},v1=${sign(body, now)}`;
        assert.equal(verifyStripeSignature(body, header, SECRET, now), true);
    });

    it('rejects a tampered body', () => {
        assert.equal(verifyStripeSignature(body + ' ', `t=${now},v1=${sign(body, now)}`, SECRET, now), false);
    });

    it('rejects another secret', () => {
        assert.equal(verifyStripeSignature(body, `t=${now},v1=${sign(body, now, 'whsec_x')}`, SECRET, now), false);
    });

    it('rejects a stale timestamp', () => {
        const t = now - 301;
        assert.equal(verifyStripeSignature(body, `t=${t},v1=${sign(body, t)}`, SECRET, now), false);
    });

    it('rejects missing or malformed headers', () => {
        assert.equal(verifyStripeSignature(body, null, SECRET, now), false);
        assert.equal(verifyStripeSignature(body, `v1=${sign(body, now)}`, SECRET, now), false);
        assert.equal(verifyStripeSignature(body, `t=${now},v0=${sign(body, now)}`, SECRET, now), false);
        assert.equal(verifyStripeSignature(body, `t=${now},v1=zz`, SECRET, now), false);
    });
});

describe('onrampSessionForm', () => {
    const form = onrampSessionForm({
        network: 'solana',
        address: 'Addr1',
        customerIp: '8.8.8.8',
        metadata: { cavos_onramp_id: 'x' },
    });

    it('locks the wallet, network and currency', () => {
        assert.equal(form.get('wallet_addresses[solana]'), 'Addr1');
        assert.equal(form.get('lock_wallet_address'), 'true');
        assert.deepEqual(form.getAll('destination_networks[]'), ['solana']);
        assert.deepEqual(form.getAll('destination_currencies[]'), ['usdc']);
        assert.equal(form.get('metadata[cavos_onramp_id]'), 'x');
    });

    it('never makes Cavos pay the fees', () => {
        assert.equal(form.has('fee_responsibility'), false);
    });
});

describe('modes', () => {
    it('runs test networks on the sandbox and mainnets live', () => {
        assert.equal(ONRAMP_NETWORKS['solana-devnet'].mode, 'test');
        assert.equal(ONRAMP_NETWORKS['stellar-testnet'].mode, 'test');
        assert.equal(ONRAMP_NETWORKS['solana-mainnet'].mode, 'live');
        assert.equal(ONRAMP_NETWORKS['stellar-mainnet'].mode, 'live');
    });

    it('reads each mode its own keys', () => {
        const env = {
            STRIPE_ONRAMP_TEST_SECRET_KEY: 'sk_test_a',
            STRIPE_ONRAMP_TEST_PUBLISHABLE_KEY: 'pk_test_a',
            STRIPE_ONRAMP_LIVE_SECRET_KEY: 'rk_live_b',
            STRIPE_ONRAMP_LIVE_PUBLISHABLE_KEY: 'pk_live_b',
        };
        assert.equal(onrampKey('secret', 'test', env), 'sk_test_a');
        assert.equal(onrampKey('publishable', 'test', env), 'pk_test_a');
        assert.equal(onrampKey('secret', 'live', env), 'rk_live_b');
        assert.equal(onrampKey('publishable', 'live', env), 'pk_live_b');
    });

    it('refuses a key filed under the other mode', () => {
        const env = { STRIPE_ONRAMP_TEST_SECRET_KEY: 'sk_live_x', STRIPE_ONRAMP_LIVE_PUBLISHABLE_KEY: 'pk_test_x' };
        assert.equal(onrampKey('secret', 'test', env), null);
        assert.equal(onrampKey('publishable', 'live', env), null);
        assert.equal(onrampKey('secret', 'live', env), null);
    });
});

describe('embeddableOrigin', () => {
    const env = { STRIPE_ONRAMP_EMBED_HOSTS: 'app.example.com, Shop.Example.org' };

    it('embeds on localhost and on listed https hosts', () => {
        assert.equal(embeddableOrigin('http://localhost:3000', env), true);
        assert.equal(embeddableOrigin('https://app.example.com', env), true);
        assert.equal(embeddableOrigin('https://shop.example.org', env), true);
    });

    it('does not embed elsewhere', () => {
        assert.equal(embeddableOrigin('https://example.com', env), false);
        assert.equal(embeddableOrigin('https://evil-app.example.com', env), false);
        assert.equal(embeddableOrigin('http://app.example.com', env), false);
        assert.equal(embeddableOrigin('http://127.0.0.1:3000', env), false);
        assert.equal(embeddableOrigin(null, env), false);
        assert.equal(embeddableOrigin('null', env), false);
        assert.equal(embeddableOrigin('https://app.example.com', {}), false);
    });
});

describe('onrampPageUrl', () => {
    it('is /onramp on the host the request reached', () => {
        assert.equal(onrampPageUrl('https://cavos.xyz/api/onramp/session'), 'https://cavos.xyz/onramp');
        assert.equal(onrampPageUrl('http://localhost:3003/api/onramp/session?x=1'), 'http://localhost:3003/onramp');
    });
});

describe('retrieveOnrampSession', () => {
    it('refuses ids that are not onramp session ids', async () => {
        await assert.rejects(retrieveOnrampSession('test', '../customers'), { code: 'invalid_id' });
    });
});

describe('advances', () => {
    it('moves forward and never back', () => {
        assert.equal(advances('creating', 'initialized'), true);
        assert.equal(advances('requires_payment', 'fulfillment_complete'), true);
        assert.equal(advances('fulfillment_processing', 'requires_payment'), false);
        assert.equal(advances('failed', 'initialized'), true);
    });

    it('keeps terminal states', () => {
        assert.equal(advances('fulfillment_complete', 'rejected'), false);
        assert.equal(advances('rejected', 'fulfillment_complete'), false);
        assert.equal(advances('fulfillment_complete', 'fulfillment_complete'), true);
    });
});

describe('applySession', () => {
    const ROW_ID = '6f1c2a4e-1b2c-4d5e-8f90-123456789abc';

    function session(status: OnrampSession['status'], extra: Partial<OnrampSession['transaction_details']> = {}): OnrampSession {
        return {
            id: 'cos_123',
            livemode: false,
            status,
            client_secret: 'cos_123_secret_x',
            redirect_url: null,
            metadata: { cavos_onramp_id: ROW_ID },
            transaction_details: {
                destination_amount: '10.00',
                destination_network: 'solana',
                source_amount: '10.50',
                source_currency: 'usd',
                transaction_id: null,
                wallet_address: 'Addr1',
                ...extra,
            },
        };
    }

    function deps(status: string) {
        const updates: Record<string, unknown>[] = [];
        const events: Parameters<ApplyDeps['recordEvent']>[0][] = [];
        const d: ApplyDeps = {
            loadRow: async (id) =>
                id === ROW_ID
                    ? { id, app_id: 'app', environment_id: 'env', network: 'solana-devnet', status }
                    : null,
            updateRow: async (_id, values) => void updates.push(values),
            recordEvent: async (input) => void events.push(input),
        };
        return { d, updates, events };
    }

    it('records completion with the transaction hash', async () => {
        const { d, updates, events } = deps('fulfillment_processing');
        const result = await applySession(d, session('fulfillment_complete', { transaction_id: '5sig' }));
        assert.equal(result, 'applied');
        assert.equal(updates[0].status, 'fulfillment_complete');
        assert.equal(updates[0].transaction_id, '5sig');
        assert.equal(events[0].eventType, 'onramp.fulfillment_complete');
        assert.equal(events[0].status, 'success');
        assert.equal(events[0].txReference, '5sig');
        assert.equal(events[0].requestId, 'cos_123');
    });

    it('ignores a late, older status', async () => {
        const { d, updates, events } = deps('fulfillment_complete');
        assert.equal(await applySession(d, session('requires_payment')), 'ignored');
        assert.equal(updates.length, 0);
        assert.equal(events.length, 0);
    });

    it('refreshes the row without a second event for the same status', async () => {
        const { d, updates, events } = deps('requires_payment');
        assert.equal(await applySession(d, session('requires_payment')), 'applied');
        assert.equal(updates.length, 1);
        assert.equal(events.length, 0);
    });

    it('sends no event for initialized', async () => {
        const { d, events } = deps('creating');
        await applySession(d, session('initialized'));
        assert.equal(events.length, 0);
    });

    it('ignores a live session for a test-network row', async () => {
        const { d, updates, events } = deps('initialized');
        assert.equal(await applySession(d, { ...session('fulfillment_complete'), livemode: true }), 'ignored');
        assert.equal(updates.length, 0);
        assert.equal(events.length, 0);
    });

    it('ignores sessions Cavos did not create', async () => {
        const { d, updates } = deps('creating');
        const foreign = { ...session('fulfillment_complete'), metadata: {} };
        assert.equal(await applySession(d, foreign), 'ignored');
        const bogus = { ...session('fulfillment_complete'), metadata: { cavos_onramp_id: 'not-a-uuid' } };
        assert.equal(await applySession(d, bogus), 'ignored');
        assert.equal(updates.length, 0);
    });
});
