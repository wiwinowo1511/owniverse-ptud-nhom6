# OWNIVERSE – CHUẨN HÓA CODE BACKEND & FRONTEND

Tài liệu này định nghĩa quy ước viết code cho toàn bộ dự án Owniverse. Mọi thành viên trong team phải tuân thủ khi phát triển mới hoặc bảo trì.

---

## 1. NGUYÊN TẮC CHUNG

- **Không che giấu lỗi:** Không được `catch` exception rồi bỏ qua, log rồi trả về thành công. Lỗi database hoặc nghiệp vụ phải truyền tải đúng status code cho client.
- **Không tạo dữ liệu giả:** Không gán ID ngẫu nhiên, không tạo dữ liệu dummy để vượt qua constraint.
- **Giữ nguyên kiến trúc:** Không thêm tầng mới, không đổi database engine, không thay route API, không đổi cấu trúc JSON response.
- **Tính toàn vẹn dữ liệu:** In-memory state và database phải đồng bộ sau mỗi request thành công.

---

## 2. BACKEND (C# / .NET Minimal API)

### 2.1 File & cấu trúc
- Tất cả endpoint nằm trong `backend/OwniverseApi/Program.cs` (hơn 130 route, gồm nhóm `/api/admin`).
- `Model.cs`, `Dtos.cs`, `GhnModels.cs`: chỉ chứa model dữ liệu (record, class POCO) và DTO.
- `SqlDatabase.cs`: chỉ chứa logic nạp/lưu DB qua Dapper + Npgsql.
- Repository theo nghiệp vụ: `UserRepository.cs`, `CommunityRepository.cs`, `AdminRepository.cs`, `AdminStatsRepository.cs`, `OrderRepository.cs`, `ShippingRepository.cs`, `NewsRepository.cs`, `AddressRepository.cs`, `WishlistRepository.cs`, `EmailVerificationRepository.cs`.
- Service chạy nền/bên thứ ba: `GmailService.cs`, `GhnService.cs`, `InvoiceService.cs` (hoá đơn PDF), `EmailVerificationService.cs`, `OrderMailWorker.cs`, `PendingOrderAutoCancelService.cs`; bootstrap dữ liệu mẫu: `AdminBootstrap.cs`, `ArtistBootstrap.cs`, `SeedData.cs`, `TestDataBootstrap.cs`, `DashboardOrderSeedBootstrap.cs`.
- Không được tạo folder/controller/service mới mà không cần thiết.

### 2.2 Tên đặt (Naming)
| Mục tiêu | Quy ước | Ví dụ |
|----------|---------|-------|
| Class | PascalCase | `User`, `ProductVariant`, `SqlDatabase` |
| Method | PascalCase | `SaveAsync`, `FindByEmailAsync` |
| Property | PascalCase | `UserId`, `ArtistName`, `TotalStock` |
| Parameter | camelCase | `userId`, `connectionString` |
| Local variable | camelCase | `saveableArtists`, `newUser` |
| Constant | PascalCase | `Roles.Customer = "customer"` |
| File | PascalCase | `UserRepository.cs`, `SqlDatabase.cs` |

### 2.3 Xử lý lỗi (Error Handling)
- `SqlDatabase.SaveAsync()`: khi transaction thất bại, **phải `RollbackAsync()` rồi `throw`** lại exception. Không được log rồi swallow.
- Middleware lưu trạng thái trong `Program.cs`: bắt exception từ `SaveAsync`, trả về HTTP 500, ghi đè response thành công.
- Repository: ném `PostgresException` ra ngoài để handler bắt và chuyển thành status code phù hợp (409 cho unique violation, 400/404 cho business error).
- Handler endpoint: dùng `Msg(status, message)` để trả lỗi JSON chuẩn: `{ "message": "..." }`.

### 2.4 Database (Neon PostgreSQL)
- Dùng Dapper, Npgsql.
- Mỗi thao tác ghi phải chạy trong `NpgsqlTransaction`, commit một lần duy nhất.
- Constraint quan trọng (không được vi phạm):
  - `artists.userid`: NOT NULL + UNIQUE + FK → chỉ lưu artist có `UserId != null`.
  - `communities.artistId`: NOT NULL + FK → chỉ lưu community khi artist đã tồn tại trong DB.
  - `products.artistId` / `products.categoryId`: FK → chỉ lưu product khi cả hai bên đã tồn tại.
- Truy vấn SQL: dùng parameterized query (`@Param`), không nối chuỗi SQL.
- Tên cột trong SQL: viết hoa đầu (`"userid"`, `"artistid"`, `"categoryid"`), alias lowercase cho C#.

### 2.5 In-memory state
- Dùng `List<T>`, `Dictionary<int, List<T>>` lưu trạng thái runtime.
- Khi cập nhật in-memory, phải dùng `lock (dataLock)` cho collection chia sẻ (`users`, `artists`, `products`, `carts`, `orders`...).
- Không được sửa in-memory rồi bỏ qua lưu DB. Middleware sẽ tự gọi `SaveAsync` sau mỗi request ghi (POST/PUT/DELETE) thành công.

### 2.6 Authentication & Session
- Token lưu trong `ConcurrentDictionary<string, SessionEntry>`.
- Session idle timeout: 90 phút.
- Vai trò: `customer`, `artist`, `admin`.
- Dùng `CheckRole(ctx, Roles.Admin)` để kiểm tra quyền, trả về `Msg(401)` hoặc `Msg(403)`.

### 2.7 Response JSON
- Thành công: `Results.Ok(...)`, `Results.Json(data, statusCode: 201)`, `Results.Created(...)`.
- Lỗi: `Results.Json(new { message }, statusCode: 400/401/403/404/409/500)`.
- Không bao giờ trả về `PasswordHash` ra client.

---

## 3. FRONTEND (HTML / CSS / JavaScript)

### 3.1 Thư mục JS
```
js/
  auth/          - auth.js (lõi + apiRequest), login, register, verify-email, logout, profile, change-password, forgot-password, artist-demo
  common/        - utils, notifications, role-guard, auth-guard, feedback, account-menu, global/live-search, search-engine, galaxy-background, mouse-trail, artist-panel-shell/state, community-demo-data
  cart/          - cart-store (localStorage), cart-common
  pages/         - một file JS cho mỗi trang HTML (artist.js, product-detail.js, checkout.js, admin*.js, community.js, news.js, order-confirmation.js...)
```
Trang Artist Panel nằm trong `artist-panel/*.html` ở thư mục gốc của panel và dùng chung shell ở `js/common/artist-panel-shell.js`.

### 3.2 Gọi API (apiRequest)
- Tất cả gọi backend thông qua hàm `apiRequest(path, options)` trong `js/auth/auth.js`.
- Options: `{ method, body, auth, signal }`; truyền `AbortSignal` khi trang cần hủy request cũ.
- `auth: true` sẽ gửi `Authorization: Bearer <token>` từ `localStorage`.
- Lỗi 401 + `auth: true` → xóa session, ném lỗi "Phiên đăng nhập đã hết hạn".
- Không được gọi `fetch` trực tiếp ở các trang riêng lẻ, phải dùng `apiRequest`.

### 3.3 Tên đặt JS
| Mục tiêu | Quy ước | Ví dụ |
|----------|---------|-------|
| Hàm | camelCase | `apiRequest`, `validateEmail`, `readJSON` |
| Hằng số | UPPER_SNAKE_CASE | `API_BASE_URL`, `TOKEN_KEY` |
| Biến | camelCase | `currentUser`, `authToken` |
| File | lowercase | `auth.js`, `utils.js`, `products.js` |
| localStorage key | `owniverse_*` | `owniverse_token`, `owniverse_current_user` |

### 3.4 CSS
- File CSS đặt theo trang: `css/pages/<trang>.css`.
- CSS chung: `css/style.css`, `css/chuanHeader.css`, `css/chuanFooter.css`.
- Không dùng inline style nếu có thể tránh.
- Class tên viết liền kebab-case: `.btn-primary`, `.nav-item`, `.product-card`.

### 3.5 HTML
- Mỗi trang một file `.html` tại root.
- Dùng `meta name="owniverse-api-base"` để override API URL nếu cần.
- Script JS load ở cuối `<body>`, sau các stylesheet.

---

## 4. DATABASE / SQL (Neon PostgreSQL)

- Schema nằm trong `database/create-database-postgresql.sql`; cập nhật DB hiện có bằng migration trong `database/`.
- Không được đổi schema mà không thông báo team.
- Migrate dữ liệu mẫu: `database/seed-data-postgresql.sql`.
- Tên bảng chính trong `create-database-postgresql.sql`: `public.users`, `public.emailverificationcodes`, `public.passwordresettokens`, `public.useraddresses`, `public.artists`, `public.artistimages`, `public.artistevents`, `public.artistapidata`, `public.categories`, `public.products`, `public.productvariants`, `public.productimages`, `public.productpromotions`, `public.wishlists`, `public.shippingmethods`, `public.shippingrates`, `public.paymentmethods`, `public.coupons`, `public.carts`, `public.cartitems`, `public.orders`, `public.orderitems`, `public.orderstatushistory`, `public.payments`, `public.shipments`, `public.shipmentevents`, `public.productreviews`, `public.reviewimages`, `public.communities`, `public.communitymembers`, `public.posts`, `public.postmedia`, `public.postlikes`, `public.postshares`, `public.comments`, `public.reports`, `public.notifications`.
- Bảng bổ sung qua file riêng: `news_categories`, `news_articles` và view `v_news_published` (`database/news-postgresql.sql`), `paymenttransactions` (`database/migration-sepay-payment-postgresql.sql`), `support_requests`/`support_mail` (`database/migration-support.sql`); các cột GHN nằm trong `migration-ghn-shipping-postgresql.sql`.
- Tên cột: snake_case, viết hoa đầu trong SQL (`"userid"`, `"artistid"`).
- Không được xóa hoặc reset dữ liệu production khi đang chạy.

---

## 5. API ROUTES (không được thay đổi)

Route đầy đủ (hơn 130 endpoint) được liệt kê trong [`docs/backend-api.md`](docs/backend-api.md). Nguyên tắc giữ nguyên khi sửa code:

- Không đổi method/path của các route đã có; endpoint mới phải theo nhóm sẵn có (`/api/auth`, `/api/users/me`, `/api/artists`, `/api/communities`, `/api/posts`, `/api/products`, `/api/cart`, `/api/orders`, `/api/news`, `/api/shipping`, `/api/coupons`, `/api/contact`, `/api/uploads`, `/api/webhooks`, nhóm `/api/admin`).
- Không đổi cấu trúc JSON response hiện có; lỗi trả `{ "message": "..." }` với đúng status code.
- Webhook (`/api/webhooks/sepay`, `/api/webhooks/ghn`, `/api/payments/sepay/ipn`) không dùng Bearer token của khách hàng mà xác thực bằng HMAC/chữ ký và mã giao dịch.
- Ví dụ các route gốc vẫn giữ nguyên: `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/users/me`, `POST /api/artists` (Admin), `GET /api/artists`, `GET /api/artists/{key}`, `PUT /api/artists/me` (Artist), `POST /api/admin/users`, `POST /api/admin/products`, `POST /api/admin/categories` (Admin), `POST /api/cart/items`, `POST /api/orders` (Customer).

---

## 6. GIT & COMMIT

- Commit message tiếng Việt, viết hoa đầu câu, không quá dài.
- Format: `[TAG] Mô tả ngắn gọn`
  - `[FIX]`: sửa lỗi
  - `[FEAT]`: tính năng mới
  - `[REFACTOR]`: tái cấu trúc (tránh nếu không cần)
  - `[DOCS]`: cập nhật tài liệu
- Ví dụ: `[FIX] SqlDatabase ném lại exception khi lưu DB thất bại`
- Không commit secrets, connection string, token.
- Trước khi commit: `git status`, `git diff`, `git log --oneline -5`.
- Không force-push, không amend commit đã push.

---

## 7. KIỂM THỬ (TEST)

- Chạy `dotnet build` trước khi commit. Bắt buộc 0 warning, 0 error.
- Chạy `test-api.ps1` chỉ với database/Neon branch cô lập; script tạo tài khoản, đơn hàng và thay đổi tồn kho.
- Port backend mặc định local: `3000`; trên hosting, ưu tiên cổng được cấp qua biến môi trường `PORT`.
- Admin demo chỉ tự bootstrap ở Development khi dùng PostgreSQL localhost.
- Artist demo KAIRO chỉ được tạo/kích hoạt khi bật `ArtistBootstrap:Enabled` và đặt `ArtistBootstrap:Password` bằng User Secrets; không có mật khẩu demo hard-code.
- `TestDataBootstrap` không tự chạy; không giả định customer demo có sẵn.
- Mọi test FAIL phải được ghi lại và xử lý trước khi merge.

---

## 8. KHÔNG ĐƯỢC LÀM

1. Không swallow exception trong `SaveAsync` hay repository.
2. Không tạo dữ liệu giả hoặc gán ID ngẫu nhiên để vượt qua constraint.
3. Không đổi database engine (PostgreSQL → SQL Server).
4. Không thêm tầng kiến trúc mới (service, controller, unit of work...).
5. Không thay đổi route API, HTTP method, cấu trúc JSON response.
6. Không xóa chức năng đang hoạt động.
7. Không thay đổi dữ liệu nghiệp vụ chỉ để test pass.
8. Không call `fetch` trực tiếp bypass `apiRequest` ở frontend.
9. Không commit connection string, password, token vào repo.

---

## 9. CÁCH THÊM TÍNH NĂNG MỚI

1. Thêm model vào `Model.cs` nếu cần.
2. Thêm truy vấn DB vào repository tương ứng (`UserRepository.cs`, ...).
3. Thêm endpoint vào `Program.cs`, tuân theo pattern `app.MapPost/Put/Get/Delete`.
4. Thêm gọi API frontend qua `apiRequest` trong `js/auth/auth.js` hoặc file page tương ứng.
5. Cập nhật `STANDARDIZATION.md` nếu quy ước mới được thêm.

---

Lưu tại: `STANDARDIZATION.md` (root repo). Mọi thành viên phải đọc trước khi viết code đầu tiên.