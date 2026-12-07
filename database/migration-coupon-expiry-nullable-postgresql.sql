-- Cho phép coupon không có ngày hết hạn mà không thay đổi dữ liệu hiện có.
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.coupons') IS NULL THEN
    RAISE EXCEPTION 'Required table public.coupons does not exist.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'coupons'
      AND column_name = 'expiresat'
  ) THEN
    RAISE EXCEPTION 'Required column public.coupons.expiresat does not exist.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'coupons'
      AND column_name = 'expiresat'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.coupons
      ALTER COLUMN expiresat DROP NOT NULL;
  END IF;
END;
$$;

COMMIT;
