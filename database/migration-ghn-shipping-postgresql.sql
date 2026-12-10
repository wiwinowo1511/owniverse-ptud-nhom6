BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- ==========================================
-- OWNIVERSE - GHN SHIPPING MODULE
-- Shipping API, Freeship and Tracking
-- ==========================================

-- 1. Thông tin đóng gói sản phẩm
ALTER TABLE public.productvariants
ADD COLUMN IF NOT EXISTS weightgram INTEGER,
ADD COLUMN IF NOT EXISTS lengthcm INTEGER,
ADD COLUMN IF NOT EXISTS widthcm INTEGER,
ADD COLUMN IF NOT EXISTS heightcm INTEGER;

-- 2. Thông tin địa chỉ giao hàng GHN
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS ghnprovinceid INTEGER,
ADD COLUMN IF NOT EXISTS ghnwardid INTEGER,
ADD COLUMN IF NOT EXISTS ghnprovincename VARCHAR(150),
ADD COLUMN IF NOT EXISTS ghnwardname VARCHAR(150),
ADD COLUMN IF NOT EXISTS ghnaddressline VARCHAR(500),
ADD COLUMN IF NOT EXISTS ghnservicetypeid INTEGER;

-- 3. Thông tin kiện hàng tại thời điểm đặt đơn
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS packageweightgram INTEGER,
ADD COLUMN IF NOT EXISTS packagelengthcm INTEGER,
ADD COLUMN IF NOT EXISTS packagewidthcm INTEGER,
ADD COLUMN IF NOT EXISTS packageheightcm INTEGER;

-- 4. Thông tin ưu đãi Freeship
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS originalshippingfee
    DECIMAL(18,2),
ADD COLUMN IF NOT EXISTS shippingdiscountamount
    DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS isfreeshipping
    BOOLEAN NOT NULL DEFAULT FALSE;

-- 5. Thông tin vận đơn GHN
ALTER TABLE public.shipments
ADD COLUMN IF NOT EXISTS ghnstatus VARCHAR(100),
ADD COLUMN IF NOT EXISTS ghnshopid INTEGER,
ADD COLUMN IF NOT EXISTS ghnshippingfee DECIMAL(18,2),
ADD COLUMN IF NOT EXISTS lastsyncedat TIMESTAMPTZ;

-- 6. Lịch sử tracking đơn hàng
ALTER TABLE public.shipmentevents
ADD COLUMN IF NOT EXISTS providerstatus VARCHAR(100),
ADD COLUMN IF NOT EXISTS providereventkey VARCHAR(150);

-- 7. Chống lưu sự kiện vận chuyển trùng lặp
CREATE UNIQUE INDEX IF NOT EXISTS
    ux_shipmentevents_provider_event
ON public.shipmentevents (
    shipmentid,
    providereventkey
)
WHERE providereventkey IS NOT NULL;

-- 8. Thêm phương thức vận chuyển GHN
INSERT INTO public.shippingmethods (
    code,
    name,
    description,
    isactive
)
VALUES (
    'GHN',
    'Giao Hàng Nhanh',
    'Giao hàng thông qua GHN API',
    FALSE
)
ON CONFLICT (code) DO NOTHING;

-- 9. Lưu phương thức thanh toán khách lựa chọn
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS checkoutpaymentmethod
    VARCHAR(30);

-- 10. Nhận diện yêu cầu đặt hàng
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS checkoutrequestid UUID;

-- Ngăn một yêu cầu tạo nhiều đơn hàng
CREATE UNIQUE INDEX IF NOT EXISTS
    ux_orders_checkout_request
ON public.orders (
    userid,
    checkoutrequestid
)
WHERE checkoutrequestid IS NOT NULL;

-- 11. Thời điểm GHN cập nhật trạng thái
ALTER TABLE public.shipments
ADD COLUMN IF NOT EXISTS ghnstatusat
    TIMESTAMPTZ;

COMMIT;
