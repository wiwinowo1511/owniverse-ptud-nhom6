# TÀI LIỆU ĐẶC TẢ KỸ THUẬT
# TÍCH HỢP CỔNG THANH TOÁN SEPAY – OWNIVERSE

**Dự án:** Owniverse – Website thương mại điện tử  
**Repository:** https://github.com/wiwinowo1511/owniverse-ptud-nhom6  
**Cổng thanh toán:** SePay  
**Phương thức:** Chuyển khoản ngân hàng qua VietQR  
**Môi trường triển khai:** Production  
**Phạm vi:** Frontend, Backend, Database và tích hợp dịch vụ bên thứ ba.

> **Cập nhật bản cuối:** SePay đã được triển khai trong mã nguồn (không còn ở mức thiết kế): endpoint tạo payment attempt/trạng thái/webhook nằm trong `backend/OwniverseApi/Program.cs`, migration `database/migration-sepay-payment-postgresql.sql` đã tạo `PaymentTransactions` và mở rộng trạng thái thanh toán, frontend polling mỗi 3 giây ở `js/pages/order-confirmation.js`. Các mục "dự kiến" dưới đây được giữ để đối chiếu lịch sử thiết kế; phần khác biệt với thực tế được ghi chú ngay trong từng mục.

---

## 1. TỔNG QUAN DỰ ÁN

### 1.1. Mục tiêu

Tích hợp SePay vào website Owniverse nhằm xây dựng chức năng thanh toán chuyển khoản ngân hàng tự động.

Hệ thống cho phép người dùng đặt hàng, quét mã QR để chuyển khoản và nhận xác nhận thanh toán tự động sau khi giao dịch được ngân hàng ghi nhận.

Mục tiêu cụ thể:

- Tạo payment code riêng theo từng đơn hàng; QR tài khoản hiện dùng cho kiểm thử.
- Tự động nhận diện giao dịch chuyển khoản.
- Tự động xác nhận trạng thái thanh toán.
- Hiển thị trạng thái thanh toán trực tiếp trên website.
- Quản lý lịch sử giao dịch và đối soát thanh toán.
- Hạn chế tối đa việc xác nhận thanh toán thủ công từ Admin.

### 1.2. Phạm vi triển khai

| Thành phần | Nội dung |
|---|---|
| Frontend | Giao diện chọn phương thức thanh toán, QR và xác nhận |
| Backend | Payment API, SePay Webhook, xử lý nghiệp vụ |
| Database | Lưu Payment, Payment Transactions |
| Third-party | Tích hợp SePay |
| Deployment | Vercel, Backend Hosting, Neon PostgreSQL |
| Security | HMAC, chống giao dịch trùng, bảo vệ Secret Key |

## 2. KIẾN TRÚC HỆ THỐNG HIỆN TẠI

### 2.1. Công nghệ sử dụng

**Frontend**
- HTML5
- CSS3
- Vanilla JavaScript
- Vercel Hosting

**Backend**
- ASP.NET Core Minimal API
- .NET 10
- Modular Endpoint Architecture
- Dependency Injection

**Database**
- PostgreSQL
- Npgsql
- Neon

### 2.2. Nguyên tắc bảo toàn kiến trúc

Việc tích hợp phải tuân thủ:

1. Giữ nguyên cấu trúc kiến trúc hiện tại.
2. Không viết lại toàn bộ Program.cs.
3. Không gộp các Endpoint Module vào Program.cs.
4. Không thay đổi API hiện có nếu không cần thiết.
5. Không thay đổi logic xác định giá và tổng tiền ở Backend.
6. Không ảnh hưởng các module Auth, User, Artist, Community, Product, Admin và News.
7. Không thay đổi các JSON contract hiện có nếu không có lý do tương thích rõ ràng.
8. Không tạo thêm hệ thống Database hoặc ORM mới.

Các thông tin về cấu trúc thư mục, endpoint và schema thực tế phải được xác minh bằng Repository Audit trước khi triển khai.

## 3. PHƯƠNG ÁN TÍCH HỢP SEPAY

### 3.1. Phương thức thanh toán

Sử dụng SePay Bank Webhook với QR VietinBank được tạo riêng cho từng payment attempt.

Mô hình hoạt động:

- Owniverse tạo thông tin thanh toán.
- Backend sinh mã thanh toán riêng.
- Frontend hiển thị QR tài khoản, số tiền và payment code riêng của đơn.
- Người dùng chuyển khoản qua ứng dụng ngân hàng.
- SePay tiếp nhận thông tin giao dịch.
- SePay gửi Webhook đến Backend.
- Backend xác minh giao dịch.
- Database cập nhật trạng thái thanh toán.
- Frontend nhận trạng thái mới thông qua API polling.

### 3.2. Luồng thanh toán tổng thể

**Bước 1: Đặt hàng**

Người dùng hoàn tất checkout. Frontend gửi `variantId` và số lượng; Backend tự xác minh sản phẩm, giá, tồn kho và ưu đãi trong PostgreSQL khi tạo đơn.

**Bước 2: Khởi tạo thanh toán**

Backend kiểm tra đơn hàng, lấy tổng tiền từ Database và tạo Payment Attempt.

**Bước 3: Hiển thị thông tin chuyển khoản**

Frontend tạo QR VietinBank theo số tiền và `paymentCode` do backend trả về. Ảnh QR được tạo qua `vietqr.app`; URL tạo ảnh chứa số tài khoản nhận, số tiền và mã thanh toán. Khi quét, ứng dụng ngân hàng được điền sẵn số tiền và nội dung riêng cho payment attempt.

**Bước 4: Chuyển khoản**

Người dùng quét mã QR và xác nhận chuyển tiền trong ứng dụng ngân hàng.

**Bước 5: Nhận Webhook**

SePay gửi thông tin giao dịch về Backend Owniverse.

Với luồng QR VietinBank hiện tại, hãy dùng **SePay Bank Webhooks**, không dùng IPN của Cổng thanh toán. Cấu hình URL `https://owniverse-api.onrender.com/api/webhooks/sepay`, chọn xác thực **HMAC-SHA256**, và lưu cùng Secret Key vào biến Render `SePay__BankWebhookSecret`. Đặt `SePay__AccountNumber` thành số tài khoản nhận tiền.

Bật nhận diện mã thanh toán trong SePay với tiền tố `SEVQR`, hậu tố số dài 5–14 ký tự. Một số kênh chuyển tiền có thể thêm nội dung riêng quanh mã, khiến trường `code` của SePay là `null` dù mã vẫn có trong `content`. Vì vậy webhook phải nhận mọi giao dịch **Tiền vào** của đúng tài khoản: không bật **Bỏ qua giao dịch không có mã** và không đặt bộ lọc tiền tố trong cấu hình webhook. Handler xác thực chữ ký/tài khoản/loại giao dịch, sau đó đối chiếu `code` hoặc tìm mã `SEVQR` trong nội dung gốc với mã payment của đơn. Các đơn cũ có mã dạng `SEVQR SP...` cần tạo payment attempt mới.

**Bước 6: Xác minh**

Backend kiểm tra:
- Chữ ký HMAC-SHA256.
- Timestamp.
- Loại giao dịch.
- Tài khoản nhận.
- Mã thanh toán.
- Số tiền.
- Mã giao dịch trùng lặp.

**Bước 7: Cập nhật thanh toán**

Nếu giao dịch hợp lệ, Backend cập nhật Payment thành Paid.

**Bước 8: Xác nhận trên giao diện**

Frontend polling trạng thái thanh toán; khi nhận Paid, tự chuyển cùng trang sang màn hình hoàn tất đơn tương tự luồng COD.

## 4. THIẾT KẾ BACKEND

### 4.1. Payment Module

> **Thực tế bản cuối:** Không tạo các file module riêng như dự kiến bên dưới. Toàn bộ endpoint và xử lý webhook nằm trong `backend/OwniverseApi/Program.cs` (theo đúng kiến trúc monolith hiện có), truy vấn thanh toán nằm trong `OrderRepository.cs` (gồm `GetSePayMethodIdAsync` và `GetCustomerPaymentAsync`), tự huỷ đơn Pending quá hạn do `PendingOrderAutoCancelService.cs` đảm nhiệm.

Các thành phần từng dự kiến (chỉ còn giá trị tham khảo):

- PaymentEndpoints.cs
- IPaymentService.cs
- PaymentService.cs
- ISePayService.cs
- SePayService.cs
- SePayWebhookService.cs
- SePaySignatureService.cs
- PaymentModels.cs
- SePayWebhookModels.cs
- PaymentStatus.cs

Tên file và vị trí chính thức cần được đối chiếu với cấu trúc thực tế trước khi tạo.

### 4.2. API dự kiến

| Method | Endpoint | Chức năng |
|---|---|---|
| POST | /api/orders/{id}/payments | Khởi tạo thanh toán |
| GET | /api/orders/{id}/payment-status | Kiểm tra trạng thái |
| POST | /api/webhooks/sepay | Tiếp nhận Webhook |

Các endpoint trên đã được triển khai đúng như thiết kế (kèm thêm `GET /api/orders/{id}/payment` để đọc payment hiện tại, `POST /api/payments/sepay/ipn` cho IPN dự phòng và luồng COD chạy song song qua `paymentMethod` khi tạo đơn).

### 4.3. Nghiệp vụ Payment

Backend phải đảm bảo:

- Chỉ chủ sở hữu đơn hàng mới được tạo và kiểm tra thanh toán.
- Số tiền phải lấy từ Database.
- Payment Code phải duy nhất.
- Một giao dịch ngân hàng không được ghi nhận hai lần.
- Webhook không sử dụng cơ chế xác thực Bearer Token của khách hàng.
- Không xác nhận thanh toán khi chữ ký không hợp lệ.
- Không xác nhận giao dịch chuyển tiền ra.
- Không xác nhận đơn khi số tiền không khớp.
- Xử lý giao dịch ngoại lệ bằng cơ chế đối soát.

## 5. THIẾT KẾ DATABASE

### 5.1. Bảng Payments (thực tế trong schema)

Schema thật dùng khóa `PaymentId` (không phải `Id` như bảng dự kiến) cùng các cột `OrderId`, `MethodId`, `Amount`, `PaymentStatus`, `TransactionCode`, `PaidAt`, `CreatedAt`, `UpdatedAt`, cộng thêm `PaymentCode` unique do migration SePay thêm. Các trường dự kiến tương ứng:

| Column | Mô tả |
|---|---|
| Id | Primary Key |
| OrderId | Foreign Key đến Orders |
| PaymentCode | Mã thanh toán |
| PaymentMethod | Phương thức |
| Provider | SePay |
| Amount | Số tiền |
| Status | Trạng thái |
| ExpiresAt | Thời hạn |
| PaidAt | Thời điểm thanh toán |
| CreatedAt | Thời điểm tạo |

### 5.2. Bảng PaymentTransactions

| Column | Mô tả |
|---|---|
| Id | Primary Key |
| PaymentId | Foreign Key đến Payments |
| ProviderTransactionId | Mã giao dịch ngân hàng |
| TransferAmount | Số tiền chuyển |
| TransferType | Loại giao dịch |
| TransactionDate | Thời gian giao dịch |
| RawPayload | Payload nhận được |
| CreatedAt | Thời điểm tiếp nhận |

Thiết lập Unique Constraint cho mã giao dịch từ nhà cung cấp. (Đã triển khai: bảng `public.PaymentTransactions` với unique `ProviderTransactionId` và index theo `PaymentId` trong `migration-sepay-payment-postgresql.sql`.)

### 5.3. Quy tắc trạng thái

**PaymentStatus**

- Pending
- Paid
- Expired
- Failed
- PartiallyPaid
- NeedsReview
- Refunded

Trạng thái thanh toán phải được quản lý độc lập với trạng thái xử lý đơn hàng. (Đã triển khai: migration SePay mở rộng `CK_Payments_Status` gồm cả `PartiallyPaid`, `NeedsReview`, `Expired`.)

### 5.4. Migration

Tạo migration PostgreSQL mới, không ghi đè schema hiện tại.

Migration phải:
- Tương thích dữ liệu cũ.
- Có khóa ngoại.
- Có index phù hợp.
- Có unique constraints.
- Có rollback plan.
- Không gây mất dữ liệu đơn hàng.

## 6. THIẾT KẾ FRONTEND

### 6.1. Checkout

Mở rộng giao diện checkout hiện tại để cho phép chọn chuyển khoản ngân hàng.

Không thay thế các chức năng checkout hiện có.

### 6.2. Payment Page

Giao diện thanh toán hiển thị:

- Mã QR.
- Tên ngân hàng.
- Số tài khoản.
- Chủ tài khoản.
- Số tiền cần thanh toán.
- Nội dung chuyển khoản.
- Mã đơn hàng.
- Thời gian còn lại.
- Trạng thái thanh toán.

QR động được tạo qua `vietqr.app` với số tài khoản nhận, số tiền và payment code riêng của payment attempt. Các giá trị này nằm trong URL tạo ảnh QR.

### 6.3. Payment Status

Khởi tạo thanh toán bằng `POST /api/orders/{id}/payments`, sau đó sử dụng `GET /api/orders/{id}/payment-status` để polling trạng thái thanh toán.

Chu kỳ polling đề xuất: 3 giây/lần.

Khi nhận được Paid:
- Dừng polling.
- Ẩn khu vực chuyển khoản và hiển thị màn hình hoàn tất đơn cùng thông tin đơn hàng.
- Giữ nguyên trang xác nhận; không đổi payment method thành COD.

Frontend không được tự đánh dấu đơn hàng đã thanh toán.

## 7. XỬ LÝ NGOẠI LỆ

| Tình huống | Hướng xử lý |
|---|---|
| Thanh toán đúng tiền | Paid |
| Chuyển thiếu tiền | PartiallyPaid |
| Chuyển thừa tiền | NeedsReview |
| Webhook gửi trùng | Không xử lý lại |
| HMAC không hợp lệ | Từ chối |
| Timestamp hết hạn | Từ chối |
| Không tìm thấy Payment Code | Ghi nhận để đối soát |
| Thanh toán sau khi hết hạn | NeedsReview |
| Đóng trình duyệt | Backend vẫn cập nhật |
| Đơn hàng bị hủy | Không cho phép tạo thanh toán mới |

### 7.1. Quản lý tồn kho

Do nghiệp vụ hiện tại trừ tồn kho ngay khi tạo đơn hàng, cần xây dựng cơ chế hết hạn thanh toán và giải phóng tồn kho. (Đã triển khai một phần ở bản cuối: `PendingOrderAutoCancelService` quét mỗi phút và tự huỷ đơn `Pending` quá `AutoCancelPendingHours` — mặc định 24 giờ trong `appsettings.json` — kèm hoàn tồn; cơ chế hết hạn riêng theo từng payment attempt chưa tách khỏi việc huỷ đơn Pending.)

Quy trình:
1. Payment hết hạn.
2. Kiểm tra đơn hàng chưa thanh toán.
3. Cập nhật trạng thái Expired.
4. Hủy đơn theo nghiệp vụ hiện tại.
5. Hoàn tồn kho đúng một lần.
6. Ghi nhận lịch sử xử lý.

Phải sử dụng transaction và cơ chế chống xử lý trùng.

## 8. BẢO MẬT VÀ PRODUCTION

### 8.1. Bảo mật Webhook

- Xác minh HMAC-SHA256.
- Sử dụng raw request body.
- Kiểm tra timestamp.
- Chống replay.
- So sánh chữ ký constant-time.
- Chống duplicate transaction.
- Không tin tưởng dữ liệu Frontend.

### 8.2. Environment Variables

Cấu hình dự kiến:

- SePay__BankCode
- SePay__AccountNumber
- SePay__AccountHolder
- SePay__PaymentCodePrefix
- SePay__BankWebhookSecret (HMAC-SHA256 cho Bank Webhooks; timestamp cố định ±5 phút)
- SePay__WebhookSecret (chỉ dùng cho IPN của Cổng thanh toán)

Không commit Secret Key vào GitHub.

### 8.3. Hạ tầng

- Frontend: Vercel.
- Backend: Hosting hỗ trợ ASP.NET Core .NET 10.
- Database: Neon PostgreSQL.
- Payment Provider: SePay.
- Webhook: HTTPS public endpoint.

## 9. KẾ HOẠCH TRIỂN KHAI

| Phase | Nội dung | Kết quả |
|---|---|---|
| 1 | Repository Audit | Báo cáo kiến trúc và file cần sửa |
| 2 | Database & Domain | Payment Models và Migration |
| 3 | Backend Payment | API và Service |
| 4 | SePay Webhook | Xác nhận giao dịch tự động |
| 5 | Frontend | QR và trạng thái thanh toán |
| 6 | Integration Testing | Kiểm thử và Regression |
| 7 | Production Deployment | Thanh toán thực tế |

Mỗi phase phải được nghiệm thu trước khi chuyển sang phase tiếp theo.

## 10. TIÊU CHÍ NGHIỆM THU

### Backend
- Build thành công.
- Không phát sinh lỗi mới.
- API xác thực đúng người dùng.
- Không tin tưởng số tiền từ Frontend.
- Migration không phá dữ liệu cũ.

### Webhook
- HMAC hợp lệ được chấp nhận.
- HMAC sai bị từ chối.
- Giao dịch trùng không được ghi nhận lần hai.
- Chuyển thiếu và thừa được xử lý ngoại lệ.
- Thanh toán thành công cập nhật Database chính xác.

### Frontend
- QR hiển thị đúng.
- Nội dung chuyển khoản chính xác.
- Polling hoạt động.
- Trạng thái thanh toán cập nhật tự động.
- Responsive trên các thiết bị.

### Regression
- Đăng nhập hoạt động.
- Giỏ hàng hoạt động.
- Tạo đơn hàng hoạt động.
- Admin quản lý đơn hàng bình thường.
- Các module khác không bị ảnh hưởng.

## 11. NGUYÊN TẮC LÀM VIỆC VỚI AI CODE ASSISTANT

AI phải:

1. Đọc source code trước khi chỉnh sửa.
2. Không tự suy đoán schema.
3. Không viết lại các module không liên quan.
4. Không tự ý thay đổi API contract.
5. Không tự ý đổi kiến trúc.
6. Không tự ý xóa hoặc đổi tên file.
7. Báo cáo file được tạo và chỉnh sửa.
8. Chạy build và test sau mỗi phase.
9. Báo cáo rõ lỗi chưa xử lý.
10. Không tuyên bố hoàn thành khi chưa có kết quả kiểm thử thực tế.

**Giai đoạn bắt đầu:** Phase 1 – Repository Audit (đã hoàn thành, xem [`audit-phase1.md`](audit-phase1.md) kèm mục cập nhật bản cuối).

---

## 12. TÀI LIỆU THAM KHẢO

- Owniverse Repository: https://github.com/wiwinowo1511/owniverse-ptud-nhom6
- SePay Developer: https://developer.sepay.vn/
- SePay Dashboard: https://my.sepay.vn/
- SePay Webhook Documentation: https://developer.sepay.vn/
- SePay Payment Integration: https://developer.sepay.vn/

**Lưu ý:** Đây là tài liệu được lập khi thiết kế tích hợp SePay và đã được cập nhật trạng thái triển khai ở các ghi chú "Cập nhật bản cuối" trong tài liệu. Trước khi đưa cấu hình thật lên Production, vẫn cần xác nhận lại biến môi trường SePay và webhook trên hosting hiện hành.