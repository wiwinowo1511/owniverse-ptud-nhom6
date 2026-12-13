-- Yêu cầu hủy đơn từ khách hàng: admin duyệt bằng cách chuyển trạng thái đơn sang 'Cancelled'
-- (backend cũng tự thêm 2 cột này lúc khởi động qua EnsureCancelRequestColumnsAsync).

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS "cancelrequestedat" TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS "cancelreason" VARCHAR(500);
