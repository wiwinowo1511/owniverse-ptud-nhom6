ALTER TABLE public.communities
    ADD COLUMN IF NOT EXISTS "rulesjson" JSONB NOT NULL DEFAULT '[]'::jsonb;
