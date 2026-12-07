-- Add products 14-27 from js/pages/products.js and set stock for this catalog.
-- Existing ProductIds are preserved; products are matched by the stable owniverse-js-{id} slug.
DO $$
BEGIN
  INSERT INTO public.Categories (Name, Slug)
  VALUES ('Photocard', 'photocard')
  ON CONFLICT (Slug) DO NOTHING;

  INSERT INTO public.Products
    (ArtistId, CategoryId, Name, Slug, Description, BasePrice)
  SELECT artist.ArtistId,
         category.CategoryId,
         product.Name,
         'owniverse-js-' || product.Id,
         product.Description,
         product.Price
  FROM (
    VALUES
      (14, '1st Mini Album OUT OF FRAME - Rhea', 'Mini album thứ hai của Rhea phát hành tháng 05/2025, mang màu sắc âm nhạc đột phá và phong cách cá tính không giới hạn. Gồm photobook, 1 card và 1 CD.', 520000, 'album', 'rhea'),
      (15, 'Special Album ECLIPSE - Rhea', 'Special album của Rhea tên ECLIPSE, mang màu sắc âm nhạc đột phá và phong cách cá tính không giới hạn. Gồm photobook, 1 card và 1 CD.', 520000, 'album', 'rhea'),
      (16, 'Lightstick Official Kairo Ver 1', 'Gậy cổ vũ chính thức của Kairo, đổi 16 màu đèn LED kết nối Bluetooth đồng bộ hiệu ứng theo nhạc tại concert.', 1050000, 'lightstick', 'kairo'),
      (17, 'Lightstick Official Mira Star Wand', 'Lightstick hình ngôi sao phát sáng kết hợp hiệu ứng kim tuyến của Mira, kèm dây đeo cổ tay và hộp sang trọng.', 980000, 'lightstick', 'mira'),
      (18, 'Lightstick Official Rhea Eclipse Torch', 'Lightstick chính thức của Rhea mang hình tượng ngọn đuốc mờ ảo, đèn đổi màu cảm ứng và hỗ trợ kết nối không dây.', 1020000, 'lightstick', 'rhea'),
      (19, 'Quần dài Jogger Kairo Streetwise', 'Quần jogger thun nỉ thêu chữ Signature bên hông, bo gấu thời trang, phù hợp phong cách street style năng động.', 750000, 'quan-dai', 'kairo'),
      (20, 'Quần short Unisex Rhea Vanta', 'Quần short chất liệu dù micro cao cấp, thoáng mát, cạp co giãn thoải mái thích hợp cho các hoạt động ngoài trời.', 450000, 'quan-short', 'rhea'),
      (21, 'Dây đeo thẻ Lanyard Kairo Tour', 'Dây đeo cổ bằng vải polyester in chuyển nhiệt họa tiết Kairo Tour, kèm móc khóa kim loại xoay 360 độ tiện dùng.', 120000, 'day-deo', 'kairo'),
      (22, 'Bộ Photocard Độc Quyền Rhea (5 tấm)', 'Bộ 5 card bo góc in ảnh selfie nét cao của Rhea, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.', 150000, 'photocard', 'rhea'),
      (23, 'Bộ Photocard Độc Quyền Kairo (5 tấm)', 'Bộ 5 card bo góc in ảnh selfie nét cao của Kairo, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.', 150000, 'photocard', 'kairo'),
      (24, 'Bộ Photocard Độc Quyền Mira (5 tấm)', 'Bộ 5 card bo góc in ảnh selfie nét cao của Mira, cán mờ hai mặt chống xước và có chữ ký in kim sang trọng.', 150000, 'photocard', 'mira'),
      (25, 'Ốp lưng Phone Case Kairo Cyber', 'Ốp lưng silicone dẻo viền chống sốc, mặt lưng in nổi graphic Kairo Cyber sắc nét bảo vệ máy tối đa.', 180000, 'phone-case', 'kairo'),
      (26, 'Pin cài áo Kim Loại Mira Badge', 'Huy hiệu pin cài bằng kim loại đúc mạ niken, phủ keo bảo vệ bóng đẹp, dùng để cài balo, áo hoặc nón.', 90000, 'pin-cai', 'mira'),
      (27, 'Túi đeo chéo Mini Crossbody Rhea', 'Túi đeo chéo nhỏ gọn chất liệu chống nước, nhiều ngăn khóa tiện lợi, thêu logo nổi Rhea ở mặt trước.', 380000, 'tui-deo-cheo', 'rhea')
  ) AS product(Id, Name, Description, Price, CategorySlug, ArtistSlug)
  JOIN public.Artists artist ON artist.Slug = product.ArtistSlug
  JOIN public.Categories category ON category.Slug = product.CategorySlug
  ON CONFLICT (Slug) DO UPDATE
  SET Name = EXCLUDED.Name,
      ArtistId = EXCLUDED.ArtistId,
      CategoryId = EXCLUDED.CategoryId,
      Description = EXCLUDED.Description,
      BasePrice = EXCLUDED.BasePrice;

  INSERT INTO public.ProductImages (ProductId, ImageUrl, IsPrimary, SortOrder)
  SELECT product.ProductId,
         'images/products/' || image.Prefix || '-' || lpad(sequence.Seq::text, 2, '0') || '.png',
         sequence.Seq = 1,
         sequence.Seq - 1
  FROM (
    VALUES
      (14, 'Rhea-mini-album'),
      (15, 'Rhea-special-album'),
      (16, 'Kairo-lightstick'),
      (17, 'Mira-lightstick'),
      (18, 'Rhea-lightstick'),
      (19, 'Kairo-quan-dai'),
      (20, 'Rhea-quan-short'),
      (21, 'Kairo-lanyard'),
      (22, 'Rhea-photocard'),
      (23, 'Kairo-photocard'),
      (24, 'Mira-photocard'),
      (25, 'Kairo-phone-case'),
      (26, 'Mira-pin-cai'),
      (27, 'Rhea-tui-deo-cheo')
  ) AS image(Id, Prefix)
  JOIN public.Products product ON product.Slug = 'owniverse-js-' || image.Id
  CROSS JOIN generate_series(1, 4) AS sequence(Seq)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.ProductImages existing
    WHERE existing.ProductId = product.ProductId
      AND existing.ImageUrl = 'images/products/' || image.Prefix || '-' || lpad(sequence.Seq::text, 2, '0') || '.png'
  );

  INSERT INTO public.ProductVariants (ProductId, Sku, StockQuantity)
  SELECT product.ProductId,
         'OWN-JS-' || product.Id,
         100
  FROM (
    VALUES (14), (15), (16), (17), (18), (19), (20),
           (21), (22), (23), (24), (25), (26), (27)
  ) AS source(Id)
  JOIN public.Products product ON product.Slug = 'owniverse-js-' || source.Id
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.ProductVariants variant
    WHERE variant.ProductId = product.ProductId
  )
  ON CONFLICT (Sku) DO NOTHING;

  UPDATE public.ProductVariants variant
  SET StockQuantity = 100
  FROM public.Products product
  WHERE product.ProductId = variant.ProductId
    AND product.Slug IN (
      'owniverse-js-1', 'owniverse-js-2', 'owniverse-js-3', 'owniverse-js-4',
      'owniverse-js-5', 'owniverse-js-6', 'owniverse-js-7', 'owniverse-js-8',
      'owniverse-js-9', 'owniverse-js-10', 'owniverse-js-11', 'owniverse-js-12',
      'owniverse-js-13', 'owniverse-js-14', 'owniverse-js-15', 'owniverse-js-16',
      'owniverse-js-17', 'owniverse-js-18', 'owniverse-js-19', 'owniverse-js-20',
      'owniverse-js-21', 'owniverse-js-22', 'owniverse-js-23', 'owniverse-js-24',
      'owniverse-js-25', 'owniverse-js-26', 'owniverse-js-27'
    );
END;
$$;
