/**
 * POST /api/onramp/webhook  Stripe endpoint for `crypto.onramp_session.updated`.
 *
 * Stripe's sandbox and live mode each have an endpoint here with its own secret;
 * the secret that verifies a delivery says which mode's key reads it back.
 *
 * The event body is only a trigger: the session is read back from Stripe before
 * anything is written, since deliveries can arrive late, twice or out of order.
 */

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { recordCavosEvent } from '@/lib/operations/events';
import { applySession, type ApplyDeps } from '@/lib/onramp/apply';
import { retrieveOnrampSession, verifyStripeSignature, type OnrampMode } from '@/lib/onramp/stripe';

export const runtime = 'nodejs';

export async function POST(request: Request) {
    const secrets = (['live', 'test'] as const)
        .map((mode) => ({ mode, secret: process.env[`STRIPE_ONRAMP_${mode.toUpperCase()}_WEBHOOK_SECRET`] }))
        .filter((s): s is { mode: OnrampMode; secret: string } => !!s.secret);
    if (secrets.length === 0) return new NextResponse('not configured', { status: 503 });

    const raw = await request.text();
    const signature = request.headers.get('stripe-signature');
    const mode = secrets.find((s) => verifyStripeSignature(raw, signature, s.secret))?.mode;
    if (!mode) return new NextResponse('invalid signature', { status: 400 });

    let event: { id?: unknown; type?: unknown; livemode?: unknown; data?: { object?: { id?: unknown } } };
    try {
        event = JSON.parse(raw);
    } catch {
        return new NextResponse('invalid body', { status: 400 });
    }
    if (event.type !== 'crypto.onramp_session.updated') return NextResponse.json({ received: true });
    const eventId = typeof event.id === 'string' ? event.id : null;
    const sessionId = typeof event.data?.object?.id === 'string' ? event.data.object.id : null;
    if (!eventId || !sessionId) return new NextResponse('invalid event', { status: 400 });
    if (event.livemode !== (mode === 'live')) return new NextResponse('mode mismatch', { status: 400 });

    const admin = createAdminClient();
    const { error: seen } = await admin.from('stripe_webhook_events').insert({ id: eventId });
    if (seen?.code === '23505') return NextResponse.json({ received: true });
    if (seen) {
        console.error('[onramp-webhook] dedupe insert failed', { event: eventId, code: seen.code });
        return new NextResponse('retry', { status: 500 });
    }

    const deps: ApplyDeps = {
        async loadRow(id) {
            const { data, error } = await admin
                .from('onramp_sessions')
                .select('id, app_id, environment_id, network, status')
                .eq('id', id)
                .maybeSingle();
            if (error) throw error;
            return data;
        },
        async updateRow(id, values) {
            const { error } = await admin.from('onramp_sessions').update(values).eq('id', id);
            if (error) throw error;
        },
        recordEvent: (input) => recordCavosEvent(input),
    };

    try {
        await applySession(deps, await retrieveOnrampSession(mode, sessionId));
    } catch (error) {
        console.error('[onramp-webhook] apply failed', {
            event: eventId,
            error: error instanceof Error ? error.message : String(error),
        });
        // Forget the event so Stripe's retry is processed.
        await admin.from('stripe_webhook_events').delete().eq('id', eventId);
        return new NextResponse('retry', { status: 500 });
    }
    return NextResponse.json({ received: true });
}
