-- Update MIRA social links in an existing Owniverse PostgreSQL/Neon database.
BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.Artists
        WHERE LOWER(Slug) = 'mira'
    ) THEN
        RAISE EXCEPTION 'Artist with slug mira was not found.';
    END IF;
END
$$;

UPDATE public.artistapidata api
SET datajson = (
    COALESCE(NULLIF(BTRIM(api.datajson), ''), '{}'::TEXT)::jsonb
    || jsonb_build_object('social', jsonb_build_object(
        'facebook', 'https://www.facebook.com/JYPETWICE',
        'instagram', 'https://www.instagram.com/twicetagram/',
        'youtube', 'https://www.youtube.com/channel/UCzgxx_DM2Dcb9Y1spb9mUJA',
        'tiktok', 'https://www.tiktok.com/@twice_tiktok_official?is_from_webapp=1&sender_device=pc'
    ))
)::TEXT
FROM public.Artists artist
WHERE api.artistid = artist.ArtistId
  AND LOWER(artist.Slug) = 'mira';

UPDATE public.Artists artist
SET ProfileDataJson = (
    COALESCE(NULLIF(BTRIM(artist.ProfileDataJson), ''), '{}'::TEXT)::jsonb
    || jsonb_build_object('social', jsonb_build_object(
        'facebook', 'https://www.facebook.com/JYPETWICE',
        'instagram', 'https://www.instagram.com/twicetagram/',
        'youtube', 'https://www.youtube.com/channel/UCzgxx_DM2Dcb9Y1spb9mUJA',
        'tiktok', 'https://www.tiktok.com/@twice_tiktok_official?is_from_webapp=1&sender_device=pc'
    ))
)::TEXT
WHERE LOWER(artist.Slug) = 'mira'
  AND artist.ProfileDataJson IS NOT NULL;

DO $$
DECLARE
    mira_artist_id INTEGER;
    social_links JSONB := jsonb_build_object(
        'facebook', 'https://www.facebook.com/JYPETWICE',
        'instagram', 'https://www.instagram.com/twicetagram/',
        'youtube', 'https://www.youtube.com/channel/UCzgxx_DM2Dcb9Y1spb9mUJA',
        'tiktok', 'https://www.tiktok.com/@twice_tiktok_official?is_from_webapp=1&sender_device=pc'
    );
BEGIN
    SELECT ArtistId
    INTO mira_artist_id
    FROM public.Artists
    WHERE LOWER(Slug) = 'mira';

    IF NOT EXISTS (
        SELECT 1
        FROM public.artistapidata
        WHERE artistid = mira_artist_id
          AND (datajson::jsonb -> 'social') @> social_links
    ) AND NOT EXISTS (
        SELECT 1
        FROM public.Artists
        WHERE ArtistId = mira_artist_id
          AND ProfileDataJson IS NOT NULL
          AND (ProfileDataJson::jsonb -> 'social') @> social_links
    ) THEN
        RAISE EXCEPTION 'MIRA social links were not persisted to artist JSON data.';
    END IF;
END
$$;

SELECT artist.Slug,
       COALESCE(
           api.datajson::jsonb -> 'social',
           NULLIF(artist.ProfileDataJson, '')::jsonb -> 'social'
       ) AS Social
FROM public.Artists artist
LEFT JOIN public.artistapidata api ON api.artistid = artist.ArtistId
WHERE LOWER(artist.Slug) = 'mira';

COMMIT;
