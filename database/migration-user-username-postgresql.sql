<<<<<<< HEAD
-- Add optional usernames to existing accounts. Safe to run before or during deployment.
=======
-- Add optional usernames to existing accounts. Run once before deploying the
-- backend version that reads/writes public.users.username.
>>>>>>> c227f66f75e40dd3ffe1ab47ee2e3188ec6d065b
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS username VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_username_normalized
    ON public.users (LOWER(BTRIM(username)))
    WHERE NULLIF(BTRIM(username), '') IS NOT NULL;
