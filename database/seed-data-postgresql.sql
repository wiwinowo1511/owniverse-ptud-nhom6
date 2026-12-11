-- Du lieu mau Owniverse cho PostgreSQL / Neon
-- Chay sau create-database-postgresql.sql
BEGIN;

-- Tai khoan nghe si
INSERT INTO
  public.Users (Email, PasswordHash, FullName, Role, Status)
VALUES
  (
    'kairo@owniverse.vn',
    'LOCKED_IMPORT_KAIRO',
    'KAIRO',
    'Artist',
    'Locked'
  ),
  (
    'mira@owniverse.vn',
    'LOCKED_IMPORT_MIRA',
    'MIRA',
    'Artist',
    'Locked'
  ),
  (
    'rhea@owniverse.vn',
    'LOCKED_IMPORT_RHEA',
    'RHEA',
    'Artist',
    'Locked'
  ) ON CONFLICT (Email) DO NOTHING;

INSERT INTO
  public.Artists (
    UserId,
    Name,
    Slug,
    Bio,
    Style,
    AvatarUrl,
    CoverUrl
  )
SELECT
  u.UserId,
  v.Name,
  v.Slug,
  v.Bio,
  v.Style,
  v.AvatarUrl,
  v.CoverUrl
FROM
  (
    VALUES
      (
        'kairo@owniverse.vn',
        'KAIRO',
        'kairo',
        'KAIRO là nam ca sĩ solo người Việt Nam theo đuổi Pop, R&B và Dance-pop hiện đại. Với hình tượng trẻ trung, tinh nghịch cùng nguồn năng lượng tích cực, anh mang đến những màn trình diễn cuốn hút và gần gũi.',
        'Pop / R&B / Dance-pop',
        'images/artists/Kairo-01.png',
        'images/banners/Kairo-banner.png'
      ),
      (
        'mira@owniverse.vn',
        'MIRA',
        'mira',
        'MIRA là nữ ca sĩ solo theo đuổi V-Pop và Dance-pop với hình ảnh trẻ trung, ngọt ngào. Sở hữu chất giọng trong trẻo cùng nguồn năng lượng tích cực, cô luôn mang đến màu sắc tươi sáng trong âm nhạc.',
        'V-Pop / Dance-pop',
        'images/artists/Mira-01.png',
        'images/banners/Mira-banner.png'
      ),
      (
        'rhea@owniverse.vn',
        'RHEA',
        'rhea',
        'RHEA là nữ nghệ sĩ solo theo đuổi Dark Pop, Hip-hop và Alternative R&B. Với hình tượng mạnh mẽ, sắc sảo và cá tính độc lập, cô tạo nên dấu ấn riêng thông qua âm nhạc và phong cách nghệ thuật khác biệt.',
        'Dark Pop / Hip-hop / Alternative R&B',
        'images/artists/Rhea-01.png',
        'images/banners/Rhea-banner.png'
      )
  ) AS v(
    Email,
    Name,
    Slug,
    Bio,
    Style,
    AvatarUrl,
    CoverUrl
  )
  JOIN public.Users u ON u.Email = v.Email ON CONFLICT (Slug) DO
UPDATE
SET
  Name = EXCLUDED.Name,
  Bio = EXCLUDED.Bio,
  Style = EXCLUDED.Style,
  AvatarUrl = EXCLUDED.AvatarUrl,
  CoverUrl = EXCLUDED.CoverUrl;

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
FROM public.Artists artist
WHERE public.Artists.ArtistId = artist.ArtistId
  AND LOWER(artist.Slug) = 'mira'
  AND NOT EXISTS (
      SELECT 1
      FROM public.artistapidata api
      WHERE api.artistid = artist.ArtistId
  );

-- Add KAIRO and RHEA Facebook links without replacing their other social links.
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

-- Tai khoan khach hang demo
INSERT INTO
  public.Users (Email, PasswordHash, FullName, Role, Status)
VALUES
  (
    'customer@owniverse.com',
    'AQAAAAIAAYagAAAAEHKn423aZR+aOefrHKYiX38ifhzsNas4FGS7TWfFnMtLU6yoQyE32ilwbsXjGhQOlw==',
    'Khách hàng demo',
    'Customer',
    'Active'
  ) ON CONFLICT (Email) DO NOTHING;

INSERT INTO
  public.Categories (Name, Slug)
VALUES
  ('Áo thun', 'ao-thun'),
  ('Áo hoodie', 'ao-khoac'),
  ('Quần dài', 'quan-dai'),
  ('Quần short', 'quan-short'),
  ('Dây đeo', 'day-deo'),
  ('Móc khóa', 'moc-khoa'),
  ('Card', 'card'),
  ('Photocard', 'photocard'),
  ('Phone case', 'phone-case'),
  ('Pin cài', 'pin-cai'),
  ('Sticker', 'sticker'),
  ('Túi tote', 'tui-tote'),
  ('Túi đeo chéo', 'tui-deo-cheo'),
  ('Album', 'album'),
  ('Lightstick', 'lightstick') ON CONFLICT (Slug) DO NOTHING;

INSERT INTO
  public.Products (
    ArtistId,
    CategoryId,
    Name,
    Slug,
    Description,
    BasePrice
  )
SELECT
  a.ArtistId,
  c.CategoryId,
  v.Name,
  'owniverse-js-' || v.Id,
  v.Description,
  v.Price
FROM
  (
    VALUES
      (
        1,
        'Áo thun Signature - Kairo',
        'Áo thun cotton dày dặn, form oversize, thiết kế logo Signature đường chỉ nổi hiện đại.',
        450000,
        'ao-thun',
        'kairo'
      ),
      (
        2,
        'Album After Dark - Rhea',
        'Album After Dark của Rhea phiên bản vật lý, kèm photobook, poster và photocard ngẫu nhiên. Số lượng có hạn.',
        549000,
        'album',
        'rhea'
      ),
      (
        3,
        'Sticker họa tiết - Mira',
        'Bộ sticker họa tiết do Mira thiết kế, chất liệu vinyl chống nước, dán được lên laptop, sổ tay và bình nước.',
        80000,
        'sticker',
        'mira'
      ),
      (
        4,
        'Hoodie Signature - Kairo',
        'Hoodie nỉ bông dày, mũ hai lớp, logo Signature thêu ở ngực. Giữ ấm tốt, form oversize dễ phối đồ.',
        900000,
        'ao-khoac',
        'kairo'
      ),
      (
        5,
        'Áo thun Vanta Club',
        'Áo thun Vanta Club của Rhea với họa tiết in kỹ thuật cao, bền màu sau nhiều lần giặt. Chất cotton mềm, thấm hút tốt.',
        600000,
        'ao-thun',
        'rhea'
      ),
      (
        6,
        'Móc khóa Acrylic - Mira',
        'Móc khóa acrylic trong suốt in hình Mira hai mặt, kèm khoen kim loại chắc chắn. Nhỏ gọn, dễ treo lên túi hoặc chùm chìa khóa.',
        100000,
        'moc-khoa',
        'mira'
      ),
      (
        7,
        'Túi tote Signature - Kairo',
        'Túi tote canvas dày in logo Signature, có túi nhỏ bên trong và quai đeo vai thoải mái. Phù hợp đi học, đi làm và đi chơi.',
        250000,
        'tui-tote',
        'kairo'
      ),
      (
        8,
        'Album Beyond the Star - Mira',
        'Album Beyond the Star của Mira phiên bản vật lý, gồm đĩa, photobook và thẻ ảnh. Thiết kế bìa độc quyền của Owniverse.',
        499000,
        'album',
        'mira'
      ),
      (
        9,
        'Single Album First Light - Kairo',
        'Single album đầu tay First Light phát hành ngày 21.06.2024 đánh dấu màn debut chính thức của Kairo. Kèm photobook và 2 photocard, 1 sticker, 1 post card, 1 CD, 1 giấy lyrics.',
        350000,
        'album',
        'kairo'
      ),
      (
        10,
        'Mini Album BLUEPRINT - Kairo',
        'First mini album BLUEPRINT phát hành năm 2025. Kèm photobook và 1 card, 1 photostrip, 1 giấy lyrics, 1 CD.',
        480000,
        'album',
        'kairo'
      ),
      (
        11,
        'Full Album Shiny Paradise - Kairo',
        'First Full Album Shiny Paradise phát hành năm 2026. Bản vật lý cao cấp kèm đĩa CD, 2 card, sách ảnh 100 trang, 1 bookmark và 1 giấy lyrics.',
        620000,
        'album',
        'kairo'
      ),
      (
        12,
        'Debut Single First Bloom - Mira',
        'Single ra mắt năm 2023 với title track First Bloom, mang phong cách tươi mới, mộng mơ và tràn đầy năng lượng tuổi trẻ của MIRA. Gồm photobook, 2 card, 1 sticker, 1 giấy lyrics và 1 CD.',
        350000,
        'album',
        'mira'
      ),
      (
        13,
        '1st Mini Album Summer in My Pocket - Mira',
        'Mini album đầu tay phát hành năm 2024 với ca khúc chủ đề Summer Diary. Concept mùa hè đầy màu sắc, rực rỡ và năng động. Gồm photobook, 1 card, 1 bookmark, 1 giấy lyrics và 1 CD.',
        480000,
        'album',
        'mira'
      ),
      (
        14,
        '1st Mini Album OUT OF FRAME - Rhea',
        'Mini album thứ hai của Rhea phát hành tháng 05/2025, mang màu sắc âm nhạc đột phá và phong cách cá tính không giới hạn. Gồm photobook, 1 card và 1 CD.',
        520000,
        'album',
        'rhea'
      ),
      (
        15,
        'Special Album ECLIPSE - Rhea',
        'Special album của Rhea tên ECLIPSE, mang màu sắc âm nhạc đột phá và phong cách cá tính không giới hạn. Gồm photobook, 1 card và 1 CD.',
        520000,
        'album',
        'rhea'
      ),
      (
        16,
        'Lightstick Official Kairo Ver 1',
        'Gậy cổ vũ chính thức của Kairo, đổi 16 màu đèn LED kết nối Bluetooth đồng bộ hiệu ứng theo nhạc tại concert.',
        1050000,
        'lightstick',
        'kairo'
      ),
      (
        17,
        'Lightstick Official Mira Star Wand',
        'Lightstick hình ngôi sao phát sáng kết hợp hiệu ứng kim tuyến của Mira, kèm dây đeo cổ tay và hộp sang trọng.',
        980000,
        'lightstick',
        'mira'
      ),
      (
        18,
        'Lightstick Official Rhea Eclipse Torch',
        'Lightstick chính thức của Rhea mang hình tượng ngọn đuốc mờ ảo, đèn đổi màu cảm ứng và hỗ trợ kết nối không dây.',
        1020000,
        'lightstick',
        'rhea'
      ),
      (
        19,
        'Quần dài Jogger Kairo Streetwise',
        'Quần jogger thun nỉ thêu chữ Signature bên hông, bo gấu thời trang, phù hợp phong cách street style năng động.',
        750000,
        'quan-dai',
        'kairo'
      ),
      (
        20,
        'Quần short Unisex Rhea Vanta',
        'Quần short chất liệu dù micro cao cấp, thoáng mát, cạp co giãn thoải mái thích hợp cho các hoạt động ngoài trời.',
        450000,
        'quan-short',
        'rhea'
      ),
      (
        21,
        'Dây đeo thẻ Lanyard Kairo Tour',
        'Dây đeo cổ bằng vải polyester in chuyển nhiệt họa tiết Kairo Tour, kèm móc khóa kim loại xoay 360 độ tiện dùng.',
        120000,
        'day-deo',
        'kairo'
      ),
      (
        22,
        'Bộ Photocard Độc Quyền Rhea (5 tấm)',
        'Bộ 5 card bo góc in ảnh selfie nét cao của Rhea, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.',
        150000,
        'photocard',
        'rhea'
      ),
      (
        23,
        'Bộ Photocard Độc Quyền Kairo (5 tấm)',
        'Bộ 5 card bo góc in ảnh selfie nét cao của Kairo, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.',
        150000,
        'photocard',
        'kairo'
      ),
      (
        24,
        'Bộ Photocard Độc Quyền Mira (5 tấm)',
        'Bộ 5 card bo góc in ảnh selfie nét cao của Mira, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.',
        150000,
        'photocard',
        'mira'
      ),
      (
        25,
        'Ốp lưng Phone Case Kairo Cyber',
        'Ốp lưng silicone dẻo viền chống sốc, mặt lưng in nổi graphic Kairo Cyber sắc nét bảo vệ máy tối đa.',
        180000,
        'phone-case',
        'kairo'
      ),
      (
        26,
        'Pin cài áo Kim Loại Mira Badge',
        'Huy hiệu pin cài bằng kim loại đúc mạ niken, phủ keo bảo vệ bóng đẹp, dùng để cài balo, áo hoặc nón.',
        90000,
        'pin-cai',
        'mira'
      ),
      (
        27,
        'Túi đeo chéo Mini Crossbody Rhea',
        'Túi đeo chéo nhỏ gọn chất liệu chống nước, nhiều ngăn khóa tiện lợi, thêu logo nổi Rhea ở mặt trước.',
        380000,
        'tui-deo-cheo',
        'rhea'
      )
  ) AS v(
    Id,
    Name,
    Description,
    Price,
    CategorySlug,
    ArtistSlug
  )
  JOIN public.Artists a ON a.Slug = v.ArtistSlug
  JOIN public.Categories c ON c.Slug = v.CategorySlug ON CONFLICT (Slug) DO
UPDATE
SET
  Name = EXCLUDED.Name,
  ArtistId = EXCLUDED.ArtistId,
  CategoryId = EXCLUDED.CategoryId,
  Description = EXCLUDED.Description,
  BasePrice = EXCLUDED.BasePrice;

-- Anh san pham: tao 4 duong dan anh cho moi san pham
INSERT INTO
  public.ProductImages (ProductId, ImageUrl, IsPrimary, SortOrder)
SELECT
  p.ProductId,
  'images/products/' || CASE
    WHEN n.Seq = 1 AND v.Id = 3 THEN 'Mira-Sticker'
    WHEN n.Seq = 1 AND v.Id = 8 THEN 'mira-album'
    ELSE v.Prefix
  END || '-' || lpad(n.Seq :: text, 2, '0') || CASE
    WHEN n.Seq = 1 THEN v.FirstExt
    ELSE '.png'
  END,
  n.Seq = 1,
  n.Seq -1
FROM
  (
    VALUES
      (1, 'Kairo-ao-thun', '.jpg'),
      (2, 'rhea-album', '.png'),
      (3, 'Mira-sticker', '.jpg'),
      (4, 'Kairo-Hoodie', '.jpg'),
      (5, 'rhea-ao-thun', '.png'),
      (6, 'Mira-moc-khoa', '.jpg'),
      (7, 'Kairo-tui-tote', '.png'),
      (8, 'Mira-album', '.png'),
      (9, 'kairo-debut-album', '.png'),
      (10, 'kairo-mini-album', '.png'),
      (11, 'kairo-full-album', '.png'),
      (12, 'mira-debut-album', '.png'),
      (13, 'mira-mini-album', '.png'),
      (14, 'Rhea-mini-album', '.png'),
      (15, 'Rhea-special-album', '.png'),
      (16, 'Kairo-lightstick', '.png'),
      (17, 'Mira-lightstick', '.png'),
      (18, 'Rhea-lightstick', '.png'),
      (19, 'Kairo-quan-dai', '.png'),
      (20, 'Rhea-quan-short', '.png'),
      (21, 'Kairo-lanyard', '.png'),
      (22, 'Rhea-photocard', '.png'),
      (23, 'Kairo-photocard', '.png'),
      (24, 'Mira-photocard', '.png'),
      (25, 'Kairo-phone-case', '.png'),
      (26, 'Mira-pin-cai', '.png'),
      (27, 'Rhea-tui-deo-cheo', '.png')
  ) v(Id, Prefix, FirstExt)
  JOIN public.Products p ON p.Slug = 'owniverse-js-' || v.Id
  CROSS JOIN generate_series(1, 4) AS n(Seq)
WHERE
  NOT EXISTS (
    SELECT
      1
    FROM
      public.ProductImages old
    WHERE
      old.ProductId = p.ProductId
      AND old.ImageUrl = 'images/products/' || CASE
        WHEN n.Seq = 1 AND v.Id = 3 THEN 'Mira-Sticker'
        WHEN n.Seq = 1 AND v.Id = 8 THEN 'mira-album'
        ELSE v.Prefix
      END || '-' || lpad(n.Seq :: text, 2, '0') || CASE
        WHEN n.Seq = 1 THEN v.FirstExt
        ELSE '.png'
      END
  );

INSERT INTO
  public.ProductVariants (ProductId, Sku, StockQuantity)
SELECT
  p.ProductId,
  'OWN-JS-' || v.Id,
  100
FROM
  (
    VALUES
      (1),
      (2),
      (3),
      (4),
      (5),
      (6),
      (7),
      (8),
      (9),
      (10),
      (11),
      (12),
      (13),
      (14),
      (15),
      (16),
      (17),
      (18),
      (19),
      (20),
      (21),
      (22),
      (23),
      (24),
      (25),
      (26),
      (27)
  ) v(Id)
  JOIN public.Products p ON p.Slug = 'owniverse-js-' || v.Id
WHERE
  NOT EXISTS (
    SELECT
      1
    FROM
      public.ProductVariants x
    WHERE
      x.ProductId = p.ProductId
  );

INSERT INTO
  public.Communities (ArtistId, Name, Description)
SELECT
  a.ArtistId,
  a.Name || ' Community',
  'Cộng đồng chính thức của ' || a.Name
FROM
  public.Artists a
WHERE
  a.Slug IN ('kairo', 'mira', 'rhea') ON CONFLICT (ArtistId) DO NOTHING;

-- Thành viên mẫu bị khóa, không dùng để đăng nhập; mỗi cộng đồng có 100/110/120 thành viên.
WITH member_seeds AS (
  SELECT 'kairo'::TEXT AS ArtistSlug, member_number
  FROM generate_series(1, 100) AS source(member_number)
  UNION ALL
  SELECT 'mira'::TEXT, member_number
  FROM generate_series(1, 110) AS source(member_number)
  UNION ALL
  SELECT 'rhea'::TEXT, member_number
  FROM generate_series(1, 120) AS source(member_number)
)
INSERT INTO public.Users (Email, PasswordHash, FullName, Role, Status)
SELECT
  'seed.member.' || member_seeds.ArtistSlug || '.' || lpad(member_seeds.member_number::TEXT, 3, '0')
    || '@members.owniverse.invalid',
  'LOCKED_COMMUNITY_SEED',
  upper(member_seeds.ArtistSlug) || ' Fan ' || lpad(member_seeds.member_number::TEXT, 3, '0'),
  'Customer',
  'Locked'
FROM member_seeds
ON CONFLICT (Email) DO NOTHING;

WITH member_seeds AS (
  SELECT 'kairo'::TEXT AS ArtistSlug, member_number
  FROM generate_series(1, 100) AS source(member_number)
  UNION ALL
  SELECT 'mira'::TEXT, member_number
  FROM generate_series(1, 110) AS source(member_number)
  UNION ALL
  SELECT 'rhea'::TEXT, member_number
  FROM generate_series(1, 120) AS source(member_number)
)
INSERT INTO public.CommunityMembers (CommunityId, UserId)
SELECT community.CommunityId, member.UserId
FROM member_seeds
JOIN public.Artists artist ON artist.Slug = member_seeds.ArtistSlug
JOIN public.Communities community ON community.ArtistId = artist.ArtistId
JOIN public.Users member
  ON member.Email = 'seed.member.' || member_seeds.ArtistSlug || '.'
    || lpad(member_seeds.member_number::TEXT, 3, '0') || '@members.owniverse.invalid'
ON CONFLICT (CommunityId, UserId) DO NOTHING;

INSERT INTO public.ArtistEvents
  (ArtistId, Title, Type, DateLabel, Status, Description, ImageUrl, Link, SortOrder)
SELECT artist.ArtistId, event.Title, event.Type, event.DateLabel, event.Status,
       event.Description, event.ImageUrl, event.Link, event.SortOrder
FROM public.Artists artist
JOIN (
  VALUES
    ('kairo', 'KALEO Streaming Party – First Light', 'Hoạt động cộng đồng',
     '01.11.2026 – 15.11.2026', 'ongoing',
     'Cùng KALEO tham gia chiến dịch nghe nhạc và chia sẻ digital single First Light, lan tỏa những giai điệu đầu tiên trong hành trình âm nhạc của KAIRO.',
     'images/event/kairo-streaming-party.png', '#', 0),
    ('kairo', 'KAIRO – Shiny Paradise Fan Meeting', 'Fan Meeting',
     '28.11.2026', 'upcoming',
     'Buổi gặp gỡ đặc biệt dành cho KAIRO và KALEO với những màn trình diễn trực tiếp, giao lưu cùng người hâm mộ và nhiều hoạt động tương tác thú vị.',
     'images/event/kairo-shiny-paradise-fan-meeting.png', '#', 1),
    ('kairo', 'BLUEPRINT – Mini Album Showcase', 'Showcase',
     '20.09.2026', 'ended',
     'Sự kiện showcase giới thiệu mini album BLUEPRINT, đánh dấu một cột mốc đáng nhớ trong hành trình trưởng thành về âm nhạc và phong cách biểu diễn của KAIRO.',
     'images/event/kairo-blueprint-showcase.png', '#', 2),
    ('mira', 'MIEL Streaming Party – ORBIT', 'STREAMING PROJECT',
     '05.11.2026 – 15.11.2026', 'ongoing',
     'Dự án streaming do cộng đồng MIEL tổ chức nhằm lan tỏa ca khúc "Orbit" và ủng hộ hành trình âm nhạc của MIRA.',
     'images/event/mira-streaming-party.png', '#', 0),
    ('mira', 'MIRA – THE NEXT CHAPTER', 'FIRST SOLO CONCERT',
     '29.11.2026', 'upcoming',
     'Concert solo đầu tiên của MIRA, hứa hẹn mang đến những màn trình diễn đặc biệt cùng các ca khúc nổi bật trong hành trình âm nhạc của cô.',
     'images/event/mira-the-next-chapter.png', '#', 1),
    ('mira', 'BEYOND THE STARS – Listening Party', 'ALBUM EVENT',
     '20.09.2026', 'ended',
     'Sự kiện nghe album "Beyond the Stars" dành cho người hâm mộ, cùng khám phá những giai điệu và câu chuyện phía sau ca khúc "Orbit".',
     'images/event/mira-beyond-the-stars.png', '#', 2),
    ('rhea', 'ECLIPSE – Comeback Streaming Project', 'Hoạt động cộng đồng',
     '05.11.2026 – 15.11.2026', 'ongoing',
     'Cùng VANTA tham gia chiến dịch nghe nhạc và chia sẻ dự án ECLIPSE, lan tỏa sản phẩm âm nhạc mới của RHEA trên các nền tảng trực tuyến.',
     'images/event/rhea-eclipse-comback-streaming-project.png', '#', 0),
    ('rhea', 'RHEA – ECLIPSE Showcase', 'Showcase',
     '22.11.2026', 'upcoming',
     'Sự kiện giới thiệu dự án ECLIPSE với những màn trình diễn trực tiếp, chia sẻ về quá trình sản xuất âm nhạc và giao lưu cùng người hâm mộ.',
     'images/event/rhea-eclipse-showcase.png', '#', 1),
    ('rhea', 'OUT OF FRAME – Special Fan Event', 'Fan Event',
     '20.09.2026', 'ended',
     'Sự kiện đặc biệt dành cho VANTA nhân dịp phát hành mini album OUT OF FRAME, với các hoạt động giao lưu và trải nghiệm merchandise độc quyền.',
     'images/event/rhea-out-of-frame.png', '#', 2)
) AS event(ArtistSlug, Title, Type, DateLabel, Status, Description, ImageUrl, Link, SortOrder)
  ON artist.Slug = event.ArtistSlug
ON CONFLICT (ArtistId, SortOrder) DO UPDATE SET
  Title = EXCLUDED.Title,
  Type = EXCLUDED.Type,
  DateLabel = EXCLUDED.DateLabel,
  Status = EXCLUDED.Status,
  Description = EXCLUDED.Description,
  ImageUrl = EXCLUDED.ImageUrl,
  Link = EXCLUDED.Link;

WITH sample_posts("ArtistSlug", "Section", "MemberNumber", "Content", "ImageUrl") AS (
  VALUES
    ('kairo', 'Fan', 1, 'Mình nghe First Light mỗi ngày, rất thích năng lượng của KAIRO!', 'images/event/kairo-streaming-party.png'),
    ('kairo', 'Artist', NULL::INT, 'Chào KALEO! Cảm ơn mọi người đã luôn đồng hành cùng KAIRO.', 'images/artists/Kairo-01.png'),
    ('mira', 'Fan', 1, 'Orbit là ca khúc mình nghe nhiều nhất tuần này.', 'images/event/mira-streaming-party.png'),
    ('mira', 'Artist', NULL::INT, 'Cảm ơn MIEL đã luôn ủng hộ MIRA. Hẹn gặp mọi người tại concert nhé!', 'images/artists/Mira-01.png'),
    ('rhea', 'Fan', 1, 'ECLIPSE nghe cuốn quá, mong chờ showcase của RHEA!', 'images/event/rhea-eclipse-showcase.png'),
    ('rhea', 'Artist', NULL::INT, 'VANTA ơi, cùng chờ đón hành trình ECLIPSE nhé!', 'images/artists/Rhea-01.png')
)
INSERT INTO public.Posts (CommunityId, AuthorId, Section, Content)
SELECT community.CommunityId,
       author.UserId,
       sample_posts."Section",
       sample_posts."Content"
FROM sample_posts
JOIN public.Artists artist ON artist.Slug = sample_posts."ArtistSlug"
JOIN public.Communities community ON community.ArtistId = artist.ArtistId
LEFT JOIN public.Users fan_member
  ON sample_posts."Section" = 'Fan'
  AND fan_member.Email = 'seed.member.' || sample_posts."ArtistSlug" || '.'
    || lpad(sample_posts."MemberNumber"::TEXT, 3, '0') || '@members.owniverse.invalid'
JOIN public.Users author
  ON author.UserId = CASE
    WHEN sample_posts."Section" = 'Artist' THEN artist.UserId
    ELSE fan_member.UserId
  END
WHERE NOT EXISTS (
  SELECT 1
  FROM public.Posts existing
  WHERE existing.CommunityId = community.CommunityId
    AND existing.AuthorId = author.UserId
    AND existing.Section = sample_posts."Section"
    AND existing.Content = sample_posts."Content"
);

WITH sample_posts("ArtistSlug", "Section", "MemberNumber", "Content", "ImageUrl") AS (
  VALUES
    ('kairo', 'Fan', 1, 'Mình nghe First Light mỗi ngày, rất thích năng lượng của KAIRO!', 'images/event/kairo-streaming-party.png'),
    ('kairo', 'Artist', NULL::INT, 'Chào KALEO! Cảm ơn mọi người đã luôn đồng hành cùng KAIRO.', 'images/artists/Kairo-01.png'),
    ('mira', 'Fan', 1, 'Orbit là ca khúc mình nghe nhiều nhất tuần này.', 'images/event/mira-streaming-party.png'),
    ('mira', 'Artist', NULL::INT, 'Cảm ơn MIEL đã luôn ủng hộ MIRA. Hẹn gặp mọi người tại concert nhé!', 'images/artists/Mira-01.png'),
    ('rhea', 'Fan', 1, 'ECLIPSE nghe cuốn quá, mong chờ showcase của RHEA!', 'images/event/rhea-eclipse-showcase.png'),
    ('rhea', 'Artist', NULL::INT, 'VANTA ơi, cùng chờ đón hành trình ECLIPSE nhé!', 'images/artists/Rhea-01.png')
),
resolved_posts AS (
  SELECT community.CommunityId, author.UserId AS AuthorId,
         sample_posts."Section", sample_posts."Content", sample_posts."ImageUrl"
  FROM sample_posts
  JOIN public.Artists artist ON artist.Slug = sample_posts."ArtistSlug"
  JOIN public.Communities community ON community.ArtistId = artist.ArtistId
  LEFT JOIN public.Users fan_member
    ON sample_posts."Section" = 'Fan'
    AND fan_member.Email = 'seed.member.' || sample_posts."ArtistSlug" || '.'
      || lpad(sample_posts."MemberNumber"::TEXT, 3, '0') || '@members.owniverse.invalid'
  JOIN public.Users author
    ON author.UserId = CASE
      WHEN sample_posts."Section" = 'Artist' THEN artist.UserId
      ELSE fan_member.UserId
    END
)
INSERT INTO public.PostMedia (PostId, MediaType, MediaUrl, SortOrder)
SELECT post.PostId, 'Image', resolved_posts."ImageUrl", 0
FROM resolved_posts
JOIN public.Posts post
  ON post.CommunityId = resolved_posts.CommunityId
  AND post.AuthorId = resolved_posts.AuthorId
  AND post.Section = resolved_posts."Section"
  AND post.Content = resolved_posts."Content"
WHERE NOT EXISTS (
  SELECT 1
  FROM public.PostMedia existing
  WHERE existing.PostId = post.PostId AND existing.MediaUrl = resolved_posts."ImageUrl"
);

CREATE TEMP TABLE seeded_community_posts ON COMMIT DROP AS
SELECT post.PostId, post.CommunityId, post.AuthorId, post.Section, artist.Slug AS ArtistSlug
FROM public.Posts post
JOIN public.Communities community ON community.CommunityId = post.CommunityId
JOIN public.Artists artist ON artist.ArtistId = community.ArtistId
WHERE post.Content IN (
  'Mình nghe First Light mỗi ngày, rất thích năng lượng của KAIRO!',
  'Chào KALEO! Cảm ơn mọi người đã luôn đồng hành cùng KAIRO.',
  'Orbit là ca khúc mình nghe nhiều nhất tuần này.',
  'Cảm ơn MIEL đã luôn ủng hộ MIRA. Hẹn gặp mọi người tại concert nhé!',
  'ECLIPSE nghe cuốn quá, mong chờ showcase của RHEA!',
  'VANTA ơi, cùng chờ đón hành trình ECLIPSE nhé!'
);

INSERT INTO public.PostLikes (PostId, UserId)
SELECT sample.PostId, member.UserId
FROM seeded_community_posts sample
CROSS JOIN generate_series(2, 4) AS liker(MemberNumber)
JOIN public.Users member
  ON member.Email = 'seed.member.' || sample.ArtistSlug || '.'
    || lpad(liker.MemberNumber::TEXT, 3, '0') || '@members.owniverse.invalid'
WHERE member.UserId <> sample.AuthorId
ON CONFLICT (PostId, UserId) DO NOTHING;

INSERT INTO public.Comments (PostId, UserId, Content)
SELECT sample.PostId, member.UserId,
       CASE commenter.MemberNumber
         WHEN 5 THEN 'Mình cũng rất thích, cảm ơn bạn đã chia sẻ!'
         ELSE 'Hy vọng sẽ có thêm nhiều cập nhật như thế này.'
       END
FROM seeded_community_posts sample
CROSS JOIN generate_series(5, 6) AS commenter(MemberNumber)
JOIN public.Users member
  ON member.Email = 'seed.member.' || sample.ArtistSlug || '.'
    || lpad(commenter.MemberNumber::TEXT, 3, '0') || '@members.owniverse.invalid'
WHERE NOT EXISTS (
  SELECT 1
  FROM public.Comments existing
  WHERE existing.PostId = sample.PostId
    AND existing.UserId = member.UserId
    AND existing.Content = CASE commenter.MemberNumber
      WHEN 5 THEN 'Mình cũng rất thích, cảm ơn bạn đã chia sẻ!'
      ELSE 'Hy vọng sẽ có thêm nhiều cập nhật như thế này.'
    END
);

INSERT INTO public.Notifications (UserId, ActorId, Type, PostId)
SELECT sample.AuthorId, actor.UserId, 'PostLike', sample.PostId
FROM seeded_community_posts sample
CROSS JOIN generate_series(2, 4) AS like_member(MemberNumber)
JOIN public.Users actor
  ON actor.Email = 'seed.member.' || sample.ArtistSlug || '.'
    || lpad(like_member.MemberNumber::TEXT, 3, '0') || '@members.owniverse.invalid'
JOIN public.PostLikes post_like ON post_like.PostId = sample.PostId AND post_like.UserId = actor.UserId
WHERE sample.AuthorId <> actor.UserId
  AND NOT EXISTS (
    SELECT 1
    FROM public.Notifications existing
    WHERE existing.UserId = sample.AuthorId
      AND existing.ActorId = actor.UserId
      AND existing.Type = 'PostLike'
      AND existing.PostId = sample.PostId
      AND existing.CommentId IS NULL
      AND existing.OrderId IS NULL
      AND existing.CommunityId IS NULL
  );

INSERT INTO public.Notifications (UserId, ActorId, Type, PostId, CommentId)
SELECT sample.AuthorId, actor.UserId, 'PostComment', sample.PostId, comment.CommentId
FROM seeded_community_posts sample
JOIN public.Comments comment ON comment.PostId = sample.PostId
JOIN public.Users actor ON actor.UserId = comment.UserId
WHERE actor.Email IN (
  'seed.member.' || sample.ArtistSlug || '.005@members.owniverse.invalid',
  'seed.member.' || sample.ArtistSlug || '.006@members.owniverse.invalid'
)
  AND NOT EXISTS (
    SELECT 1
    FROM public.Notifications existing
    WHERE existing.UserId = sample.AuthorId
      AND existing.ActorId = actor.UserId
      AND existing.Type = 'PostComment'
      AND existing.PostId = sample.PostId
      AND existing.CommentId = comment.CommentId
      AND existing.OrderId IS NULL
      AND existing.CommunityId IS NULL
  );

INSERT INTO public.Notifications (UserId, ActorId, Type, CommunityId)
SELECT artist.UserId, member.UserId, 'CommunityJoined', community.CommunityId
FROM public.Artists artist
JOIN public.Communities community ON community.ArtistId = artist.ArtistId
JOIN public.Users member
  ON member.Email = 'seed.member.' || artist.Slug || '.007@members.owniverse.invalid'
WHERE artist.Slug IN ('kairo', 'mira', 'rhea')
  AND NOT EXISTS (
    SELECT 1
    FROM public.Notifications existing
    WHERE existing.UserId = artist.UserId
      AND existing.ActorId = member.UserId
      AND existing.Type = 'CommunityJoined'
      AND existing.CommunityId = community.CommunityId
  );

INSERT INTO
  public.PaymentMethods (Code, Name)
VALUES
  ('COD', 'Thanh toán khi nhận hàng'),
  ('BANK_TRANSFER', 'Chuyển khoản ngân hàng'),
  ('MOMO', 'Ví MoMo'),
  ('VNPAY', 'VNPay') ON CONFLICT (Code) DO NOTHING;

INSERT INTO
  public.ShippingMethods (Code, Name, Description)
VALUES
  (
    'STANDARD',
    'Giao hàng tiêu chuẩn',
    'Phí và thời gian giao hàng sẽ được cập nhật'
  ),
  (
    'EXPRESS',
    'Giao hàng nhanh',
    'Phí và thời gian giao hàng sẽ được cập nhật'
  ) ON CONFLICT (Code) DO NOTHING;

-- Coupon không hết hạn dùng NULL; thời điểm sale cố định dùng UTC+07 (Asia/Ho_Chi_Minh).
-- SAVE10 dùng ngưỡng 500000.01 để biểu diễn điều kiện OrderAmount > 500000
-- với kiểu DECIMAL(18,2), khi so sánh mức đơn tối thiểu theo >=.
INSERT INTO public.Coupons
  (Code, DiscountType, DiscountValue, MinOrderAmount, UsageLimit, StartsAt, ExpiresAt, IsActive)
SELECT coupon.Code, coupon.DiscountType, coupon.DiscountValue, coupon.MinOrderAmount,
       coupon.UsageLimit, coupon.StartsAt, coupon.ExpiresAt, coupon.IsActive
FROM (
  VALUES
    ('SAVE10', 'Percent', 10::DECIMAL(18,2), 500000.01::DECIMAL(18,2), 100::INT,
     CURRENT_TIMESTAMP, NULL::TIMESTAMP WITH TIME ZONE, TRUE),
    ('SAVE20', 'Percent', 20::DECIMAL(18,2), 800000.00::DECIMAL(18,2), 100::INT,
     CURRENT_TIMESTAMP, NULL::TIMESTAMP WITH TIME ZONE, TRUE)
) AS coupon(Code, DiscountType, DiscountValue, MinOrderAmount, UsageLimit, StartsAt, ExpiresAt, IsActive)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.Coupons existing
  WHERE existing.Code = coupon.Code
)
ON CONFLICT (Code) DO NOTHING;

-- SALE1212 dùng MinOrderAmount mặc định của schema; không đặt ngưỡng đơn tối thiểu.
INSERT INTO public.Coupons
  (Code, DiscountType, DiscountValue, UsageLimit, StartsAt, ExpiresAt, IsActive)
SELECT
  'SALE1212',
  'Percent',
  20,
  NULL,
  TIMESTAMPTZ '2026-12-12 00:00:00+07:00',
  TIMESTAMPTZ '2026-12-13 00:00:00+07:00',
  TRUE
WHERE NOT EXISTS (
  SELECT 1
  FROM public.Coupons existing
  WHERE existing.Code = 'SALE1212'
)
ON CONFLICT (Code) DO NOTHING;

COMMIT;
