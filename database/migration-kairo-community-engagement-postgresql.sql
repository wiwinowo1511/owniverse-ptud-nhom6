-- Add repeatable sample likes and comments to existing visible KAIRO community posts.
-- Requires the 100 KAIRO seed members created by the community seed migration.
BEGIN;

DO $$
DECLARE
    kairo_community_id INT;
    visible_post_count INT;
    seed_member_count INT;
BEGIN
    SELECT community.CommunityId
    INTO kairo_community_id
    FROM public.Artists artist
    JOIN public.Communities community ON community.ArtistId = artist.ArtistId
    WHERE LOWER(artist.Slug) = 'kairo';

    IF kairo_community_id IS NULL THEN
        RAISE EXCEPTION 'KAIRO community was not found.';
    END IF;

    SELECT COUNT(*)
    INTO visible_post_count
    FROM public.Posts post
    WHERE post.CommunityId = kairo_community_id
      AND post.Status = 'Visible'
      AND post.Section IN ('Fan', 'Artist');

    IF visible_post_count = 0 THEN
        RAISE EXCEPTION 'No visible KAIRO community posts were found.';
    END IF;

    SELECT COUNT(*)
    INTO seed_member_count
    FROM generate_series(1, 100) AS pool(MemberNumber)
    JOIN public.Users member
      ON member.Email = 'seed.member.kairo.'
          || LPAD(pool.MemberNumber::TEXT, 3, '0')
          || '@members.owniverse.invalid';

    IF seed_member_count < 100 THEN
        RAISE EXCEPTION 'Expected 100 KAIRO seed members; found %.', seed_member_count;
    END IF;
END $$;

WITH target_posts AS (
    SELECT post.PostId,
           post.AuthorId,
           post.Section,
           CASE
               WHEN post.Section = 'Fan' THEN 15 + (post.PostId % 6)
               ELSE 60 + (post.PostId % 11)
           END AS target_like_count
    FROM public.Posts post
    JOIN public.Communities community ON community.CommunityId = post.CommunityId
    JOIN public.Artists artist ON artist.ArtistId = community.ArtistId
    WHERE LOWER(artist.Slug) = 'kairo'
      AND post.Status = 'Visible'
      AND post.Section IN ('Fan', 'Artist')
),
ranked_likers AS (
    SELECT post.PostId,
           member.UserId,
           post.target_like_count,
           ROW_NUMBER() OVER (
               PARTITION BY post.PostId
               ORDER BY pool.MemberNumber
           ) AS liker_rank
    FROM target_posts post
    CROSS JOIN LATERAL generate_series(10, 90) AS pool(MemberNumber)
    JOIN public.Users member
      ON member.Email = 'seed.member.kairo.'
          || LPAD(pool.MemberNumber::TEXT, 3, '0')
          || '@members.owniverse.invalid'
    WHERE member.UserId <> post.AuthorId
)
INSERT INTO public.PostLikes (PostId, UserId)
SELECT PostId, UserId
FROM ranked_likers
WHERE liker_rank <= target_like_count
ON CONFLICT (PostId, UserId) DO NOTHING;

WITH target_posts AS (
    SELECT post.PostId,
           post.AuthorId,
           post.Section,
           CASE
               WHEN post.Section = 'Fan' THEN 1 + (post.PostId % 2)
               ELSE 5
           END AS comment_count
    FROM public.Posts post
    JOIN public.Communities community ON community.CommunityId = post.CommunityId
    JOIN public.Artists artist ON artist.ArtistId = community.ArtistId
    WHERE LOWER(artist.Slug) = 'kairo'
      AND post.Status = 'Visible'
      AND post.Section IN ('Fan', 'Artist')
),
comment_slots AS (
    SELECT post.PostId,
           post.AuthorId,
           post.Section,
           slot.SlotNumber
    FROM target_posts post
    CROSS JOIN LATERAL generate_series(1, post.comment_count) AS slot(SlotNumber)
),
comment_content AS (
    SELECT comment_slots.PostId,
           comment_slots.AuthorId,
           comment_slots.Section,
           comment_slots.SlotNumber,
           CASE
               WHEN comment_slots.Section = 'Fan' THEN
                   CASE ((comment_slots.PostId + comment_slots.SlotNumber - 1) % 4)
                       WHEN 0 THEN 'Háo hức quá đi thôi!'
                       WHEN 1 THEN 'Mong chờ quá, hy vọng được tham gia cùng mọi người!'
                       WHEN 2 THEN 'Đếm ngược từng ngày luôn, chắc vui lắm đây!'
                       ELSE 'Nghe thôi đã thấy háo hức rồi, chờ tới ngày diễn ra quá!'
                   END
               ELSE
                   CASE ((comment_slots.PostId + comment_slots.SlotNumber - 1) % 12)
                       WHEN 0 THEN 'Anh Kairo đẹp trai quá ạ, mong được gặp anh ngoài đời!'
                       WHEN 1 THEN 'Ước gì được coi anh Kairo diễn ngoài đời 1 lần!'
                       WHEN 2 THEN 'Mong sớm được nghe anh hát live, chắc cuốn lắm ạ!'
                       WHEN 3 THEN 'Năng lượng trên sân khấu của anh Kairo đỉnh quá ạ!'
                       WHEN 4 THEN 'Hy vọng lần tới em được đi xem anh biểu diễn!'
                       WHEN 5 THEN 'Anh Kairo vừa tài năng vừa gần gũi, luôn ủng hộ anh!'
                       WHEN 6 THEN 'Nhìn anh biểu diễn là thấy tràn đầy năng lượng luôn ạ!'
                       WHEN 7 THEN 'Mong anh sớm có thêm sân khấu mới, em sẽ cổ vũ thật nhiệt tình!'
                       WHEN 8 THEN 'Bài viết dễ thương quá, càng mong tới ngày được gặp Kairo hơn!'
                       WHEN 9 THEN 'Kairo trên sân khấu cuốn hút quá, hy vọng được xem trực tiếp!'
                       WHEN 10 THEN 'Chờ ngày được hát theo những ca khúc của anh cùng KALEO ạ!'
                       ELSE 'Mong anh luôn giữ năng lượng tích cực này, fan sẽ luôn bên cạnh anh!'
                   END
           END AS Content
    FROM comment_slots
)
INSERT INTO public.Comments (PostId, UserId, ParentCommentId, Content)
SELECT comment_content.PostId,
       commenter.UserId,
       NULL,
       comment_content.Content
FROM comment_content
JOIN LATERAL (
    SELECT member.UserId
    FROM generate_series(91, 100) AS pool(MemberNumber)
    JOIN public.Users member
      ON member.Email = 'seed.member.kairo.'
          || LPAD(pool.MemberNumber::TEXT, 3, '0')
          || '@members.owniverse.invalid'
    WHERE member.UserId <> comment_content.AuthorId
    ORDER BY pool.MemberNumber
    OFFSET (comment_content.SlotNumber - 1)
    LIMIT 1
) commenter ON TRUE
WHERE NOT EXISTS (
      SELECT 1
      FROM public.Comments existing
      WHERE existing.PostId = comment_content.PostId
        AND existing.UserId = commenter.UserId
        AND existing.ParentCommentId IS NULL
        AND existing.Content = comment_content.Content
  );

COMMIT;
