-- Seed Orders cho Owniverse - PostgreSQL / Neon
-- Chạy SAU seed-data-postgresql.sql
-- Tạo đơn hàng demo từ 300 tài khoản community bị khóa, mỗi tài khoản 1-2 đơn
-- Tất cả 6 trạng thái: Pending, Confirmed, Processing, Shipping, Delivered, Cancelled
-- Chỉ dùng GHN cho vận chuyển
BEGIN;

-- Tạo temp table variants dùng chung cho cả 2 INSERT
CREATE TEMP TABLE tmp_variants ON COMMIT DROP AS
SELECT v.VariantId, v.Sku, p.ProductId, p.Name as ProductName, p.BasePrice,
       pv.StockQuantity,
       a.Slug as ArtistSlug
FROM public.ProductVariants v
JOIN public.Products p ON p.ProductId = v.ProductId
JOIN public.ProductVariants pv ON pv.VariantId = v.VariantId
JOIN public.Artists a ON a.ArtistId = p.ArtistId
WHERE v.Sku LIKE 'OWN-JS-%';

-- 1. INSERT ORDERS
WITH community_users AS (
  SELECT u.UserId, u.Email, u.FullName, a.Slug as ArtistSlug
  FROM public.Users u
  JOIN public.CommunityMembers cm ON cm.UserId = u.UserId
  JOIN public.Communities c ON c.CommunityId = cm.CommunityId
  JOIN public.Artists a ON a.ArtistId = c.ArtistId
  WHERE u.Email LIKE 'seed.member.%@members.owniverse.invalid'
    AND u.Status = 'Locked'
    AND u.Role = 'Customer'
),
shipping_ghn AS (
  SELECT ShippingMethodId FROM public.ShippingMethods WHERE Code = 'STANDARD'
),
payment_cod AS (
  SELECT MethodId FROM public.PaymentMethods WHERE Code = 'COD'
),
payment_bank AS (
  SELECT MethodId FROM public.PaymentMethods WHERE Code = 'BANK_TRANSFER'
),
payment_momo AS (
  SELECT MethodId FROM public.PaymentMethods WHERE Code = 'MOMO'
),
coupon_save10 AS (
  SELECT CouponId FROM public.Coupons WHERE Code = 'SAVE10'
),
coupon_save20 AS (
  SELECT CouponId FROM public.Coupons WHERE Code = 'SAVE20'
),
date_series AS (
  SELECT generate_series(
    (CURRENT_DATE - INTERVAL '60 days')::timestamp with time zone,
    CURRENT_TIMESTAMP,
    INTERVAL '6 hours'
  ) AS order_date
),
user_order_dates AS (
  SELECT
    cu.UserId,
    cu.FullName,
    cu.ArtistSlug,
    ds.order_date,
    row_number() OVER (PARTITION BY cu.UserId ORDER BY ds.order_date) as user_order_num,
    row_number() OVER (ORDER BY cu.UserId, ds.order_date) as global_rn
  FROM community_users cu
  CROSS JOIN LATERAL (
    SELECT order_date
    FROM date_series
    WHERE order_date >= (CURRENT_DATE - INTERVAL '60 days')
    ORDER BY order_date
    LIMIT 1 + (cu.UserId % 2)
  ) ds
),
orders_to_insert AS (
  SELECT
    'ORD-' || to_char(uod.order_date, 'YYYYMMDD') || '-' || lpad(uod.global_rn::text, 5, '0') as OrderCode,
    uod.UserId,
    ss.ShippingMethodId,
    CASE WHEN uod.global_rn % 4 = 0 THEN cs10.CouponId
         WHEN uod.global_rn % 4 = 1 THEN cs20.CouponId
         ELSE NULL END as CouponId,
    uod.FullName as ReceiverName,
    '09' || lpad((uod.UserId % 100000000)::text, 8, '0') as ReceiverPhone,
    CASE uod.ArtistSlug
      WHEN 'kairo' THEN '456 Đường KALEO, Phường 2, Quận 3, TP.HCM'
      WHEN 'mira' THEN '789 Đường MIEL, Phường 5, Quận 7, TP.HCM'
      ELSE '321 Đường VANTA, Phường 8, Quận 9, TP.HCM'
    END as ShippingAddress,
    CASE WHEN uod.global_rn % 7 = 0 THEN 'Giao giờ hành chính, gọi trước 30p' ELSE NULL END as Note,
    CASE WHEN uod.global_rn % 5 = 0 THEN LEAST(v.BasePrice * 0.1, 50000)
         WHEN uod.global_rn % 5 = 1 THEN LEAST(v.BasePrice * 0.2, 100000)
         ELSE 0 END as DiscountAmount,
    30000 as ShippingFee,
    v.BasePrice + 30000 - CASE WHEN uod.global_rn % 5 = 0 THEN LEAST(v.BasePrice * 0.1, 50000)
                              WHEN uod.global_rn % 5 = 1 THEN LEAST(v.BasePrice * 0.2, 100000)
                              ELSE 0 END as TotalAmount,
    CASE
      WHEN uod.global_rn % 20 = 0 THEN 'Pending'
      WHEN uod.global_rn % 20 = 1 THEN 'Pending'
      WHEN uod.global_rn % 20 = 2 THEN 'Confirmed'
      WHEN uod.global_rn % 20 = 3 THEN 'Confirmed'
      WHEN uod.global_rn % 20 = 4 THEN 'Confirmed'
      WHEN uod.global_rn % 20 = 5 THEN 'Processing'
      WHEN uod.global_rn % 20 = 6 THEN 'Processing'
      WHEN uod.global_rn % 20 = 7 THEN 'Processing'
      WHEN uod.global_rn % 20 = 8 THEN 'Shipping'
      WHEN uod.global_rn % 20 = 9 THEN 'Shipping'
      WHEN uod.global_rn % 20 = 10 THEN 'Shipping'
      WHEN uod.global_rn % 20 = 11 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 12 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 13 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 14 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 15 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 16 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 17 THEN 'Delivered'
      WHEN uod.global_rn % 20 = 18 THEN 'Delivered'
      ELSE 'Cancelled'
    END as OrderStatus,
    CASE WHEN uod.global_rn % 20 = 19 THEN 'Khách hủy do đổi ý / tài chính' ELSE NULL END as CancelReason,
    CASE WHEN uod.global_rn % 20 = 19 THEN uod.order_date + INTERVAL '2 hours' ELSE NULL END as CancelledAt,
    uod.order_date as CreatedAt,
    uod.order_date as UpdatedAt,
    uod.global_rn,
    uod.ArtistSlug
  FROM user_order_dates uod
  CROSS JOIN shipping_ghn ss
  CROSS JOIN payment_cod pc
  CROSS JOIN payment_bank pb
  CROSS JOIN payment_momo pm
  LEFT JOIN coupon_save10 cs10 ON true
  LEFT JOIN coupon_save20 cs20 ON true
  JOIN LATERAL (
    SELECT v.*
    FROM tmp_variants v
    WHERE v.ArtistSlug = uod.ArtistSlug
    ORDER BY v.VariantId
    LIMIT 1 OFFSET (uod.global_rn % GREATEST((SELECT count(*) FROM tmp_variants WHERE ArtistSlug = uod.ArtistSlug), 1))
  ) v ON true
  WHERE uod.user_order_num <= 2
)
INSERT INTO public.Orders (
  OrderCode, UserId, ShippingMethodId, CouponId,
  ReceiverName, ReceiverPhone, ShippingAddress, Note,
  DiscountAmount, ShippingFee, TotalAmount,
  OrderStatus, CancelReason, CancelledAt, CreatedAt, UpdatedAt
)
SELECT
  OrderCode, UserId, ShippingMethodId, CouponId,
  ReceiverName, ReceiverPhone, ShippingAddress, Note,
  DiscountAmount, ShippingFee, TotalAmount,
  OrderStatus, CancelReason, CancelledAt, CreatedAt, UpdatedAt
FROM orders_to_insert
ON CONFLICT (OrderCode) DO NOTHING;

-- 2. INSERT ORDER ITEMS (1-3 sản phẩm/đơn, cùng artist với user)
INSERT INTO public.OrderItems (OrderId, VariantId, ProductName, Sku, Size, Color, UnitPrice, Quantity)
SELECT
  o.OrderId,
  v.VariantId,
  v.ProductName,
  v.Sku,
  CASE v.ProductName
    WHEN 'Áo thun Signature - Kairo' THEN 'L'
    WHEN 'Hoodie Signature - Kairo' THEN 'XL'
    WHEN 'Áo thun Vanta Club' THEN 'M'
    WHEN 'Quần dài Jogger Kairo Streetwise' THEN '32'
    WHEN 'Quần short Unisex Rhea Vanta' THEN 'M'
    WHEN 'Túi tote Signature - Kairo' THEN 'One Size'
    WHEN 'Túi đeo chéo Mini Crossbody Rhea' THEN 'One Size'
    ELSE 'M'
  END,
  CASE v.ProductName
    WHEN 'Áo thun Signature - Kairo' THEN 'Đen'
    WHEN 'Hoodie Signature - Kairo' THEN 'Xám'
    WHEN 'Áo thun Vanta Club' THEN 'Trắng'
    WHEN 'Sticker họa tiết - Mira' THEN 'Đa dạng'
    WHEN 'Móc khóa Acrylic - Mira' THEN 'Trong suốt'
    ELSE 'Mặc định'
  END,
  v.BasePrice,
  CASE WHEN item_num = 1 THEN 1
       WHEN item_num = 2 THEN 1 + (o.OrderId % 2)
       ELSE 1 END
FROM public.Orders o
JOIN LATERAL (
  SELECT v.*, row_number() OVER (ORDER BY v.VariantId) as item_num
  FROM tmp_variants v
  WHERE v.ArtistSlug = (
    SELECT cu.ArtistSlug
    FROM (
      SELECT u.UserId, a.Slug as ArtistSlug
      FROM public.Users u
      JOIN public.CommunityMembers cm ON cm.UserId = u.UserId
      JOIN public.Communities c ON c.CommunityId = cm.CommunityId
      JOIN public.Artists a ON a.ArtistId = c.ArtistId
      WHERE u.Email LIKE 'seed.member.%@members.owniverse.invalid'
    ) cu
    WHERE cu.UserId = o.UserId
  )
  ORDER BY v.VariantId
  LIMIT 1 + (o.OrderId % 3)
) v ON true
WHERE NOT EXISTS (
  SELECT 1 FROM public.OrderItems oi WHERE oi.OrderId = o.OrderId AND oi.VariantId = v.VariantId
);

-- 3. INSERT ORDER STATUS HISTORY
INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Pending', NULL, 'Đơn hàng được tạo', o.CreatedAt
FROM public.Orders o
WHERE NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Pending');

INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Confirmed', NULL, 'Đã xác nhận đơn hàng', o.CreatedAt + INTERVAL '30 minutes'
FROM public.Orders o
WHERE o.OrderStatus IN ('Confirmed','Processing','Shipping','Delivered')
  AND NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Confirmed');

INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Processing', NULL, 'Đang chuẩn bị hàng', o.CreatedAt + INTERVAL '2 hours'
FROM public.Orders o
WHERE o.OrderStatus IN ('Processing','Shipping','Delivered')
  AND NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Processing');

INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Shipping', NULL, 'Đã giao cho GHN', o.CreatedAt + INTERVAL '1 day'
FROM public.Orders o
WHERE o.OrderStatus IN ('Shipping','Delivered')
  AND NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Shipping');

INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Delivered', NULL, 'Khách đã nhận hàng', o.CreatedAt + INTERVAL '3 days'
FROM public.Orders o
WHERE o.OrderStatus = 'Delivered'
  AND NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Delivered');

INSERT INTO public.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt)
SELECT o.OrderId, 'Cancelled', NULL, o.CancelReason, o.CancelledAt
FROM public.Orders o
WHERE o.OrderStatus = 'Cancelled'
  AND NOT EXISTS (SELECT 1 FROM public.OrderStatusHistory osh WHERE osh.OrderId = o.OrderId AND osh.Status = 'Cancelled');

-- 4. INSERT PAYMENTS
INSERT INTO public.Payments (OrderId, MethodId, Amount, PaymentStatus, TransactionCode, PaidAt, CreatedAt)
SELECT
  o.OrderId,
  CASE
    WHEN o.OrderStatus = 'Cancelled' THEN pc.MethodId
    WHEN o.OrderId % 3 = 0 THEN pc.MethodId
    WHEN o.OrderId % 3 = 1 THEN pb.MethodId
    ELSE pm.MethodId
  END,
  o.TotalAmount,
  CASE
    WHEN o.OrderStatus IN ('Delivered','Shipping','Processing','Confirmed') THEN 'Paid'
    WHEN o.OrderStatus = 'Pending' THEN 'Pending'
    ELSE 'Failed'
  END,
  CASE WHEN o.OrderStatus IN ('Delivered','Shipping','Processing','Confirmed') THEN 'TXN-' || o.OrderCode ELSE NULL END,
  CASE WHEN o.OrderStatus IN ('Delivered','Shipping','Processing','Confirmed') THEN o.CreatedAt + INTERVAL '1 hour' ELSE NULL END,
  o.CreatedAt
FROM public.Orders o
CROSS JOIN (SELECT MethodId FROM public.PaymentMethods WHERE Code = 'COD') pc
CROSS JOIN (SELECT MethodId FROM public.PaymentMethods WHERE Code = 'BANK_TRANSFER') pb
CROSS JOIN (SELECT MethodId FROM public.PaymentMethods WHERE Code = 'MOMO') pm
WHERE NOT EXISTS (SELECT 1 FROM public.Payments p WHERE p.OrderId = o.OrderId);

-- 5. INSERT SHIPMENTS (CHỈ GHN cho đơn đã xác nhận trở đi)
INSERT INTO public.Shipments (OrderId, Carrier, TrackingCode, ShipmentStatus, EstimatedDeliveryAt, ShippedAt, DeliveredAt, CreatedAt)
SELECT
  o.OrderId,
  'GHN',
  CASE WHEN o.OrderStatus IN ('Shipping','Delivered') THEN 'GHN' || o.OrderId || to_char(o.CreatedAt, 'YYYYMMDD') ELSE NULL END,
  CASE
    WHEN o.OrderStatus = 'Confirmed' THEN 'Preparing'
    WHEN o.OrderStatus = 'Processing' THEN 'Preparing'
    WHEN o.OrderStatus = 'Shipping' THEN 'InTransit'
    WHEN o.OrderStatus = 'Delivered' THEN 'Delivered'
    ELSE 'Preparing'
  END,
  CASE WHEN o.OrderStatus IN ('Shipping','Delivered') THEN o.CreatedAt + INTERVAL '5 days' ELSE NULL END,
  CASE WHEN o.OrderStatus IN ('Shipping','Delivered') THEN o.CreatedAt + INTERVAL '1 day' ELSE NULL END,
  CASE WHEN o.OrderStatus = 'Delivered' THEN o.CreatedAt + INTERVAL '3 days' ELSE NULL END,
  o.CreatedAt
FROM public.Orders o
WHERE o.OrderStatus IN ('Confirmed','Processing','Shipping','Delivered')
  AND NOT EXISTS (SELECT 1 FROM public.Shipments s WHERE s.OrderId = o.OrderId);

-- 6. CẬP NHẬT TỒN KHO (giảm stock theo đơn đã bán - trừ cancelled, không để âm)
UPDATE public.ProductVariants pv
SET StockQuantity = GREATEST(0, pv.StockQuantity - COALESCE((
  SELECT SUM(oi.Quantity)
  FROM public.OrderItems oi
  JOIN public.Orders o ON o.OrderId = oi.OrderId
  WHERE oi.VariantId = pv.VariantId
    AND o.OrderStatus NOT IN ('Cancelled')
), 0))
WHERE pv.VariantId IN (SELECT VariantId FROM public.OrderItems);

COMMIT;

-- Verify
SELECT 'Orders' as table_name, count(*) as count FROM public.Orders
UNION ALL
SELECT 'OrderItems', count(*) FROM public.OrderItems
UNION ALL
SELECT 'OrderStatusHistory', count(*) FROM public.OrderStatusHistory
UNION ALL
SELECT 'Payments', count(*) FROM public.Payments
UNION ALL
SELECT 'Shipments', count(*) FROM public.Shipments;

-- Thống kê theo trạng thái
SELECT OrderStatus, count(*) as count
FROM public.Orders
GROUP BY OrderStatus
ORDER BY 
  CASE OrderStatus
    WHEN 'Pending' THEN 1
    WHEN 'Confirmed' THEN 2
    WHEN 'Processing' THEN 3
    WHEN 'Shipping' THEN 4
    WHEN 'Delivered' THEN 5
    WHEN 'Cancelled' THEN 6
  END;

-- Thống kê theo artist (qua user)
SELECT cu.ArtistSlug as artist, count(o.OrderId) as orders
FROM public.Orders o
JOIN (
  SELECT u.UserId, a.Slug as ArtistSlug
  FROM public.Users u
  JOIN public.CommunityMembers cm ON cm.UserId = u.UserId
  JOIN public.Communities c ON c.CommunityId = cm.CommunityId
  JOIN public.Artists a ON a.ArtistId = c.ArtistId
  WHERE u.Email LIKE 'seed.member.%@members.owniverse.invalid'
) cu ON cu.UserId = o.UserId
GROUP BY cu.ArtistSlug;

-- Thống kê theo ngày (7 ngày gần nhất)
SELECT DATE(CreatedAt) as order_date, count(*) as orders, sum(TotalAmount) as revenue
FROM public.Orders
WHERE CreatedAt >= CURRENT_DATE - INTERVAL '7 days'
  AND OrderStatus NOT IN ('Cancelled')
GROUP BY DATE(CreatedAt)
ORDER BY order_date DESC;