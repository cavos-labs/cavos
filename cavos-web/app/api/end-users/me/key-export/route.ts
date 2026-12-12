/**
 * POST /api/end-users/me/key-export  Record that the user is about to see their private key.
 *
 * The key never reaches Cavos: the device derives it. The kit shows it only
 * after this succeeds, so this is where an export is allowed: the sign-in must
 * be recent, and the proof signed by the wallet's own key. Apps learn of it
 * through the `user.key_exported` event.
 */

import { NextResponse, after } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ApiLogger } from '@/lib/api/logger';
import { ApiMiddleware } from '@/lib/api/middleware';
import { ApiResponse } from '@/lib/api/response';
import { checkRateLimit, clientIp } from '@/lib/api/rateLimit';
import { readConsentChallenge, verifyConsentProof, type ConsentProof } from '@/lib/endUsers/consent';
import { authorizeEndUser, recoveryState, signedInRecently } from '@/lib/endUsers/session';
import { recordCavosEvent } from '@/lib/operations/events';

export async function POST(request: Request) {
    const logger = ApiLogger.createRequestLogger('/api/end-users/me/key-export', 'POST');
    try {
        const rl = checkRateLimit(`end-user-key-export:${clientIp(request)}`, 5, 60_000);
        if (!rl.allowed) {
            return ApiResponse.error('rate_limited', 429);
        }
        const body = await ApiMiddleware.parseBody<Record<string, unknown>>(request);
        if (!body) return ApiResponse.badRequest('Invalid request body');
        const { challenge, proof } = body;
        if (typeof challenge !== 'string' || !proof) {
            return ApiResponse.badRequest('Missing required fields', { required: ['challenge', 'proof'] });
        }
        const owner = await authorizeEndUser(request, logger, body);
        if (owner instanceof NextResponse) return owner;
        if (!signedInRecently(owner.user)) return ApiResponse.error('fresh_sign_in_required', 403);

        try {
            readConsentChallenge(challenge, {
                appId: owner.appId,
                environmentId: owner.environmentId,
                sub: owner.sub,
                action: 'export_key',
                state: await recoveryState(owner),
            });
        } catch {
            return ApiResponse.error('invalid_consent', 403);
        }

        const { data: wallets, error } = await createAdminClient()
            .from('wallets')
            .select('network, address')
            .eq('app_id', owner.appId)
            .eq('environment_id', owner.environmentId)
            .eq('user_social_id', owner.sub);
        if (error) {
            logger.error('Database error', error);
            return ApiResponse.serverError('Failed to record the export');
        }
        if (!wallets?.length) return ApiResponse.notFound('wallet_not_found');
        if (!verifyConsentProof(proof, challenge, wallets)) {
            return ApiResponse.error('invalid_consent', 403);
        }

        after(() =>
            recordCavosEvent({
                appId: owner.appId,
                environmentId: owner.environmentId,
                eventType: 'user.key_exported',
                status: 'success',
                severity: 'warning',
                requestId: logger.requestId,
                metadata: { user_social_id: owner.sub, chain: (proof as ConsentProof).chain },
                expiresAt: new Date(),
            }),
        );
        logger.complete(true);
        return ApiResponse.success({ recorded: true });
    } catch (error) {
        logger.error('Unexpected error', error);
        return ApiResponse.serverError();
    }
}

export async function OPTIONS() {
    return ApiResponse.options();
}
