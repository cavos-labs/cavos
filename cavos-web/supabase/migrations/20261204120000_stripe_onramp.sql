-- Card deposits through Stripe's crypto onramp. Live purchases are off for every app until Cavos enables it.
ALTER TABLE public.apps
  ADD COLUMN IF NOT EXISTS onramp_enabled BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.onramp_sessions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_session_id  TEXT UNIQUE,
  app_id             UUID NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  environment_id     UUID NOT NULL REFERENCES public.app_environments(id) ON DELETE CASCADE,
  user_social_id     TEXT NOT NULL,
  network            TEXT NOT NULL CHECK (network IN
                       ('solana-mainnet', 'solana-devnet', 'stellar-mainnet', 'stellar-testnet')),
  wallet_address     TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'creating' CHECK (status IN (
                       'creating', 'initialized', 'requires_payment',
                       'fulfillment_processing', 'fulfillment_complete', 'rejected', 'failed')),
  source_amount      NUMERIC,
  source_currency    TEXT,
  destination_amount NUMERIC,
  transaction_id     TEXT,
  livemode           BOOLEAN,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS onramp_sessions_app_created
  ON public.onramp_sessions (app_id, created_at DESC);
CREATE INDEX IF NOT EXISTS onramp_sessions_user
  ON public.onramp_sessions (app_id, environment_id, user_social_id);

-- Stripe delivers at least once; the event id makes a redelivery a no-op.
CREATE TABLE IF NOT EXISTS public.stripe_webhook_events (
  id          TEXT PRIMARY KEY,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Service role only: RLS on with no policies.
ALTER TABLE public.onramp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_webhook_events ENABLE ROW LEVEL SECURITY;
