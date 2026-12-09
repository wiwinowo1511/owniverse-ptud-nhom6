-- Add optional usernames to existing accounts. Safe to run before or during deployment.
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS username VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_username_normalized
    ON public.users (LOWER(BTRIM(username)))
    WHERE NULLIF(BTRIM(username), '') IS NOT NULL;
