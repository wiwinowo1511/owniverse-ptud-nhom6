# Phase 1 – Repository Audit Report (SePay Integration)

## 1. Backend Architecture
- All endpoints in `backend/OwniverseApi/Program.cs` (monolithic Minimal API).
- Modules as repositories: `UserRepository`, `OrderRepository`, `AdminRepository`, etc.
- DB access via Dapper + Npgsql (`SqlDatabase`).
- Auth via Bearer token sessions (in-memory `ConcurrentDictionary`).

## 2. Existing Payment-Related Code
- `OrderRepository.GetCustomerPaymentAsync(orderId, userId)` reads latest payment from `public.payments` + `public.paymentmethods`.
- Endpoint: `GET /api/orders/{id:int}/payment` (customer, returns `{ payment }`).
- No create-payment, no status polling dedicated, no webhook endpoint.

## 3. Database Schema (existing)
- `public.PaymentMethods(MethodId, Code UNIQUE, Name, ...)`
- `public.Payments(PaymentId, OrderId FK, MethodId FK, Amount, PaymentStatus, TransactionCode (filtered unique), PaidAt, CreatedAt, UpdatedAt)`
- `CK_Payments_Status` allows only `Pending/Paid/Failed/Refunded` (no `PartiallyPaid/NeedsReview/Expired`) → migration needed.
- No `PaymentTransactions` table yet → migration needed for webhook idempotency.

## 4. Gaps vs thanh-toan.md spec
- Missing tables: `PaymentTransactions` (provider transaction id unique).
- Missing endpoints: `POST /api/orders/{id}/payments`, `GET /api/orders/{id}/payment-status`, `POST /api/webhooks/sepay`.
- Missing services: HMAC verification, SePay webhook handler, expiration/stock release job.
- Missing config: SePay env vars.
- Frontend checkout/payment pages: to be audited.

## 5. Constraints (must preserve)
- Do not rewrite Program.cs wholesale; append endpoints following existing pattern.
- Do not change price/total logic in OrderRepository.
- Do not affect Auth/User/Artist/Community/Product/Admin/News modules.
- No new ORM; use Dapper + Npgsql.
- Migration must be additive, with rollback.

## 6. Next Step
Phase 2 – Database & Domain: create migration adding `PaymentTransactions`, extend status check, add PaymentCode/PaymentCodePrefix columns if needed; then update domain models.

## 7. Cập nhật bản cuối (đối chiếu các gap ở mục 4)

Báo cáo trên là ảnh chụp Phase 1. Đến bản cuối, các gap đã được xử lý như sau:

- **Bảng `PaymentTransactions`:** đã tạo trong `database/migration-sepay-payment-postgresql.sql`, kèm unique `ProviderTransactionId`, index theo `PaymentId`, cột `Payments.PaymentCode` unique và mở rộng `CK_Payments_Status` gồm `PartiallyPaid`/`NeedsReview`/`Expired`.
- **Endpoint:** đã có `POST /api/orders/{id:int}/payments`, `GET /api/orders/{id:int}/payment-status`, `POST /api/webhooks/sepay` (plus `GET /api/orders/{id:int}/payment` đã có từ trước và `POST /api/payments/sepay/ipn` dự phòng) — tất cả trong `Program.cs`, không tách file module riêng.
- **Xử lý/webhook:** handler SePay trong `Program.cs` xác thực HMAC-SHA256, tài khoản nhận, loại giao dịch, mã `SEVQR...`/số tiền và chống trùng mã giao dịch; frontend `order-confirmation.js` polling 3 giây và tự hiển thị Paid.
- **Hết hạn/hoàn tồn:** `PendingOrderAutoCancelService` tự huỷ đơn `Pending` quá `AutoCancelPendingHours` (mặc định 24 giờ) và hoàn tồn kho.
- **Cấu hình:** biến môi trường `SePay__BankWebhookSecret`, `SePay__AccountNumber`, `SePay__WebhookSecret` (IPN) đặt trên hosting, không commit vào repo.
- **Luồng COD:** vẫn chạy song song qua `paymentMethod = "cod"` khi tạo đơn; SePay chỉ áp dụng cho đơn `bank_transfer`.
