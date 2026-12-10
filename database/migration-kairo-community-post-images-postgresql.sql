-- Add one Fan and one Artist KAIRO post with existing site image assets.
BEGIN;

WITH community_seed AS (
    SELECT
        artist.ArtistId,
        artist.UserId AS ArtistUserId,
        community.CommunityId,
        fan.UserId AS FanUserId
    FROM public.Artists AS artist
    JOIN public.Communities AS community
        ON community.ArtistId = artist.ArtistId
    LEFT JOIN LATERAL (
        SELECT membership.UserId
        FROM public.CommunityMembers AS membership
        JOIN public.Users AS member
            ON member.UserId = membership.UserId
        WHERE membership.CommunityId = community.CommunityId
          AND member.Role = 'Customer'
          AND member.Status = 'Active'
        ORDER BY membership.UserId
        LIMIT 1
    ) AS fan ON TRUE
    WHERE LOWER(artist.Slug) = 'kairo'
),
post_seeds AS (
    SELECT
        CommunityId,
        FanUserId AS AuthorId,
        'Fan' AS Section,
        'Mình rất mong chờ dự án streaming của KAIRO, ảnh sự kiện đẹp quá!' AS Content,
        'images/event/kairo-streaming-party.png' AS ImageUrl
    FROM community_seed
    WHERE FanUserId IS NOT NULL

    UNION ALL

    SELECT
        CommunityId,
        ArtistUserId AS AuthorId,
        'Artist' AS Section,
        'Cảm ơn KALEO đã đồng hành cùng KAIRO. Hẹn gặp mọi người tại sự kiện nhé!' AS Content,
        'images/artists/Kairo-01.png' AS ImageUrl
    FROM community_seed
),
inserted_posts AS (
    INSERT INTO public.Posts (CommunityId, AuthorId, Section, Content)
    SELECT seed.CommunityId, seed.AuthorId, seed.Section, seed.Content
    FROM post_seeds AS seed
    WHERE NOT EXISTS (
        SELECT 1
        FROM public.Posts AS existing
        WHERE existing.CommunityId = seed.CommunityId
          AND existing.AuthorId = seed.AuthorId
          AND existing.Section = seed.Section
          AND existing.Content = seed.Content
    )
    RETURNING PostId, CommunityId, AuthorId, Section, Content
),
resolved_posts AS (
    SELECT inserted.PostId, seed.ImageUrl
    FROM inserted_posts AS inserted
    JOIN post_seeds AS seed
      ON seed.CommunityId = inserted.CommunityId
     AND seed.AuthorId = inserted.AuthorId
     AND seed.Section = inserted.Section
     AND seed.Content = inserted.Content

    UNION ALL

    SELECT existing.PostId, seed.ImageUrl
    FROM post_seeds AS seed
    JOIN public.Posts AS existing
      ON existing.CommunityId = seed.CommunityId
     AND existing.AuthorId = seed.AuthorId
     AND existing.Section = seed.Section
     AND existing.Content = seed.Content
    WHERE NOT EXISTS (
        SELECT 1
        FROM inserted_posts AS inserted
        WHERE inserted.PostId = existing.PostId
    )
)
INSERT INTO public.PostMedia (PostId, MediaType, MediaUrl, SortOrder)
SELECT resolved.PostId, 'Image', resolved.ImageUrl, 0
FROM resolved_posts AS resolved
WHERE NOT EXISTS (
    SELECT 1
    FROM public.PostMedia AS existing
    WHERE existing.PostId = resolved.PostId
      AND existing.MediaUrl = resolved.ImageUrl
);

COMMIT;
