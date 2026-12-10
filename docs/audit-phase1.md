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
