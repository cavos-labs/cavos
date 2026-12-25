-- Sign-in that finishes in the Cavos vault. Off by default: turning it on makes
-- the backend refuse to deliver this app's web sign-ins anywhere else, which
-- needs a version of @cavos/kit that knows about it.
ALTER TABLE public.apps
  ADD COLUMN IF NOT EXISTS vault_login BOOLEAN NOT NULL DEFAULT FALSE;

-- The sign-in window hands its result to the vault frame through here, because
-- a provider may sever the link between the two windows. The payload is
-- encrypted to a key only that frame holds; this table never sees a credential.
CREATE TABLE IF NOT EXISTS public.vault_login_mailbox (
  mailbox_hash TEXT PRIMARY KEY CHECK (mailbox_hash ~ '^[0-9a-f]{64}$'),
  sealed TEXT NOT NULL CHECK (length(sealed) <= 16384),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vault_login_mailbox_expires_at
  ON public.vault_login_mailbox(expires_at);

ALTER TABLE public.vault_login_mailbox ENABLE ROW LEVEL SECURITY;
-- Intentionally no client policy. Only the service-role backend may access it.

COMMENT ON TABLE public.vault_login_mailbox IS
  'End-to-end encrypted sign-in results, collected once within two minutes.';

SELECT cron.schedule(
  'cleanup-vault-login-mailbox',
  '*/5 * * * *',
  $$DELETE FROM public.vault_login_mailbox WHERE expires_at <= NOW();$$
);
