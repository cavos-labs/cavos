/**
 * POST /api/onramp/session  Start a card purchase of USDC into the caller's wallet.
 *
 * Body: { app_id, environment?, network }. Auth: Authorization: Bearer <id_token>,
 * as for /api/wallets. The destination is the caller's registered wallet, never
 * an address from the request. Stripe is merchant of record and the buyer pays
 * its fees.
 *
 * The app's environment picks the mode: development runs on Stripe's sandbox
 * (devnet and testnet only), production moves real money (mainnets only).
 *
 * Returns what Stripe's embedded widget needs (the session's client secret and
 * the publishable key of its mode), plus the hosted page URL for clients that
 * cannot embed it.
 */

import { NextResponse } from 'next/server';
import { ApiLogger } from '@/lib/api/logger';
import { ApiMiddleware } from '@/lib/api/middleware';
import { ApiResponse } from '@/lib/api/response';
import { checkRateLimit, clientIp } from '@/lib/api/rateLimit';
import { authorizeEndUser } from '@/lib/endUsers/session';
import { createAdminClient } from '@/lib/supabase/admin';
import {
    createOnrampSession,
    modeForEnvironment,
    onrampKey,
    ONRAMP_NETWORKS,
    OnrampError,
    UNAVAILABLE_CODES,
} from '@/lib/onramp/stripe';

export async function POST(request: Request) {
    const logger = ApiLogger.createRequestLogger('/api/onramp/session', 'POST');
    try {
        const ip = clientIp(request);
        const rl = checkRateLimit(`onramp-session:${ip}`, 10, 60_000);
        if (!rl.allowed) return ApiResponse.error('rate_limited', 429);

        const body = await ApiMiddleware.parseBody<Record<string, unknown>>(request);
        if (!body) return ApiResponse.badRequest('Invalid request body');

        const network = typeof body.network === 'string' ? body.network.toLowerCase() : '';
        const target = ONRAMP_NETWORKS[network];
        if (!target) {
            return ApiResponse.badRequest('Unsupported network', { supported: Object.keys(ONRAMP_NETWORKS) });
        }

        const owner = await authorizeEndUser(request, logger, body);
        if (owner instanceof NextResponse) return owner;

        const mode = modeForEnvironment(owner.environmentKind);
        if (mode !== target.mode) return ApiResponse.error('onramp_network_unavailable', 422);
        const publishableKey = onrampKey('publishable', mode);
        if (!onrampKey('secret', mode) || !publishableKey) {
            logger.error('Stripe onramp keys missing', { mode });
            return ApiResponse.error('onramp_unavailable', 503);
        }

        const admin = createAdminClient();
        const { data: app, error: appError } = await admin
            .from('apps')
            .select('onramp_enabled')
            .eq('id', owner.appId)
            .single();
        if (appError || !app) {
            logger.error('Database error', appError);
            return ApiResponse.serverError('Failed to start onramp');
        }
        // The sandbox moves no real money, so every app may try it; live
        // purchases need Cavos to enable the app.
        if (mode === 'live' && !app.onramp_enabled) return ApiResponse.error('onramp_disabled', 403);

        const { data: wallet, error: walletError } = await admin
            .from('wallets')
            .select('address')
            .eq('app_id', owner.appId)
            .eq('environment_id', owner.environmentId)
            .eq('user_social_id', owner.sub)
            .eq('network', network)
            .maybeSingle();
        if (walletError) {
            logger.error('Database error', walletError);
            return ApiResponse.serverError('Failed to start onramp');
        }
        if (!wallet?.address) return ApiResponse.notFound('no_wallet');

        const { data: row, error: insertError } = await admin
            .from('onramp_sessions')
            .insert({
                app_id: owner.appId,
                environment_id: owner.environmentId,
                user_social_id: owner.sub,
                network,
                wallet_address: wallet.address,
            })
            .select('id')
            .single();
        if (insertError || !row) {
            logger.error('Database error', insertError);
            return ApiResponse.serverError('Failed to start onramp');
        }

        let session;
        try {
            session = await createOnrampSession(mode, {
                network: target.stripe,
                address: wallet.address,
                customerIp: ip === 'unknown' ? null : ip,
                // The user's id stays in Cavos: Stripe gets only opaque ids.
                metadata: {
                    cavos_onramp_id: row.id,
                    app_id: owner.appId,
                    environment_id: owner.environmentId,
                },
            });
        } catch (error) {
            await admin
                .from('onramp_sessions')
                .update({ status: 'failed', updated_at: new Date().toISOString() })
                .eq('id', row.id);
            if (error instanceof OnrampError && UNAVAILABLE_CODES.has(error.code)) {
                return ApiResponse.error('onramp_unavailable', 422);
            }
            logger.error(
                'Stripe onramp session failed',
                error instanceof OnrampError ? { code: error.code, status: error.httpStatus } : error,
            );
            return ApiResponse.error('onramp_unavailable', 502);
        }

        if (!session.client_secret || session.livemode !== (mode === 'live')) {
            logger.error('Unexpected Stripe onramp session', { session: session.id, livemode: session.livemode });
            await admin
                .from('onramp_sessions')
                .update({ status: 'failed', updated_at: new Date().toISOString() })
                .eq('id', row.id);
            return ApiResponse.error('onramp_unavailable', 502);
        }

        const now = new Date().toISOString();
        await admin
            .from('onramp_sessions')
            .update({ stripe_session_id: session.id, livemode: session.livemode, updated_at: now })
            .eq('id', row.id);
        // A webhook may already have moved the row on; only a fresh row takes this status.
        await admin
            .from('onramp_sessions')
            .update({ status: session.status, updated_at: now })
            .eq('id', row.id)
            .eq('status', 'creating');

        logger.complete(true);
        // The client secret and URL open this session for anyone who holds
        // them: return them, never log them.
        return ApiResponse.success({
            onramp_id: row.id,
            mode,
            client_secret: session.client_secret,
            publishable_key: publishableKey,
            url: session.redirect_url,
        });
    } catch (error) {
        logger.error('Unexpected error', error);
        return ApiResponse.serverError();
    }
}

export async function OPTIONS() {
    return ApiResponse.options();
}
