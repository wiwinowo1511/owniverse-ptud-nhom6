-- Add repeatable KAIRO Fan and Artist posts with their images, likes, and comments.
-- Requires the KAIRO community and seed members created by the community seed migration.
BEGIN;

DO $$
DECLARE
    kairo_community_count INT;
    seed_member_count INT;
BEGIN
    SELECT COUNT(*)
    INTO kairo_community_count
    FROM public.Artists artist
    JOIN public.Communities community ON community.ArtistId = artist.ArtistId
    WHERE LOWER(artist.Slug) = 'kairo';

    IF kairo_community_count <> 1 THEN
        RAISE EXCEPTION 'Expected one KAIRO community; found %.', kairo_community_count;
    END IF;

    SELECT COUNT(*)
    INTO seed_member_count
    FROM generate_series(1, 100) AS pool(MemberNumber)
    JOIN public.Users member
      ON member.Email = 'seed.member.kairo.'
          || LPAD(pool.MemberNumber::TEXT, 3, '0')
          || '@members.owniverse.invalid';

    IF seed_member_count <> 100 THEN
        RAISE EXCEPTION 'Expected 100 KAIRO seed members; found %.', seed_member_count;
    END IF;
END $$;

CREATE TEMP TABLE kairo_community_post_seeds ON COMMIT DROP AS
SELECT community.CommunityId,
       CASE
           WHEN seed.Section = 'Artist' THEN artist.UserId
           ELSE author.UserId
       END AS AuthorId,
       seed.Section::VARCHAR(10) AS Section,
       seed.Content,
       seed.ImageUrl,
       seed.LikeCount,
       seed.PostOrder,
       CURRENT_TIMESTAMP - ((seed.PostOrder - 1) * INTERVAL '1 minute') AS CreatedAt
FROM (
    VALUES
        (3, 'Fan', 'seed.member.kairo.001@members.owniverse.invalid',
         'Nay mới bóc album của Kairo ra card này đẹp quá đi à',
         'images/posts/Fan-post-01.png', 18),
        (4, 'Fan', 'seed.member.kairo.002@members.owniverse.invalid',
         'Nay đi fan meeting của anh Kairo, ngoài đời ảnh dịu dàng lắm luôn á huhu',
         'images/posts/Fan-post-02.png', 25),
        (5, 'Fan', 'seed.member.kairo.003@members.owniverse.invalid',
         'Sao giờ tui mới coi cái stage này của Kairo vậy trời, đẹp trai quá luôn á',
         'images/posts/Fan-post-03.png', 32),
        (1, 'Artist', NULL,
         'Mới diễn xong, hôm nay mọi người cổ vũ to quá, cảm ơn mọi người nhiều',
         'images/posts/Artist-post-01.png', 78),
        (2, 'Artist', NULL,
         'Có ai vào đông rồi mà vẫn thích ăn kem như Kairo hong',
         'images/posts/Artist-post-02.png', 82)
) AS seed(PostOrder, Section, AuthorEmail, Content, ImageUrl, LikeCount)
JOIN public.Artists artist ON LOWER(artist.Slug) = 'kairo'
JOIN public.Communities community ON community.ArtistId = artist.ArtistId
LEFT JOIN public.Users author ON author.Email = seed.AuthorEmail;

DO $$
DECLARE
    seeded_post_count INT;
    unresolved_author_count INT;
BEGIN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE AuthorId IS NULL)
    INTO seeded_post_count, unresolved_author_count
    FROM kairo_community_post_seeds;

    IF seeded_post_count <> 5 OR unresolved_author_count <> 0 THEN
        RAISE EXCEPTION
            'Could not resolve all five KAIRO post authors; found % posts and % unresolved authors.',
            seeded_post_count, unresolved_author_count;
    END IF;
END $$;

CREATE TEMP TABLE kairo_community_comment_seeds ON COMMIT DROP AS
SELECT seed.PostOrder,
       seed.CommentOrder,
       seed.Content,
       commenter.UserId AS CommenterId
FROM (
    VALUES
        (3, 1, 'trời ơi album tui chưa về nữa, nhìn ham quá', 'seed.member.kairo.004@members.owniverse.invalid'),
        (4, 1, 'Quyết tâm để giành tiền đi fan meeting đợt sau mới được!', 'seed.member.kairo.005@members.owniverse.invalid'),
        (5, 1, 'Thật, tui thích look này của ảnh nhất luôn', 'seed.member.kairo.006@members.owniverse.invalid'),
        (1, 1, 'Mới diễn xong mà vẫn đẹp trai quá trời ơi!', 'seed.member.kairo.011@members.owniverse.invalid'),
        (1, 2, 'Giọng hát live cuốn thật sự, nghe đã quá anh ơi.', 'seed.member.kairo.012@members.owniverse.invalid'),
        (1, 3, 'Đoạn nhảy lúc điệp khúc đỉnh ghê, năng lượng bùng nổ luôn!', 'seed.member.kairo.013@members.owniverse.invalid'),
        (1, 4, 'Outfit hôm nay hợp anh cực, nhìn vừa ngầu vừa sáng sân khấu.', 'seed.member.kairo.014@members.owniverse.invalid'),
        (1, 5, 'Hát hay nhảy giỏi còn giao lưu dễ thương nữa, mê quá ạ.', 'seed.member.kairo.015@members.owniverse.invalid'),
        (1, 6, 'Visual ngoài đời đúng là không đùa được đâu anh Kairo ơi.', 'seed.member.kairo.016@members.owniverse.invalid'),
        (1, 7, 'Khúc high note làm em nổi da gà luôn, sân khấu quá cháy!', 'seed.member.kairo.017@members.owniverse.invalid'),
        (1, 8, 'Nhìn anh biểu diễn tự tin ghê, tự hào là KALEO.', 'seed.member.kairo.018@members.owniverse.invalid'),
        (1, 9, 'Màn trình diễn tuyệt vời, mong sớm được xem anh diễn tiếp.', 'seed.member.kairo.019@members.owniverse.invalid'),
        (1, 10, 'Anh đẹp trai quá, mà giọng hát live còn đỉnh hơn nữa!', 'seed.member.kairo.020@members.owniverse.invalid'),
        (2, 1, 'Không makeup mà cũng đẹp trai vậy trời ơi.', 'seed.member.kairo.021@members.owniverse.invalid'),
        (2, 2, 'Em cũng thích ăn kem lắm, đúng gu với Kairo luôn á.', 'seed.member.kairo.022@members.owniverse.invalid'),
        (2, 3, 'Trời lạnh vậy mà anh không mặc áo ấm hả, nhớ giữ sức khỏe nha!', 'seed.member.kairo.023@members.owniverse.invalid'),
        (2, 4, 'Ăn kem mùa đông mới đúng chất mê kem đó anh ơi.', 'seed.member.kairo.024@members.owniverse.invalid'),
        (2, 5, 'Gương mặt mộc vẫn sáng bừng luôn, đẹp trai quá mức cho phép.', 'seed.member.kairo.025@members.owniverse.invalid'),
        (2, 6, 'Em cũng thích ăn kem, vị chocolate là chân ái nha anh.', 'seed.member.kairo.026@members.owniverse.invalid'),
        (2, 7, 'Anh nhớ khoác áo ấm vào đó, đừng để bị cảm nha Kairo.', 'seed.member.kairo.027@members.owniverse.invalid'),
        (2, 8, 'Kairo ăn kem nhìn đáng yêu ghê, lần sau review vị ngon cho fan với!', 'seed.member.kairo.028@members.owniverse.invalid'),
        (2, 9, 'Không makeup vẫn visual đỉnh, đúng là Kairo rồi.', 'seed.member.kairo.029@members.owniverse.invalid'),
        (2, 10, 'Vừa đẹp trai vừa mê kem, đáng yêu xỉu luôn á.', 'seed.member.kairo.030@members.owniverse.invalid')
) AS seed(PostOrder, CommentOrder, Content, CommenterEmail)
JOIN public.Users commenter ON commenter.Email = seed.CommenterEmail;

DO $$
DECLARE
    seeded_comment_count INT;
BEGIN
    SELECT COUNT(*) INTO seeded_comment_count FROM kairo_community_comment_seeds;
    IF seeded_comment_count <> 23
       OR EXISTS (
           SELECT 1
           FROM kairo_community_comment_seeds comment_seed
           JOIN kairo_community_post_seeds post_seed
             ON post_seed.PostOrder = comment_seed.PostOrder
           WHERE comment_seed.CommenterId = post_seed.AuthorId
       ) THEN
        RAISE EXCEPTION 'Could not resolve all 23 KAIRO post commenters as distinct from their authors; found %.', seeded_comment_count;
    END IF;
END $$;

INSERT INTO public.Posts (CommunityId, AuthorId, Section, Content, CreatedAt)
SELECT seed.CommunityId, seed.AuthorId, seed.Section, seed.Content, seed.CreatedAt
FROM kairo_community_post_seeds seed
WHERE NOT EXISTS (
    SELECT 1
    FROM public.Posts existing
    WHERE existing.CommunityId = seed.CommunityId
      AND existing.AuthorId = seed.AuthorId
      AND existing.Section = seed.Section
      AND existing.Content = seed.Content
);

INSERT INTO public.PostMedia (PostId, MediaType, MediaUrl, SortOrder)
SELECT post.PostId, 'Image', seed.ImageUrl, 0
FROM kairo_community_post_seeds seed
JOIN public.Posts post
  ON post.CommunityId = seed.CommunityId
 AND post.AuthorId = seed.AuthorId
 AND post.Section = seed.Section
 AND post.Content = seed.Content
WHERE NOT EXISTS (
    SELECT 1
    FROM public.PostMedia existing
    WHERE existing.PostId = post.PostId
      AND existing.MediaUrl = seed.ImageUrl
);

WITH target_posts AS (
    SELECT post.PostId, seed.AuthorId, seed.LikeCount
    FROM kairo_community_post_seeds seed
    JOIN public.Posts post
      ON post.CommunityId = seed.CommunityId
     AND post.AuthorId = seed.AuthorId
     AND post.Section = seed.Section
     AND post.Content = seed.Content
),
ranked_likers AS (
    SELECT target.PostId,
           liker.UserId,
           ROW_NUMBER() OVER (
               PARTITION BY target.PostId
               ORDER BY pool.MemberNumber
           ) AS LikerRank,
           target.LikeCount
    FROM target_posts target
    CROSS JOIN LATERAL generate_series(10, 99) AS pool(MemberNumber)
    JOIN public.Users liker
      ON liker.Email = 'seed.member.kairo.'
          || LPAD(pool.MemberNumber::TEXT, 3, '0')
          || '@members.owniverse.invalid'
    WHERE liker.UserId <> target.AuthorId
)
INSERT INTO public.PostLikes (PostId, UserId)
SELECT PostId, UserId
FROM ranked_likers
WHERE LikerRank <= LikeCount
ON CONFLICT (PostId, UserId) DO NOTHING;

INSERT INTO public.Comments (PostId, UserId, ParentCommentId, Content, CreatedAt)
SELECT post.PostId,
       comment_seed.CommenterId,
       NULL,
       comment_seed.Content,
       CURRENT_TIMESTAMP - ((10 - comment_seed.CommentOrder) * INTERVAL '1 second')
FROM kairo_community_post_seeds seed
JOIN kairo_community_comment_seeds comment_seed
  ON comment_seed.PostOrder = seed.PostOrder
JOIN public.Posts post
  ON post.CommunityId = seed.CommunityId
 AND post.AuthorId = seed.AuthorId
 AND post.Section = seed.Section
 AND post.Content = seed.Content
WHERE comment_seed.CommenterId <> seed.AuthorId
  AND NOT EXISTS (
      SELECT 1
      FROM public.Comments existing
      WHERE existing.PostId = post.PostId
        AND existing.UserId = comment_seed.CommenterId
        AND existing.ParentCommentId IS NULL
        AND existing.Content = comment_seed.Content
  );

COMMIT;
