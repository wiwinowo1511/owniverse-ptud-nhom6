BEGIN;
-- Separate from the legacy in-memory demo tokens. One current link per account.
CREATE TABLE IF NOT EXISTS public.account_recovery (
    userid integer PRIMARY KEY REFERENCES public.users(userid) ON DELETE CASCADE,
    tokenhash bytea NOT NULL UNIQUE CHECK (octet_length(tokenhash)=32),
    credentialstamp bytea NOT NULL,
    issuedat timestamptz NOT NULL DEFAULT now(),
    expiresat timestamptz NOT NULL
);
COMMIT;
