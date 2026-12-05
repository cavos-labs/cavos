/**
 * Applies a Stripe onramp session to its `onramp_sessions` row and tells the
 * integrator through a Cavos event. Stripe does not order webhook deliveries,
 * so the row only ever moves forward.
 */

import { ONRAMP_NETWORKS, type OnrampSession } from './stripe';

const RANK: Record<string, number> = {
    creating: 0,
    failed: 0,
    initialized: 1,
    requires_payment: 2,
    fulfillment_processing: 3,
    fulfillment_complete: 4,
    rejected: 4,
};

const EVENT_STATUS = {
    requires_payment: 'pending',
    fulfillment_processing: 'pending',
    fulfillment_complete: 'success',
    rejected: 'failed',
} as const;

/** True when moving a row from `current` to `next` is a step forward or a refresh. */
export function advances(current: string, next: string): boolean {
    const terminal = current === 'fulfillment_complete' || current === 'rejected';
    if (terminal) return next === current;
    return (RANK[next] ?? 0) >= (RANK[current] ?? 0);
}

interface Row {
    id: string;
    app_id: string;
    environment_id: string;
    network: string;
    status: string;
}

export interface ApplyDeps {
    loadRow(id: string): Promise<Row | null>;
    updateRow(id: string, values: Record<string, unknown>): Promise<void>;
    recordEvent(input: {
        appId: string;
        environmentId: string;
        eventType: string;
        status: 'pending' | 'success' | 'failed';
        network: string;
        requestId: string;
        txReference: string | null;
        metadata: Record<string, unknown>;
    }): Promise<void>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function applySession(deps: ApplyDeps, s: OnrampSession): Promise<'applied' | 'ignored'> {
    const id = s.metadata?.cavos_onramp_id;
    if (!id || !UUID.test(id)) return 'ignored'; // not a session Cavos created

    const row = await deps.loadRow(id);
    if (!row) return 'ignored';
    // A row's network fixes its mode: a sandbox session never touches a mainnet row.
    if (s.livemode !== (ONRAMP_NETWORKS[row.network]?.mode === 'live')) return 'ignored';
    if (!advances(row.status, s.status)) return 'ignored';

    const t = s.transaction_details ?? ({} as OnrampSession['transaction_details']);
    await deps.updateRow(id, {
        stripe_session_id: s.id,
        status: s.status,
        livemode: s.livemode,
        source_amount: t.source_amount ?? null,
        source_currency: t.source_currency ?? null,
        destination_amount: t.destination_amount ?? null,
        transaction_id: t.transaction_id ?? null,
        updated_at: new Date().toISOString(),
    });

    const status = EVENT_STATUS[s.status as keyof typeof EVENT_STATUS];
    if (!status || s.status === row.status) return 'applied';
    // (request_id, event_type) is unique in cavos_events, so a retry never notifies twice.
    await deps.recordEvent({
        appId: row.app_id,
        environmentId: row.environment_id,
        eventType: `onramp.${s.status}`,
        status,
        network: row.network,
        requestId: s.id,
        txReference: t.transaction_id ?? null,
        metadata: { onramp_id: row.id, amount: t.destination_amount ?? null, currency: 'usdc' },
    });
    return 'applied';
}
