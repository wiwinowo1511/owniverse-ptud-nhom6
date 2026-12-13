-- Seed Orders cho Owniverse - PostgreSQL / Neon (Phiên bản debug)
-- Chạy từng phần để tìm lỗi
-- PHẦN 1: Kiểm tra data nguồn
SELECT 'community_users' as check, count(*) FROM (
  SELECT u.UserId, u.Email, u.FullName, a.Slug as ArtistSlug
  FROM public.Users u
  JOIN public.CommunityMembers cm ON cm.UserId = u.UserId
  JOIN public.Communities c ON c.CommunityId = cm.CommunityId
  JOIN public.Artists a ON a.ArtistId = c.ArtistId
  WHERE u.Email LIKE 'seed.member.%@members.owniverse.invalid'
    AND u.Status = 'Locked'
    AND u.Role = 'Customer'
) t;

SELECT 'variants' as check, count(*), a.Slug
FROM public.ProductVariants v
JOIN public.Products p ON p.ProductId = v.ProductId
JOIN public.Artists a ON a.ArtistId = p.ArtistId
WHERE v.Sku LIKE 'OWN-JS-%'
GROUP BY a.Slug;

SELECT 'shipping' as check, count(*) FROM public.ShippingMethods WHERE Code = 'STANDARD';
SELECT 'payments' as check, count(*) FROM public.PaymentMethods WHERE Code IN ('COD','BANK_TRANSFER','MOMO');
SELECT 'coupons' as check, Code, CouponId FROM public.Coupons WHERE Code IN ('SAVE10','SAVE20');