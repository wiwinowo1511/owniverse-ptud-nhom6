-- Add support for artist posts that reference an original community post.
BEGIN;

ALTER TABLE public.Posts
    ADD COLUMN IF NOT EXISTS SharedPostId INT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_posts_sharedpost'
          AND conrelid = 'public.posts'::regclass
    ) THEN
        ALTER TABLE public.Posts
            ADD CONSTRAINT FK_Posts_SharedPost
            FOREIGN KEY (SharedPostId)
            REFERENCES public.Posts (PostId)
            ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS IX_Posts_SharedPostId
    ON public.Posts (SharedPostId)
    WHERE SharedPostId IS NOT NULL;

COMMIT;
