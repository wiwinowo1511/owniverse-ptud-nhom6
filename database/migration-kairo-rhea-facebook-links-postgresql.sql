-- Add Facebook links for KAIRO and RHEA without changing their other social links.
-- Safe to run repeatedly against an existing Owniverse PostgreSQL/Neon database.
BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.Artists WHERE LOWER(Slug) = 'kairo') THEN
        RAISE EXCEPTION 'Artist with slug kairo was not found.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.Artists WHERE LOWER(Slug) = 'rhea') THEN
        RAISE EXCEPTION 'Artist with slug rhea was not found.';
    END IF;
END
$$;

WITH targets(slug, facebook_url) AS (
    VALUES
        ('kairo', 'https://www.facebook.com/cortis.bighit'),
        ('rhea', 'https://www.facebook.com/BLACKPINKOFFICIAL')
)
UPDATE public.artistapidata api
SET datajson = jsonb_set(
    COALESCE(NULLIF(BTRIM(api.datajson), '')::jsonb, '{}'::jsonb),
    '{social}',
    (
        CASE
            WHEN jsonb_typeof(COALESCE(NULLIF(BTRIM(api.datajson), '')::jsonb, '{}'::jsonb) -> 'social') = 'object'
                THEN COALESCE(NULLIF(BTRIM(api.datajson), '')::jsonb, '{}'::jsonb) -> 'social'
            ELSE '{}'::jsonb
        END
        || jsonb_build_object('facebook', targets.facebook_url)
    ),
    true
)::text
FROM public.Artists artist
JOIN targets ON LOWER(artist.Slug) = targets.slug
WHERE api.artistid = artist.ArtistId;

WITH targets(slug, facebook_url) AS (
    VALUES
        ('kairo', 'https://www.facebook.com/cortis.bighit'),
        ('rhea', 'https://www.facebook.com/BLACKPINKOFFICIAL')
)
UPDATE public.Artists artist
SET ProfileDataJson = jsonb_set(
    COALESCE(NULLIF(BTRIM(artist.ProfileDataJson), '')::jsonb, '{}'::jsonb),
    '{social}',
    (
        CASE
            WHEN jsonb_typeof(COALESCE(NULLIF(BTRIM(artist.ProfileDataJson), '')::jsonb, '{}'::jsonb) -> 'social') = 'object'
                THEN COALESCE(NULLIF(BTRIM(artist.ProfileDataJson), '')::jsonb, '{}'::jsonb) -> 'social'
            ELSE '{}'::jsonb
        END
        || jsonb_build_object('facebook', targets.facebook_url)
    ),
    true
)::text
FROM targets
WHERE LOWER(artist.Slug) = targets.slug
  AND NULLIF(BTRIM(artist.ProfileDataJson), '') IS NOT NULL;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.Artists artist
        JOIN (VALUES
            ('kairo', 'https://www.facebook.com/cortis.bighit'),
            ('rhea', 'https://www.facebook.com/BLACKPINKOFFICIAL')
        ) AS targets(slug, facebook_url) ON LOWER(artist.Slug) = targets.slug
        LEFT JOIN public.artistapidata api ON api.artistid = artist.ArtistId
        WHERE
            (NULLIF(BTRIM(api.datajson), '') IS NOT NULL
                AND api.datajson::jsonb #>> '{social,facebook}' IS DISTINCT FROM targets.facebook_url)
            OR (NULLIF(BTRIM(artist.ProfileDataJson), '') IS NOT NULL
                AND artist.ProfileDataJson::jsonb #>> '{social,facebook}' IS DISTINCT FROM targets.facebook_url)
    ) THEN
        RAISE EXCEPTION 'KAIRO/RHEA Facebook social links were not persisted.';
    END IF;
END
$$;

SELECT artist.Slug,
       api.datajson::jsonb -> 'social' AS ApiSocial,
       NULLIF(artist.ProfileDataJson, '')::jsonb -> 'social' AS ProfileSocial
FROM public.Artists artist
LEFT JOIN public.artistapidata api ON api.artistid = artist.ArtistId
WHERE LOWER(artist.Slug) IN ('kairo', 'rhea')
ORDER BY LOWER(artist.Slug);

COMMIT;
