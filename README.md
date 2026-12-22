# OWNIVERSE - Website thương mại điện tử merchandise nghệ sĩ

**Website:** [owniverse.vercel.app](https://owniverse.vercel.app/)

## 1. Giới thiệu và mục tiêu dự án

**Owniverse** là website thương mại điện tử dành cho merchandise gắn với nghệ sĩ, xây dựng theo định hướng D2C (Direct-to-Consumer): một đơn vị vận hành tập trung giới thiệu sản phẩm và kết nối nghệ sĩ với người hâm mộ, thay vì hoạt động như sàn giao dịch nhiều nhà bán. Đây là đồ án môn Phát triển ứng dụng thương mại điện tử của nhóm sinh viên UEH.

| Thông tin học phần | Nội dung |
|---|---|
| Trường | Đại học Kinh tế TP. Hồ Chí Minh - Trường Công nghệ và Thiết kế - Khoa Công nghệ thông tin kinh doanh |
| Môn học | Phát triển ứng dụng TMĐT |
| Giảng viên hướng dẫn | TS. Nguyễn Mạnh Tuấn |
| Mã lớp học phần | 26C1INF50902701 |
| Khóa / Nhóm | Khóa 50 / Nhóm 06 |
| Thời gian thực hiện | 16/10/2026 - 15/12/2026 |

Website dùng dữ liệu minh họa về ba nghệ sĩ **KAIRO, MIRA và RHEA** cùng 27 sản phẩm mẫu như album, áo, phụ kiện và đồ lưu niệm. Hệ thống có ba vai trò người dùng: **khách hàng**, **nghệ sĩ** và **quản trị viên**.

**Mục tiêu triển khai:**

- Xây dựng giao diện thương mại điện tử có nhận diện thương hiệu nhất quán, hỗ trợ nhiều kích thước màn hình.
- Tổ chức thông tin về nghệ sĩ và sản phẩm theo cấu trúc rõ ràng, thuận tiện tra cứu.
- Hoàn thiện luồng mua hàng từ xem sản phẩm, giỏ hàng, thanh toán, vận chuyển đến theo dõi đơn hàng.
- Xây dựng không gian cộng đồng giữa nghệ sĩ và người hâm mộ, cùng khu vực quản trị cho admin và nghệ sĩ.
- Rèn luyện quy trình làm việc nhóm: phân tích yêu cầu, thiết kế, lập trình, tích hợp, kiểm thử, triển khai và quản lý mã nguồn.

**Phạm vi hiện tại:** frontend HTML/CSS/JavaScript thuần triển khai trên Vercel; backend ASP.NET Core Minimal API (.NET 10) triển khai trên Render bằng Docker; cơ sở dữ liệu PostgreSQL trên Neon. Thanh toán SePay và vận chuyển GHN đã được tích hợp ở mức mô phỏng theo cấu hình triển khai (xem [mục 9](#9-giới-hạn-hiện-tại)).

## 2. Thành viên và phân công công việc

| STT | Thành viên | Tài khoản GitHub | Chức năng phụ trách |
|:---:|---|---|---|
| 1 | **Hoàng Thị Mỹ Dung** | [hoangthimydung](https://github.com/hoangthimydung)<br>[m-dzun](https://github.com/m-dzun) | 1. Xây dựng backend và API<br>2. Thiết lập mã giảm giá và khuyến mãi<br>3. Chuẩn hóa dữ liệu và hiển thị danh sách sản phẩm<br>4. Xây dựng trang danh sách sản phẩm<br>5. Xây dựng trang giới thiệu<br>6. Xây dựng giỏ hàng có giao diện và chức năng đầy đủ<br>7. Xây dựng và cải tiến UI/UX các trang dành cho luồng đăng nhập nghệ sĩ<br>8. Cải tiến giao diện trang Cộng đồng |
| 2 | **Nguyễn Thị Ánh Hằng** | [wiwinowo1511](https://github.com/wiwinowo1511) | 1. Tổ chức cấu trúc dự án và quản lý tài nguyên<br>2. Xây dựng trang chủ, menu điều hướng và banner; cải tiến header và footer<br>3. Bổ sung hiệu ứng hover, focus<br>4. Tích hợp trang chi tiết sản phẩm<br>5. Xây dựng trang quản lý tài khoản<br>6. Xây dựng trang thanh toán đơn hàng<br>7. Tích hợp thanh toán SePay<br>8. Thiết kế trang quản trị và Dashboard<br>9. Cải tiến UI/UX giao diện các trang và tạo intro canvas phối cảnh<br>10. Xây dựng và cải tiến trang Tin tức<br>11. Xây dựng chức năng Thông báo<br>12. Kết nối và triển khai hosting: frontend trên Vercel, API trên Render, database trên Neon<br>13. Sửa các lỗi phát sinh trong luồng backend cho khách hàng và admin |
| 3 | **Phạm Quang Huy** | [huypham32261020149-work](https://github.com/huypham32261020149-work) | 1. Thiết kế trang thanh toán đơn hàng<br>2. Thiết kế wireframe trang quản trị và Dashboard |
| 4 | **Phạm Lê Bảo Ngọc** | [plbngjc](https://github.com/plbngjc) | 1. Xây dựng trang chi tiết sản phẩm và trang giới thiệu<br>2. Thiết kế trang chi tiết sản phẩm<br>3. Xây dựng giỏ hàng có giao diện và chức năng đầy đủ<br>4. Xây dựng backend và API<br>5. Xây dựng trang dành cho luồng đăng nhập admin<br>6. Xây dựng luồng admin<br>7. Kiểm thử và sửa lỗi luồng admin<br>8. Bổ sung và hoàn thiện trang tin tức cho luồng admin<br>9. Cải tiến UI/UX cho trang quản trị |
| 5 | **Nguyễn Muội Nhiên** | [NhienNguyen-ueh](https://github.com/NhienNguyen-ueh) | 1. Thiết kế cơ sở dữ liệu<br>2. Xây dựng và cải tiến trang quản lý vận chuyển<br>3. Tích hợp tìm kiếm, lọc và sắp xếp sản phẩm<br>4. Tích hợp `localStorage` để lưu giỏ hàng<br>5. Thiết kế responsive cho các trang<br>6. Tích hợp API vận chuyển kết nối với Giao Hàng Nhanh (GHN) |
| 6 | **Huỳnh Ngọc Phương Vy** | [vyhuynh1806](https://github.com/vyhuynh1806) | 1. Thiết kế cơ sở dữ liệu<br>2. Quản lý thông tin khách hàng<br>3. Xây dựng trang danh sách nghệ sĩ<br>4. Xây dựng trang chi tiết nghệ sĩ<br>5. Thiết kế bộ nhận diện Owniverse<br>6. Thiết kế và cải tiến wireframe trang admin, trang tài khoản và 5 trang chính trên thanh điều hướng<br>7. Thiết kế header và footer<br>8. Cải tiến và đồng bộ UI giữa các trang<br>9. Tích hợp API kết nối với Gmail cho đăng nhập, đăng ký |

## 3. Chức năng hiện có

### 3.1. Theo vai trò người dùng

| Vai trò | Giá trị trong hệ thống | Chức năng chính |
|---|---|---|
| **Khách (chưa đăng nhập)** | - | Xem trang chủ, giới thiệu, sản phẩm, nghệ sĩ, tin tức, cộng đồng công khai, FAQ và chính sách; tìm kiếm, lọc, sắp xếp. Các thao tác thêm vào giỏ hàng, mua ngay và yêu thích yêu cầu đăng nhập |
| **Khách hàng** | `customer` | Đăng ký (xác thực OTP qua email), đăng nhập, quên/đặt lại mật khẩu; quản lý hồ sơ, sổ địa chỉ, danh sách yêu thích; thêm giỏ hàng, đặt hàng, thanh toán, theo dõi/hủy đơn, tải hóa đơn PDF; tham gia cộng đồng, đăng bài, thích, bình luận, chia sẻ; nhận thông báo |
| **Nghệ sĩ** | `artist` | Đăng nhập vào **Artist Panel**: tổng quan, hồ sơ nghệ sĩ, sự kiện, cộng đồng của mình (đăng bài, đăng lại bài của fan), thông báo, cài đặt |
| **Quản trị viên** | `admin` | Trang quản trị `admin.html`: dashboard thống kê, quản lý sản phẩm/danh mục, nghệ sĩ, người dùng, đơn hàng/vận chuyển, khuyến mãi, tin tức |

Tài khoản nghệ sĩ do admin tạo và gắn với hồ sơ nghệ sĩ. Chi tiết phân quyền xem [`docs/user-roles.md`](docs/user-roles.md).

### 3.2. Theo khu vực giao diện

| Khu vực | Nội dung và chức năng |
|---|---|
| **Trang chủ** | Intro canvas phối cảnh điều khiển bằng thanh cuộn (camera bay qua ba chòm sao KAIRO, MIRA, RHEA, có nút "Bỏ qua intro"), carousel 4 banner tự chuyển, khối sản phẩm và nghệ sĩ nổi bật, liên kết khám phá |
| **Giới thiệu** | Thông tin thương hiệu và định hướng kết nối nghệ sĩ với người hâm mộ |
| **Danh sách sản phẩm** | 27 sản phẩm mẫu; tìm kiếm (kể cả không dấu), lọc theo nghệ sĩ/danh mục (cha - con)/khoảng giá, sắp xếp theo giá tăng/giảm, phân trang 16 sản phẩm mỗi trang; hiển thị giá sau khuyến mãi |
| **Chi tiết sản phẩm** | Dữ liệu theo tham số `id`, ảnh, biến thể, giá và tồn kho kiểm tra từ backend, chọn số lượng, thêm giỏ hàng, mua ngay, yêu thích, sản phẩm liên quan |
| **Nghệ sĩ** | Danh sách và chi tiết KAIRO, MIRA, RHEA; hồ sơ, liên kết mạng xã hội, sản phẩm của nghệ sĩ |
| **Giỏ hàng** | Thêm (cần đăng nhập), cộng dồn, tăng/giảm (giới hạn 1-99), xóa sản phẩm; tổng tiền, tiến độ miễn phí vận chuyển; lưu bằng `localStorage`, đồng bộ giữa các trang và cập nhật số lượng trên header |
| **Thanh toán** | Thông tin người nhận, địa chỉ, ghi chú, mã giảm giá kiểm tra ở server; COD hoặc chuyển khoản SePay VietQR (webhook xác nhận, tự cập nhật trạng thái); phí vận chuyển GHN khi được bật; mã yêu cầu `checkoutRequestId` chống tạo đơn trùng |
| **Đơn hàng** | Trang xác nhận đơn, lịch sử và chi tiết đơn, theo dõi hành trình vận chuyển, hủy đơn, hóa đơn PDF; đơn chờ thanh toán quá hạn tự hủy và hoàn tồn |
| **Tài khoản** | Hồ sơ, đổi mật khẩu, sổ địa chỉ, đơn hàng, yêu thích, cộng đồng đã tham gia |
| **Cộng đồng** | Cộng đồng của từng nghệ sĩ: bài viết mục Fan/Artist, thích, bình luận, chia sẻ/đăng lại, bảng xếp hạng tuần, quy định cộng đồng, tải ảnh bài viết |
| **Thông báo** | Thông báo của tài khoản về tương tác cộng đồng và hoạt động liên quan; đánh dấu đã đọc/chưa đọc |
| **Tin tức** | Danh sách và chi tiết bài viết theo ID, lọc danh mục, phân trang 6 bài mỗi trang; chỉ hiển thị bài đã xuất bản |
| **Hỗ trợ và chính sách** | Biểu mẫu liên hệ (kèm thư xác nhận qua Gmail), FAQ, vận chuyển và đổi trả, bảo mật, điều khoản |
| **Artist Panel** | `artist-panel/`: tổng quan, hồ sơ, sự kiện, quản lý cộng đồng, thông báo, cài đặt dành cho nghệ sĩ |
| **Admin** | Dashboard 7/30/90 ngày (doanh thu, đơn hàng, top sản phẩm, biểu đồ theo danh mục/nghệ sĩ/người dùng/khuyến mãi/tin tức), CRUD sản phẩm - biến thể - danh mục - nghệ sĩ - tin tức, quản lý người dùng, đơn hàng, vận đơn và khuyến mãi |
| **Responsive** | Giao diện được thiết kế cho Desktop, Tablet và Mobile; đã kiểm thử trên Desktop và Mobile (xem [mục 10](#10-kiểm-thử-và-bảo-mật)) |

## 4. Công nghệ và công cụ sử dụng

| Công nghệ / công cụ | Vai trò |
|---|---|
| **HTML5** | Cấu trúc các trang và thành phần nội dung |
| **CSS3** | Giao diện, **Flexbox**, **CSS Grid** và **Media Queries** cho responsive |
| **JavaScript (Vanilla JS)** | Tương tác giao diện, thao tác DOM, gọi backend qua `apiRequest` |
| **Web Storage API (`localStorage`)** | Lưu giỏ hàng, phiên đăng nhập và một số trạng thái phía trình duyệt |
| **ASP.NET Core Minimal API (.NET 10)** | API tài khoản, sản phẩm, đơn hàng, thanh toán, cộng đồng, tin tức và quản trị |
| **Dapper + Npgsql** | Truy cập PostgreSQL |
| **PostgreSQL / Neon** | Cơ sở dữ liệu |
| **Gmail API (Google.Apis.Gmail.v1, MimeKit)** | Gửi mã OTP, thư khôi phục mật khẩu, thư xác nhận đơn hàng và hỗ trợ |
| **SePay** | Thanh toán chuyển khoản VietQR, webhook xác nhận thanh toán |
| **Giao Hàng Nhanh (GHN)** | Tỉnh/phường, báo giá, vận đơn, theo dõi hành trình, webhook |
| **QuestPDF** | Xuất hóa đơn PDF |
| **Docker** | Đóng gói backend để triển khai trên Render |
| **Vercel, Render, Neon** | Hosting frontend, API và database |
| **Git và GitHub** | Lưu trữ mã nguồn, theo dõi thay đổi và phối hợp nhóm |
| **Visual Studio Code, Live Server, Chrome DevTools** | Phát triển, chạy website và kiểm thử giao diện, JavaScript, mạng, dữ liệu lưu trữ |

## 5. Kiến trúc triển khai

```text
Trình duyệt ──► Frontend tĩnh (Vercel) ──► Backend ASP.NET Core (Render, Docker) ──► PostgreSQL (Neon)
                                                │
                                                ├── Gmail API   (OTP, mail đơn hàng, mail hỗ trợ)
                                                ├── SePay       (webhook thanh toán)
                                                └── GHN         (vận chuyển, webhook vận đơn)
```

## 6. Cấu trúc thư mục dự án

```text
owniverse-ptud-nhom6/
├── index.html                 # Trang chủ
├── about.html                 # Giới thiệu
├── products.html              # Danh sách và bộ lọc sản phẩm
├── product-detail.html        # Chi tiết sản phẩm theo ID
├── cart.html                  # Giỏ hàng
├── checkout.html              # Thanh toán đơn hàng
├── order-confirmation.html    # Xác nhận đơn hàng
├── artist.html                # Danh sách nghệ sĩ
├── artist-detail.html         # Chi tiết nghệ sĩ
├── community.html             # Cộng đồng
├── news.html                  # Tin tức
├── noti.html                  # Thông báo
├── account.html               # Tài khoản khách hàng
├── login.html, register.html, verify-email.html, forgot-password.html
│                              # Đăng nhập, đăng ký, xác thực email, quên mật khẩu
├── admin.html                 # Trang quản trị và dashboard
├── artist-account.html, artist-profile.html, artist-settings.html,
│   artist-community.html, artist-community-management.html
│                              # Trang dành cho luồng nghệ sĩ và cộng đồng nghệ sĩ
├── artist-panel/              # Artist Panel: dashboard, hồ sơ, cộng đồng, thông báo, cài đặt
├── contact.html, faq.html, shipping-returns.html,
│   privacy-policy.html, terms-of-service.html
│                              # Liên hệ hỗ trợ, FAQ và các trang chính sách
├── chuanHeader.html           # Mẫu header dùng chung
├── chuanFooter.html           # Mẫu footer dùng chung
├── css/
│   ├── style.css              # Kiểu dáng chung
│   ├── chuanHeader.css, chuanFooter.css, global-search-live.css
│   ├── auth/                  # CSS cho đăng nhập, đăng ký, quên mật khẩu
│   ├── common/                # CSS thành phần dùng chung (menu tài khoản, phản hồi...)
│   └── pages/                 # CSS cho từng trang (kể cả theme galaxy)
├── js/
│   ├── auth/                  # Đăng nhập, đăng ký, OTP, đổi mật khẩu, phiên đăng nhập
│   ├── cart/                  # Giỏ hàng và localStorage
│   ├── common/                # Tiện ích, phân quyền, tìm kiếm, thông báo, hiệu ứng nền
│   └── pages/                 # Logic hiển thị và tương tác của từng trang
├── images/                    # Hình sản phẩm, nghệ sĩ, banner, tin tức, bài viết, logo, thanh toán...
├── backend/
│   ├── OwniverseApi/          # ASP.NET Core Minimal API (.NET 10), Dockerfile
│   └── test-api.ps1           # Kịch bản kiểm thử API
├── database/                  # Schema, seed và migration PostgreSQL
├── docs/                      # Yêu cầu, kế hoạch, thiết kế, API, thanh toán, nhật ký AI
├── STANDARDIZATION.md         # Quy ước code backend và frontend
└── README.md
```

## 7. Hướng dẫn cài đặt và chạy

### 7.1. Tải mã nguồn

```bash
git clone https://github.com/wiwinowo1511/owniverse-ptud-nhom6.git
cd owniverse-ptud-nhom6
```

Hoặc chọn **Code → Download ZIP** trên GitHub, sau đó giải nén.

### 7.2. Chạy frontend

1. Mở thư mục dự án bằng **Visual Studio Code**.
2. Cài tiện ích **Live Server** (nếu chưa có).
3. Nhấp phải `index.html` → **Open with Live Server**.

Frontend là website tĩnh, không cần Node.js hay bước build. Khi mở bằng `localhost` hoặc `127.0.0.1`, frontend gọi API tại `http://localhost:3000`, vì vậy cần chạy backend ở máy (mục 7.4). Nếu muốn trỏ tới một API khác, khai báo `window.OWNIVERSE_API_BASE` trước khi nạp `js/auth/auth.js`. Khi chạy trên domain khác (ví dụ Vercel), frontend dùng địa chỉ trong `localStorage` (`owniverse_api_base`), thẻ `<meta name="owniverse-api-base" content="...">` hoặc mặc định `https://owniverse-api.onrender.com`.

### 7.3. Khởi tạo database PostgreSQL

Cần một database PostgreSQL (ví dụ trên Neon). Chạy theo thứ tự:

1. `database/create-database-postgresql.sql`: tạo schema.
2. `database/seed-data-postgresql.sql`: dữ liệu nghệ sĩ, danh mục, sản phẩm, tài khoản cộng đồng mẫu.
3. Các migration `database/migration-*.sql` theo tính năng cần dùng (bảng dưới). Các migration được viết theo hướng bổ sung, an toàn khi chạy trên dữ liệu hiện có.
4. (Tùy chọn) `database/seed-orders-postgresql.sql` để tạo đơn hàng demo, chạy sau `seed-data-postgresql.sql`.

| Nhóm | Migration |
|---|---|
| Tài khoản | `migration-email-verification-postgresql.sql` (OTP đăng ký, chạy một lần trên database của backend), `migration-account-recovery.sql`, `migration-user-username-postgresql.sql` |
| Sản phẩm và khuyến mãi | `migration-product-catalog-27-stock-100-postgresql.sql`, `migration-product-image-case-postgresql.sql`, `migration-product-promotions-postgresql.sql`, `migration-coupon-expiry-nullable-postgresql.sql`, `migration-wishlist-product-catalog-ids-postgresql.sql` |
| Đơn hàng, thanh toán, vận chuyển | `migration-sepay-payment-postgresql.sql`, `migration-ghn-shipping-postgresql.sql`, `migration-cancel-request-postgresql.sql`, `migration-order-mail.sql` |
| Nghệ sĩ và cộng đồng | `migration-artist-events-community-seed-postgresql.sql`, `migration-artist-profile-data-json.sql`, `migration-community-post-sharing-postgresql.sql`, `migration-community-rules-postgresql.sql`, `migration-kairo-*.sql`, `migration-mira-social-links-postgresql.sql` |
| Hỗ trợ khách hàng | `migration-support.sql` |
| Tin tức | `news-postgresql.sql`, sau đó `seed-news-articles-postgresql.sql` (bài mẫu ở trạng thái `draft`, cần tải ảnh, cập nhật URL và xuất bản sau khi duyệt) |

Backend tự bổ sung Facebook cho KAIRO/RHEA khi khởi động, chỉ cập nhật trường Facebook và giữ nguyên các liên kết mạng xã hội khác; SQL tương ứng nằm trong `database/migration-kairo-rhea-facebook-links-postgresql.sql` nếu cần áp dụng thủ công. Hai file `create-database.sql` và `seed-data.sql` (không có hậu tố `postgresql`) là bản SQL Server cũ, không dùng với backend hiện tại.

### 7.4. Chạy backend API (cần .NET 10 SDK và PostgreSQL)

```powershell
Set-Location .\backend\OwniverseApi
dotnet user-secrets set "ConnectionStrings:Owniverse" "<postgresql-connection-string>"
dotnet run
```

Cổng mặc định là `3000`; hosting dùng cổng được cấp qua biến môi trường `PORT`. Tài khoản admin demo chỉ tự tạo ở môi trường Development với PostgreSQL localhost; không dùng thông tin admin demo trên hosting. Endpoint, payload và hướng dẫn chi tiết xem [docs/backend-api.md](docs/backend-api.md).

Kiểm thử API trong một terminal khác (backend đang chạy):

```powershell
powershell -ExecutionPolicy Bypass -File .\backend\test-api.ps1
```

### 7.5. Biến môi trường và cấu hình backend

Chạy local dùng User Secrets; trên hosting dùng biến môi trường (dấu `:` thay bằng `__`). Không đưa các giá trị bí mật vào mã nguồn, frontend hoặc Vercel.

| Cấu hình | Mục đích |
|---|---|
| `ConnectionStrings__Owniverse` | Chuỗi kết nối PostgreSQL (bắt buộc) |
| `PORT` | Cổng lắng nghe (mặc định `3000`) |
| `CorsOrigins__0`, `CorsOrigins__1`... | Origin frontend được phép gọi API (localhost và `*.vercel.app` đã được cho phép sẵn) |
| `EmailVerification__SecretKey` | Khóa OTP, Base64 của khóa ngẫu nhiên tối thiểu 32 byte |
| `Gmail__SenderEmail`, `Gmail__ClientId`, `Gmail__ClientSecret`, `Gmail__RefreshToken` | Gửi OTP và các thư hệ thống qua Gmail API |
| `OrderMail__Enabled` (+ `OrderMail__TestEmail` hoặc `OrderMail__AllVerifiedFromUtc`) | Bật gửi thư xác nhận đơn hàng |
| `Support__Enabled` | Bật hàng đợi gửi thư xác nhận yêu cầu hỗ trợ |
| `SePay__BankCode`, `SePay__AccountNumber`, `SePay__AccountHolder`, `SePay__PaymentCodePrefix`, `SePay__BankWebhookSecret`, `SePay__WebhookSecret` | Thanh toán chuyển khoản SePay và xác thực webhook |
| `Ghn__EnableCheckout`, `Ghn__EnableShipmentCreation`, `Ghn__EnableWebhook`, `Ghn__Token`, `Ghn__ShopId`, `Ghn__FromDistrictId`, `Ghn__FromWardId`, `Ghn__WebhookSecret` | Vận chuyển GHN (các cờ mặc định tắt) |
| `AutoCancelPendingHours` | Số giờ trước khi đơn chờ thanh toán tự hủy (mặc định 24) |

Chi tiết thanh toán SePay xem [docs/thanh-toan.md](docs/thanh-toan.md).

## 8. Triển khai (deploy)

### Frontend lên Vercel

1. Import repository trên Vercel và chọn thư mục gốc của repository làm **Root Directory**.
2. Chọn framework **Other**; website là HTML/CSS/JavaScript tĩnh nên không cần build command hay cài Node.js.
3. Frontend mặc định gọi `https://owniverse-api.onrender.com`; có thể ghi đè bằng thẻ `<meta name="owniverse-api-base" content="https://api.example.com">` trên trang cần cấu hình.
4. Backend cho phép các domain `*.vercel.app` qua CORS. Nếu dùng domain riêng, cấu hình `CorsOrigins__0` (và các chỉ số tiếp theo nếu cần) thành origin đầy đủ, ví dụ `https://owniverse.example.com`.

### Backend lên Render (Docker) và database trên Neon

1. Tạo Web Service trên Render từ thư mục `backend/OwniverseApi` (đã có `Dockerfile`, dùng .NET 10, lắng nghe cổng `PORT`).
2. Tạo database PostgreSQL trên Neon và chạy schema, seed, migration như mục 7.3 bằng `psql` hoặc SQL Editor của Neon.
3. Cấu hình các biến môi trường ở mục 7.5, tối thiểu `ConnectionStrings__Owniverse`, `EmailVerification__SecretKey` và các biến `Gmail__*` để gửi OTP.
4. Đặt URL HTTPS của backend làm API cho frontend và đảm bảo backend đã chạy trước khi kiểm tra đăng nhập hoặc các chức năng gọi API.
5. Với webhook SePay và GHN, dùng endpoint HTTPS công khai của backend (`/api/webhooks/sepay`, `/api/webhooks/ghn`).

Ảnh tải lên được lưu trong `wwwroot/uploads` của backend, không nằm trong Neon; cần ổ đĩa lưu trữ bền vững hoặc object storage nếu muốn giữ ảnh sau khi restart hoặc deploy lại trên Render.

## 9. Giới hạn hiện tại

- **Thanh toán:** có COD và chuyển khoản SePay (mã thanh toán, VietQR, webhook xác thực HMAC-SHA256, polling 3 giây). Nhóm đã chạy thử đến khi SePay gửi webhook xác nhận thành công.
- **Vận chuyển:** GHN đã tích hợp đầy đủ nhưng các cờ `Ghn__Enable*` mặc định tắt; khi tắt, checkout dùng cách tính phí phía server không qua GHN.
- **Giỏ hàng:** giao diện dùng `localStorage`; thêm vào giỏ và mua ngay yêu cầu đăng nhập; backend kiểm tra lại giá và tồn kho khi đặt hàng.
- **Đánh giá sản phẩm:** mục đánh giá ở trang chi tiết dùng dữ liệu mẫu và `localStorage`, chưa có API đánh giá.
- **Bộ lọc sản phẩm:** chưa có bộ lọc riêng theo màu, kích thước, chất liệu, tình trạng.
- **Chưa có:** pre-order, lịch mở bán, vai trò Staff/Collaborator, dashboard doanh thu và quản lý tồn kho riêng cho nghệ sĩ.
- **Tồn kho:** chưa có lịch sử điều chỉnh tồn kho.
- **Giao diện Responsive:** còn một số điểm cần tối ưu trên Mobile (mục menu nằm ngoài vùng hiển thị, chữ nút "Thêm vào giỏ hàng" xuống nhiều dòng, nhãn biểu đồ sản phẩm bán chạy ở trang Admin khó đọc).
- **Cần xác minh thêm:** URL chưa cập nhật theo từ khóa tìm kiếm mới; phân trang chưa phản ánh đúng số kết quả sau khi lọc.
- Phần đối chiếu đầy đủ giữa yêu cầu và mã nguồn xem tại mục 7 của [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).

## 10. Kiểm thử và bảo mật

**Biện pháp bảo mật đã triển khai (theo rà soát mã nguồn):**

- Mật khẩu băm bằng `PasswordHasher`; Bearer Token gắn với phiên phía server, hết hạn sau 90 phút không hoạt động; từ chối tài khoản bị khóa hoặc chưa xác thực email.
- Phân quyền theo vai trò (`CheckRole()` trả 401/403) và kiểm tra quyền sở hữu đơn hàng, thanh toán theo `UserId` của phiên.
- Truy vấn tham số hóa bằng Dapper; hiển thị nội dung người dùng bằng `textContent` để hạn chế XSS.
- Webhook SePay xác minh HMAC-SHA256, thời gian gửi (300 giây), tài khoản nhận, số tiền và mã giao dịch không trùng.
- Voucher kiểm tra ở backend và khóa bản ghi trong transaction khi tạo đơn.
- Giới hạn tần suất theo IP cho OTP, đăng ký, khôi phục mật khẩu và liên hệ; token khôi phục mật khẩu ngẫu nhiên, lưu hash, hết hạn sau 15 phút và chỉ dùng một lần.

Một số hạng mục chưa kiểm chứng đầy đủ hoặc cần bổ sung: giới hạn tần suất cho đăng nhập, voucher và webhook; thu hẹp CORS ở môi trường production; cấu hình HTTPS/HSTS và CSP.

## 11. Repository và tài liệu dự án

- **GitHub:** https://github.com/wiwinowo1511/owniverse-ptud-nhom6
- **Yêu cầu và trạng thái triển khai:** [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md)
- **Backend API:** [`docs/backend-api.md`](docs/backend-api.md)
- **Vai trò và phân quyền:** [`docs/user-roles.md`](docs/user-roles.md)
- **Thanh toán SePay:** [`docs/thanh-toan.md`](docs/thanh-toan.md)
- **Quy trình nghiệp vụ:** [`docs/business-workflow.md`](docs/business-workflow.md)
- **Thiết kế giao diện:** [`docs/ui-design.md`](docs/ui-design.md), [`docs/chuan-giao-dien.md`](docs/chuan-giao-dien.md)
- **Kế hoạch dự án:** [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md)
- **Phân tích đối thủ:** [`docs/competitor-analysis.md`](docs/competitor-analysis.md)
- **Quy ước code:** [`STANDARDIZATION.md`](STANDARDIZATION.md)
- **Nhật ký sử dụng AI:** [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md)

## 12. Sử dụng AI trong quá trình thực hiện

Nhóm sử dụng AI như công cụ **hỗ trợ tham khảo, đề xuất giải pháp và rà soát sản phẩm** trong các giai đoạn:

| Giai đoạn | Nội dung hỗ trợ được ghi nhận |
|---|---|
| **Phân tích và lập kế hoạch** | Hỗ trợ xây dựng, phản biện yêu cầu; gợi ý kế hoạch và phân công công việc |
| **Thiết kế và phát triển** | Gợi ý bố cục, HTML/CSS, responsive, kiểm tra các thành phần giao diện; hỗ trợ viết và rà soát code frontend, backend |
| **Tích hợp, kiểm thử và tài liệu** | Hỗ trợ xây dựng test case, phân tích thông báo lỗi DevTools, đề xuất cách khắc phục và biên soạn tài liệu dự án |
