/**
 * POST /api/wallets
 * Save or update a wallet
 * 
 * GET /api/wallets
 * Retrieve a wallet
 */

import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse, after } from 'next/server';
import { ApiLogger } from '@/lib/api/logger';
import { ApiResponse } from '@/lib/api/response';
import { ApiValidator } from '@/lib/api/validation';
import { ApiMiddleware } from '@/lib/api/middleware';
import { checkRateLimit, clientIp } from '@/lib/api/rateLimit';
import { canCreateWallet, resolveOrgForApp } from '@/lib/billing/limits';
import { shouldBlock } from '@/lib/billing/enforce';
import type { WalletSaveRequest } from '@/lib/api/types';
import { recordCavosEvent } from '@/lib/operations/events';
import { isUserOfApp } from '@/lib/api/verifyUserToken';
import { verifyTokenForApp } from '@/lib/identity/external';
import { insertWalletRow } from '@/lib/api/walletRow';
import { EVM_NETWORKS, isCanonicalEvmAddress } from '@/lib/evm/address';
import { StrKey } from '@stellar/stellar-sdk';
import { PublicKey } from '@solana/web3.js';

/**
 * Native wallets (classic Stellar G, on-curve Solana, EVM accounts) are
 * self-custodial. They omit `encrypted_pk_blob`: the spend key is derived on
 * the device. Off-curve rows still need `devices` or a blob.
 */
function isNativeAccount(network: unknown, address: unknown): boolean {
    if (typeof network !== 'string' || typeof address !== 'string') return false;
    if (network.startsWith('stellar-')) return StrKey.isValidEd25519PublicKey(address);
    if (EVM_NETWORKS.includes(network)) return isCanonicalEvmAddress(address);
    if (!network.startsWith('solana-')) return false;
    try {
        return PublicKey.isOnCurve(new PublicKey(address).toBytes());
    } catch {
        return false;
    }
}

/**
 * GET - Retrieve wallet
 */
export async function GET(request: Request) {
    const logger = ApiLogger.createRequestLogger('/api/wallets', 'GET');
    logger.info('Wallet retrieval request');

    try {
        const { searchParams } = new URL(request.url);
        const app_id = searchParams.get('app_id');
        const user_social_id = searchParams.get('user_social_id');
        const network = searchParams.get('network');
        const environmentId = searchParams.get('environment_id') ?? searchParams.get('environment');

        // Validate required fields
        if (!app_id || !user_social_id || !network) {
            logger.warn('Missing required query parameters');
            return ApiResponse.badRequest('Missing required query parameters', {
                required: ['app_id', 'user_social_id', 'network']
            });
        }

        // Independent checks, so neither waits on the other. Every login reads
        // this route once per chain; serial round-trips here are login latency.
        const [{ valid, app, resolved }, subject] = await Promise.all([
            ApiMiddleware.verifyAppId(app_id, logger, environmentId),
            verifyTokenForApp(request, app_id, environmentId),
        ]);
        if (!valid || !app || !resolved) {
            after(() => recordCavosEvent({ appId: app_id, eventType: 'api.authentication_failed', status: 'failed', severity: 'warning', requestId: logger.requestId, errorCode: 'invalid_app_id' }));
            return ApiResponse.unauthorized('Invalid App ID');
        }
        const canonicalAppId = app.id;

        // The registry names the user's wallet, so only that user may read it.
        if (!isUserOfApp(subject, user_social_id, canonicalAppId)) {
            after(() => recordCavosEvent({ appId: canonicalAppId, eventType: 'api.authentication_failed', status: 'failed', severity: 'warning', requestId: logger.requestId, errorCode: 'invalid_user_token' }));
            return ApiResponse.unauthorized('Invalid user token');
        }

        // Fetch wallet (+ its authorized device signers via wallet_devices).
        logger.debug('Fetching wallet', { user_social_id, network });
        const adminSupabase = createAdminClient();
        const environment = resolved.environmentId
            ? { id: resolved.environmentId, app_id: canonicalAppId, kind: resolved.environmentKind }
            : null;
        if (!environment) return ApiResponse.serverError('Production environment is not configured for this app');
        let walletQuery = adminSupabase
            .from('wallets')
            .select('encrypted_pk_blob, address, updated_at, wallet_devices(pub_x, pub_y, device_label)')
            .eq('app_id', canonicalAppId)
            .eq('user_social_id', user_social_id)
            .eq('network', network);
        if (environment?.id) walletQuery = walletQuery.eq('environment_id', environment.id);
        // Exactly one row per (app, environment, user, network) — this is the
        // address, not a bookkeeping echo of something the client derived.
        const { data, error } = await walletQuery.maybeSingle();

        if (error) {
            logger.error('Database error', error);
            logger.complete(false);
            return ApiResponse.serverError('Failed to fetch wallet');
        }
        if (!data) {
            logger.info('Wallet not found');
            logger.complete(true);
            return ApiResponse.success({ found: false });
        }

        logger.info('Wallet retrieved successfully');
        // Bookkeeping, not part of the answer: recording it re-resolves the app
        // and delivers webhooks, which the user must not wait on to log in.
        after(() => recordCavosEvent({ appId: canonicalAppId, environmentId: environment?.id, eventType: 'wallet.retrieved', status: 'success', requestId: logger.requestId, network }));
        logger.complete(true);
        return ApiResponse.success({
            found: true,
            request_id: logger.requestId,
            encrypted_pk_blob: data.encrypted_pk_blob,
            address: data.address,
            updated_at: data.updated_at,
            devices: (data.wallet_devices ?? []).map((d: { pub_x: string; pub_y: string; device_label: string | null }) => ({
                pub_x: d.pub_x,
                pub_y: d.pub_y,
                device_label: d.device_label,
            })),
        });

    } catch (error) {
        logger.error('Unexpected error', error);
        logger.complete(false);
        return ApiResponse.serverError();
    }
}

/**
 * POST - Save or update wallet
 */
export async function POST(request: Request) {
    const logger = ApiLogger.createRequestLogger('/api/wallets', 'POST');
    logger.info('Wallet save request');

    // Every login claims its addresses here, so events are recorded after the
    // response, in the order they happened (pending before its outcome).
    const events: Parameters<typeof recordCavosEvent>[0][] = [];
    after(async () => {
        for (const event of events) await recordCavosEvent(event);
    });

    try {
        // IP rate-limit (best-effort, per-process) — near-term quota-griefing cap
        // while the wallet routes are un-keyed. See lib/api/rateLimit.ts.
        const ip = clientIp(request);
        const rl = checkRateLimit(`wallet-create:${ip}`, 20, 60_000);
        if (!rl.allowed) {
            logger.warn('Wallet creation rate-limited', { ip });
            return NextResponse.json(
                { error: 'rate_limited', message: 'Too many wallet requests. Slow down.' },
                { status: 429, headers: { 'Retry-After': String(Math.ceil(rl.retryAfterMs / 1000)) } }
            );
        }

        // Parse request body
        const body = await ApiMiddleware.parseBody<WalletSaveRequest>(request);
        if (!body) {
            logger.warn('Invalid JSON body');
            return ApiResponse.badRequest('Invalid request body');
        }

        const { app_id, user_social_id, network, address, encrypted_pk_blob, email, devices } = body;
        const environmentBody = body as WalletSaveRequest & { environment_id?: string; environment?: 'development' | 'production' };
        const requestedEnvironment = environmentBody.environment_id ?? environmentBody.environment;

        // Validate required fields. `encrypted_pk_blob` is required for legacy
        // JWT/WebAuthn wallets; device-signer wallets send `devices` instead and
        // may omit the blob.
        const required: (keyof WalletSaveRequest)[] = ['app_id', 'user_social_id', 'network', 'address'];
        // Native wallets are self-custodial (no server blob, no secp256r1 device
        // signer), so only those may omit `encrypted_pk_blob` without devices.
        const native = isNativeAccount(network, address);
        if (String(network).startsWith('evm-') && !native) {
            return ApiResponse.badRequest('EVM wallets need a checksummed address on evm-mainnet or evm-testnet');
        }
        if (!native && (!devices || !Array.isArray(devices) || devices.length === 0)) {
            required.push('encrypted_pk_blob');
        }
        const validation = ApiValidator.validateRequired<WalletSaveRequest>(body, required);

        if (!validation.valid) {
            logger.warn('Missing required fields', { missing: validation.missing });
            return ApiResponse.badRequest('Missing required fields', {
                missing: validation.missing
            });
        }

        // Verify app ID
        const { valid, app, resolved } = await ApiMiddleware.verifyAppId(app_id, logger, requestedEnvironment);
        if (!valid || !app || !resolved) {
            events.push({ appId: app_id, eventType: 'api.authentication_failed', status: 'failed', severity: 'warning', requestId: logger.requestId, errorCode: 'invalid_app_id' });
            return ApiResponse.unauthorized('Invalid App ID');
        }
        const canonicalAppId = app.id;

        // Only the end user may claim their own registry row.
        if (!isUserOfApp(await verifyTokenForApp(request, app_id, requestedEnvironment), user_social_id, canonicalAppId)) {
            events.push({ appId: canonicalAppId, eventType: 'api.authentication_failed', status: 'failed', severity: 'warning', requestId: logger.requestId, errorCode: 'invalid_user_token' });
            return ApiResponse.unauthorized('Invalid user token');
        }

        const environment = resolved.environmentId
            ? { id: resolved.environmentId, app_id: canonicalAppId, kind: resolved.environmentKind }
            : null;
        if (!environment) return ApiResponse.serverError('Production environment is not configured for this app');
        events.push({ appId: canonicalAppId, environmentId: environment?.id, eventType: 'wallet.creation_requested', status: 'pending', requestId: logger.requestId, network });

        // ── Billing gate ────────────────────────────────────────────────────
        // Only the creation of NEW wallets is gated. Existing wallets are always
        // readable/signable. Resolves app_id → org internally; both SDKs already
        // send app_id, so this needs no SDK change. See lib/billing/limits.ts.
        const adminSupabase = createAdminClient();
        const { data: existingWallet } = await adminSupabase
            .from('wallets')
            .select('id')
            .eq('app_id', canonicalAppId)
            .eq('environment_id', environment!.id)
            .eq('user_social_id', user_social_id)
            .eq('network', network)
            .maybeSingle();

        if (!existingWallet) {
            const orgId = await resolveOrgForApp(canonicalAppId);
            if (orgId) {
                const gate = await canCreateWallet(orgId);
                if (!gate.allowed) {
                    const upgradeUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/dashboard/billing`;
                    if (shouldBlock(gate.allowed)) {
                        logger.warn('Wallet creation blocked — org at limit', {
                            app_id, org_id: orgId, count: gate.count, limit: gate.limit
                        });
                        // Resolve the dangling `wallet.creation_requested` (pending) recorded
                        // above with a terminal event, so blocked-by-limit attempts are visible
                        // in Activity and never leave an unresolved pending row.
                        events.push({ appId: canonicalAppId, environmentId: environment?.id, eventType: 'wallet.creation_blocked', status: 'failed', severity: 'warning', requestId: logger.requestId, network, errorCode: 'wallet_limit_reached', metadata: { count: gate.count, limit: gate.limit } });
                        logger.complete(false);
                        return ApiResponse.paymentRequired('wallet_limit_reached', {
                            count: gate.count,
                            limit: gate.limit,
                            upgrade_url: upgradeUrl,
                        });
                    }
                    // warn mode: log + allow through so we can soak before enforcing.
                    logger.warn('Wallet creation over limit (warn mode, allowing)', {
                        app_id, org_id: orgId, count: gate.count, limit: gate.limit
                    });
                }
            }
        }

        // Check if email is verified via firebase verification tokens (for Firebase email/password users)
        let emailVerified = false;
        if (email) {
            const { data: verifiedToken } = await adminSupabase
                .from('email_verification_tokens')
                .select('verified_at')
                .eq('firebase_uid', user_social_id)
                .eq('app_id', canonicalAppId)
                .not('verified_at', 'is', null)
                .limit(1)
                .single();
            emailVerified = !!verifiedToken;
        }

        // Save wallet. (`email` was removed from the wallets table in the PII
        // cleanup migration; email-verification is tracked via email_verified*.)
        logger.debug('Saving wallet', { user_social_id, network, address });
        const walletData: Record<string, string | boolean | null> = {
            app_id: canonicalAppId,
            user_social_id,
            network,
            address,
            encrypted_pk_blob: encrypted_pk_blob ?? null,
            environment_id: environment?.id ?? null,
            updated_at: new Date().toISOString(),
        };
        if (emailVerified) {
            walletData.email_verified = true;
            walletData.email_verified_at = new Date().toISOString();
        }
        const result = await insertWalletRow(
            adminSupabase,
            { app_id: canonicalAppId, environment_id: environment.id, user_social_id, network },
            walletData,
        );

        if (result.status === 'error') {
            events.push({ appId: canonicalAppId, environmentId: environment?.id, eventType: 'wallet.creation_failed', status: 'failed', requestId: logger.requestId, network, errorCode: 'database_write_failed' });
            logger.error('Database error', result.error);
            logger.complete(false);
            return ApiResponse.serverError('Failed to save wallet');
        }

        // Another device got here first. The address is already named; this
        // caller must adopt it and go through device approval instead.
        if (result.status === 'exists' && result.row.address !== address) {
            logger.warn('Wallet address already claimed', { network });
            logger.complete(true);
            return ApiResponse.conflict('address_already_registered', { address: result.row.address });
        }
        const data = result.row;

        // Store the authorized device signer(s) for device-signer wallets.
        if (devices && Array.isArray(devices) && devices.length > 0) {
            const rows = devices.map((d: { x: string; y: string; label?: string }) => ({
                wallet_id: data.id,
                pub_x: d.x,
                pub_y: d.y,
                device_label: d.label ?? null,
            }));
            await adminSupabase
                .from('wallet_devices')
                .upsert(rows, { onConflict: 'wallet_id,pub_x,pub_y', ignoreDuplicates: false });
        }

        logger.info('Wallet saved successfully');
        events.push({ appId: canonicalAppId, environmentId: environment?.id, walletId: data.id, eventType: result.status === 'created' ? 'wallet.created' : 'wallet.updated', status: 'success', requestId: logger.requestId, network, metadata: { device_count: devices?.length ?? 0 } });
        logger.complete(true);
        return ApiResponse.success({
            success: true,
            request_id: logger.requestId,
            address: data.address,
            network: data.network,
            updated_at: data.updated_at
        });

    } catch (error) {
        logger.error('Unexpected error', error);
        logger.complete(false);
        return ApiResponse.serverError();
    }
}

/**
 * OPTIONS - CORS preflight
 */
export async function OPTIONS() {
    return ApiResponse.options();
}
