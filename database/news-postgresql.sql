-- Owniverse news schema for PostgreSQL 14+ (Neon compatible).
-- This script is transactional and safe to re-run. Existing news tables get
-- the detail-page columns through ADD COLUMN IF NOT EXISTS.
-- Access control: the API must require the admin role for every news
-- create/update/delete operation; public APIs should read v_news_published.

BEGIN;

CREATE TABLE IF NOT EXISTS news_categories (
    id            SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug          VARCHAR(60) NOT NULL UNIQUE,
    name          VARCHAR(100) NOT NULL,
    display_order SMALLINT NOT NULL DEFAULT 0,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_news_categories_slug
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT chk_news_categories_name CHECK (btrim(name) <> '')
);

-- Migrate installations that already have a news_categories table.
ALTER TABLE news_categories ADD COLUMN IF NOT EXISTS display_order SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE news_categories ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE news_categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE news_categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS news_articles (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id     SMALLINT NOT NULL
                    REFERENCES news_categories (id)
                    ON UPDATE CASCADE ON DELETE RESTRICT,
    title           VARCHAR(255) NOT NULL,
    slug            VARCHAR(255) NOT NULL UNIQUE,
    excerpt         VARCHAR(500) NOT NULL,
    content         TEXT NOT NULL,
    thumbnail_url   VARCHAR(500),
    thumbnail_alt   VARCHAR(255),
    cover_url       VARCHAR(500),
    cover_alt       VARCHAR(255),
    author_name     VARCHAR(100) NOT NULL DEFAULT 'Owniverse',
    reading_minutes INTEGER,
    status          VARCHAR(20) NOT NULL DEFAULT 'draft',
    published_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_news_articles_status
        CHECK (status IN ('draft', 'published', 'archived')),
    CONSTRAINT chk_news_articles_published_at
        CHECK (status <> 'published' OR published_at IS NOT NULL),
    CONSTRAINT chk_news_articles_slug
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT chk_news_articles_title CHECK (btrim(title) <> ''),
    CONSTRAINT chk_news_articles_excerpt CHECK (btrim(excerpt) <> ''),
    CONSTRAINT chk_news_articles_content CHECK (btrim(content) <> ''),
    CONSTRAINT chk_news_articles_author CHECK (btrim(author_name) <> ''),
    CONSTRAINT chk_news_articles_reading
        CHECK (reading_minutes IS NULL OR reading_minutes > 0)
);

-- Add columns introduced for article detail pages to existing installations.
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS cover_url VARCHAR(500);
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS cover_alt VARCHAR(255);
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS author_name VARCHAR(100) NOT NULL DEFAULT 'Owniverse';
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS reading_minutes INTEGER;
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'draft';
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

UPDATE news_categories SET display_order = 0 WHERE display_order IS NULL;
UPDATE news_categories SET is_active = TRUE WHERE is_active IS NULL;
UPDATE news_categories SET created_at = now() WHERE created_at IS NULL;
UPDATE news_categories SET updated_at = now() WHERE updated_at IS NULL;
ALTER TABLE news_categories ALTER COLUMN slug SET NOT NULL;
ALTER TABLE news_categories ALTER COLUMN name SET NOT NULL;
ALTER TABLE news_categories ALTER COLUMN display_order SET NOT NULL;
ALTER TABLE news_categories ALTER COLUMN is_active SET NOT NULL;
ALTER TABLE news_categories ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE news_categories ALTER COLUMN updated_at SET NOT NULL;

UPDATE news_articles
SET author_name = 'Owniverse'
WHERE author_name IS NULL OR btrim(author_name) = '';
UPDATE news_articles
SET author_name = 'Owniverse'
WHERE author_name = 'OWNIVERSE';
UPDATE news_articles SET status = 'draft' WHERE status IS NULL;
UPDATE news_articles SET created_at = now() WHERE created_at IS NULL;
UPDATE news_articles SET updated_at = now() WHERE updated_at IS NULL;
UPDATE news_articles SET reading_minutes = NULL WHERE reading_minutes <= 0;
ALTER TABLE news_articles ALTER COLUMN category_id SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN title SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN slug SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN excerpt SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN content SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN author_name SET DEFAULT 'Owniverse';
ALTER TABLE news_articles ALTER COLUMN author_name SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN status SET DEFAULT 'draft';
ALTER TABLE news_articles ALTER COLUMN status SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE news_articles ALTER COLUMN updated_at SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_categories'::regclass
          AND conname = 'chk_news_categories_slug'
    ) THEN
        ALTER TABLE news_categories ADD CONSTRAINT chk_news_categories_slug
            CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_categories'::regclass
          AND conname = 'chk_news_categories_name'
    ) THEN
        ALTER TABLE news_categories ADD CONSTRAINT chk_news_categories_name
            CHECK (btrim(name) <> '');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_status'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_status
            CHECK (status IN ('draft', 'published', 'archived'));
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_published_at'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_published_at
            CHECK (status <> 'published' OR published_at IS NOT NULL);
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_slug'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_slug
            CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_title'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_title CHECK (btrim(title) <> '');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_excerpt'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_excerpt CHECK (btrim(excerpt) <> '');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_content'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_content CHECK (btrim(content) <> '');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_author'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_author CHECK (btrim(author_name) <> '');
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'news_articles'::regclass
          AND conname = 'chk_news_articles_reading'
    ) THEN
        ALTER TABLE news_articles ADD CONSTRAINT chk_news_articles_reading
            CHECK (reading_minutes IS NULL OR reading_minutes > 0);
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION news_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_news_categories_updated_at ON news_categories;
CREATE TRIGGER trg_news_categories_updated_at
    BEFORE UPDATE ON news_categories
    FOR EACH ROW EXECUTE FUNCTION news_set_updated_at();

DROP TRIGGER IF EXISTS trg_news_articles_updated_at ON news_articles;
CREATE TRIGGER trg_news_articles_updated_at
    BEFORE UPDATE ON news_articles
    FOR EACH ROW EXECUTE FUNCTION news_set_updated_at();

CREATE OR REPLACE FUNCTION news_fill_reading_minutes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    needs_calculation BOOLEAN;
    word_count INTEGER;
BEGIN
    IF TG_OP = 'INSERT' THEN
        needs_calculation := NEW.reading_minutes IS NULL;
    ELSE
        needs_calculation := NEW.reading_minutes IS NULL
            OR (NEW.content IS DISTINCT FROM OLD.content
                AND NEW.reading_minutes IS NOT DISTINCT FROM OLD.reading_minutes);
    END IF;

    IF needs_calculation THEN
        word_count := COALESCE(
            array_length(regexp_split_to_array(btrim(NEW.content), '\s+'), 1),
            0
        );
        NEW.reading_minutes := GREATEST(1, ceil(word_count / 200.0))::INTEGER;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_news_articles_reading_minutes ON news_articles;
CREATE TRIGGER trg_news_articles_reading_minutes
    BEFORE INSERT OR UPDATE ON news_articles
    FOR EACH ROW EXECUTE FUNCTION news_fill_reading_minutes();

-- Fill reading time for older rows without overwriting manually supplied values.
UPDATE news_articles SET content = content WHERE reading_minutes IS NULL;

CREATE INDEX IF NOT EXISTS idx_news_articles_published
    ON news_articles (published_at DESC, id DESC)
    WHERE status = 'published';

CREATE INDEX IF NOT EXISTS idx_news_articles_category_published
    ON news_articles (category_id, published_at DESC, id DESC)
    WHERE status = 'published';

DROP FUNCTION IF EXISTS news_related_articles(BIGINT, INTEGER);
DROP VIEW IF EXISTS v_news_published;

CREATE VIEW v_news_published AS
SELECT
    article.id,
    article.slug,
    article.title,
    article.excerpt,
    article.content,
    article.thumbnail_url,
    article.thumbnail_alt,
    article.cover_url,
    article.cover_alt,
    article.author_name,
    article.reading_minutes,
    article.published_at,
    category.slug AS category_slug,
    category.name AS category_name
FROM news_articles AS article
JOIN news_categories AS category ON category.id = article.category_id
WHERE article.status = 'published'
  AND article.published_at <= now()
  AND category.is_active;

CREATE FUNCTION news_related_articles(
    p_article_id BIGINT,
    p_limit INTEGER DEFAULT 3
)
RETURNS TABLE (
    id BIGINT,
    slug VARCHAR,
    title VARCHAR,
    excerpt VARCHAR,
    thumbnail_url VARCHAR,
    thumbnail_alt VARCHAR,
    published_at TIMESTAMPTZ,
    category_slug VARCHAR,
    category_name VARCHAR
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        article.id,
        article.slug,
        article.title,
        article.excerpt,
        article.thumbnail_url,
        article.thumbnail_alt,
        article.published_at,
        article.category_slug,
        article.category_name
    FROM v_news_published AS article
    WHERE article.id <> p_article_id
    ORDER BY
        (article.category_slug = (
            SELECT current_article.category_slug
            FROM v_news_published AS current_article
            WHERE current_article.id = p_article_id
        )) DESC NULLS LAST,
        article.published_at DESC,
        article.id DESC
    LIMIT GREATEST(COALESCE(p_limit, 3), 0)
$$;

INSERT INTO news_categories (slug, name, display_order) VALUES
    ('tin-tuc-owniverse', 'Tin tức Owniverse', 1),
    ('san-pham-moi', 'Sản phẩm mới', 2),
    ('thong-tin-nghe-si', 'Thông tin nghệ sĩ', 3),
    ('su-kien-cong-dong', 'Sự kiện & cộng đồng', 4)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    display_order = EXCLUDED.display_order;

COMMIT;
