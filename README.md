# OWNIVERSE - Website thương mại điện tử merchandise nghệ sĩ
**Website:** [Owniverse]([url](https://owniverse.vercel.app/))

## 1. Giới thiệu và mục tiêu dự án

**Owniverse** là dự án website thương mại điện tử dành cho merchandise gắn với nghệ sĩ, được xây dựng theo định hướng D2C (Direct-to-Consumer): một đơn vị vận hành tập trung giới thiệu sản phẩm và kết nối nghệ sĩ với người hâm mộ, thay vì hoạt động như sàn giao dịch nhiều nhà bán.

Website sử dụng dữ liệu minh họa về ba nghệ sĩ **KAIRO, MIRA và RHEA** cùng các sản phẩm như album, áo, phụ kiện và đồ lưu niệm. Dự án hướng tới trải nghiệm khám phá nghệ sĩ, tìm sản phẩm phù hợp và quản lý giỏ hàng trên một giao diện thống nhất.

**Mục tiêu triển khai:**

- Xây dựng giao diện thương mại điện tử có nhận diện thương hiệu nhất quán, hỗ trợ nhiều kích thước màn hình.
- Tổ chức thông tin về nghệ sĩ và sản phẩm theo cấu trúc rõ ràng, thuận tiện để tra cứu.
- Phát triển các tương tác phía trình duyệt: tìm kiếm, lọc, sắp xếp, xem chi tiết và quản lý giỏ hàng.
- Rèn luyện quy trình làm việc nhóm: phân tích yêu cầu, thiết kế giao diện, lập trình, tích hợp, kiểm thử và quản lý mã nguồn.

**Phạm vi hiện tại:** Website frontend được xây dựng bằng HTML, CSS và JavaScript; sản phẩm và giỏ hàng trên một số trang vẫn dùng JavaScript/`localStorage`. Backend ASP.NET Core dùng PostgreSQL qua Npgsql. Trang tin tức gọi API để đọc các bài đã xuất bản; các nội dung seed mới được lưu ở trạng thái nháp cho đến khi được duyệt.

## 2. Thành viên và phân công công việc

| Thành viên | Phần việc được phân công trong giai đoạn hiện tại |
|---|---|
| **Ánh Hằng** | Điều phối và chuẩn bị dự án; thống nhất cấu trúc, quy ước phối hợp và quản lý mã nguồn; phụ trách tổng hợp báo cáo sử dụng AI; phối hợp tích hợp trang chi tiết sản phẩm |
| **Mỹ Dung** | Chuẩn hóa dữ liệu, xây dựng danh sách sản phẩm; phối hợp phát triển giao diện và chức năng giỏ hàng. |
| **Muội Nhiên** | Phát triển tìm kiếm, bộ lọc và sắp xếp sản phẩm; phối hợp tích hợp giỏ hàng với `localStorage`. |
| **Bảo Ngọc** | Phát triển và tích hợp trang chi tiết sản phẩm động theo ID; phối hợp xây dựng chức năng giỏ hàng. |
| **Vy Huỳnh** | Phát triển và tích hợp trang chi tiết nghệ sĩ; thực hiện chức năng lưu và khôi phục dữ liệu giỏ hàng. |
| **Quang Huy** | Tích hợp và kiểm thử website; tổng hợp test case, ghi nhận lỗi; phụ trách README, tài liệu và công việc GitHub trong giai đoạn hoàn thiện. |

## 3. Công nghệ và công cụ sử dụng

| Công nghệ / công cụ | Vai trò |
|---|---|
| **HTML5** | Cấu trúc các trang và thành phần nội dung. |
| **CSS3** | Thiết kế giao diện; sử dụng **Flexbox**, **CSS Grid** và **Media Queries** để bố trí, điều chỉnh responsive. |
| **JavaScript (Vanilla JS)** | Tương tác giao diện, thao tác DOM và gọi backend API qua `apiRequest` ở các luồng đã tích hợp. |
| **Web Storage API (`localStorage`)** | Lưu phiên đăng nhập và một số trạng thái phía trình duyệt. |
| **ASP.NET Core Minimal API (.NET 10)** | Cung cấp API tài khoản, sản phẩm, giỏ hàng, đơn hàng và quản trị. |
| **PostgreSQL / Neon** | Lưu dữ liệu backend và tin tức. |
| **Git và GitHub** | Lưu trữ mã nguồn, theo dõi thay đổi và phối hợp nhóm. |
| **Visual Studio Code, Live Server, Chrome DevTools** | Phát triển, chạy website và kiểm thử giao diện, JavaScript, tài nguyên mạng, dữ liệu lưu trữ. |

## 4. Cấu trúc thư mục dự án

Cấu trúc chính trong bản mã nguồn được cung cấp:

```text
owniverse-ptud-nhom6/
├── index.html                 # Trang chủ
├── about.html                 # Giới thiệu OWNIVERSE
├── products.html              # Danh sách và bộ lọc sản phẩm
├── product-detail.html        # Chi tiết sản phẩm theo ID
├── news.html                  # Danh sách và chi tiết tin tức theo ID
├── artist.html                # Danh sách nghệ sĩ
├── artist-detail.html         # Chi tiết nghệ sĩ
├── cart.html                  # Giỏ hàng
├── chuanHeader.html           # Mẫu header dùng chung
├── chuanFooter.html           # Mẫu footer dùng chung
├── css/
│   ├── style.css              # Kiểu dáng chung
│   ├── chuanHeader.css
│   ├── chuanFooter.css
│   └── pages/                 # CSS cho từng trang
├── js/
│   ├── pages/                 # Logic hiển thị, tìm kiếm, lọc, trang chi tiết
│   ├── cart/                  # Giỏ hàng và localStorage
│   ├── common/                # Tiện ích dùng chung
│   └── data/                  # Thư mục dữ liệu trong cấu trúc dự án
├── images/                    # Hình sản phẩm, nghệ sĩ, banner, logo...
├── database/                  # Schema và seed PostgreSQL
├── docs/                      # Yêu cầu, kế hoạch, thiết kế và nhật ký AI
└── README.md
```

## 5. Giao diện và chức năng hiện có

| Khu vực | Nội dung và chức năng |
|---|---|
| **Trang chủ** | Giới thiệu thương hiệu, banner/carousel, nội dung và liên kết khám phá sản phẩm, nghệ sĩ. |
| **Giới thiệu** | Thông tin thương hiệu và định hướng kết nối nghệ sĩ với người hâm mộ. |
| **Danh sách sản phẩm** | Hiển thị sản phẩm từ dữ liệu JavaScript; tìm kiếm, lọc theo danh mục/nghệ sĩ/giá và sắp xếp. |
| **Chi tiết sản phẩm** | Hiển thị thông tin sản phẩm theo tham số `id` trên URL, lựa chọn số lượng và thêm vào giỏ; có thông báo khi ID không tồn tại. |
| **Nghệ sĩ** | Danh sách ba nghệ sĩ KAIRO, MIRA, RHEA; tìm kiếm nghệ sĩ và xem trang chi tiết theo tham số URL. |
| **Giỏ hàng** | Thêm sản phẩm, cộng dồn sản phẩm trùng ID, tăng/giảm số lượng, xóa sản phẩm, cập nhật tổng tiền và số lượng trên header. |
| **Lưu trữ giỏ hàng** | Duy trì dữ liệu sau khi tải lại trang và đồng bộ giữa các trang thông qua `localStorage`. |
| **Tin tức** | Danh sách và chi tiết bài theo ID, lọc danh mục, phân trang và hiển thị bài đã xuất bản từ PostgreSQL. |
| **Backend API** | API PostgreSQL cho tài khoản, sản phẩm, đơn hàng và tin tức; thao tác quản trị cần quyền phù hợp. |
| **Responsive** | Giao diện đã được quan sát trên Desktop (1366px), Tablet (768px) và Mobile (390px); còn một số điểm cần tối ưu. |

Các trang sản phẩm và giỏ hàng vẫn còn dùng dữ liệu phía trình duyệt; trang tin tức lấy bài đã xuất bản từ API. Backend tính phí vận chuyển thông qua API nối với GHN và thanh toán bằng API nối với Sepay.

## 6. Hướng dẫn cài đặt và chạy website

**Cách 1 - Tải repository:**

```bash
git clone https://github.com/wiwinowo1511/owniverse-ptud-nhom6.git
cd owniverse-ptud-nhom6
```

Hoặc chọn **Code → Download ZIP** trên GitHub, sau đó giải nén.

**Cách 2 - Chạy bằng Live Server:**

1. Mở thư mục dự án có chứa `index.html` bằng **Visual Studio Code**.
2. Cài tiện ích **Live Server** (nếu chưa có).
3. Nhấp phải `index.html` → **Open with Live Server**.
4. Truy cập địa chỉ localhost do Live Server cung cấp; các trang chính có thể được mở qua menu điều hướng.

Các trang frontend tĩnh không yêu cầu cài đặt Node.js. Những luồng gọi API, đặc biệt là quản trị, cần backend và database đang hoạt động. Cổng localhost có thể thay đổi tùy môi trường.

**Khởi tạo PostgreSQL:** cấu hình `ConnectionStrings__Owniverse` cho database PostgreSQL, sau đó chạy các schema/seed tương ứng trong thư mục `database` trên chính database đó. Với database đã tồn tại trước khi bật xác thực email, chạy `database/migration-email-verification-postgresql.sql` một lần trên đúng database của backend (ví dụ SQL Editor của Neon); migration này thêm cột xác thực và bảng `public.emailverificationcodes` mà luồng đăng ký cần. Để bật tin tức, chạy lần lượt `news-postgresql.sql` và `seed-news-articles-postgresql.sql` bằng `psql` hoặc SQL Editor của Neon. Các bài viết mẫu được thêm ở trạng thái `draft`; cần tải ảnh lên, cập nhật URL và xuất bản sau khi duyệt.

Với database PostgreSQL đã có dữ liệu, chạy `database/migration-wishlist-product-catalog-ids-postgresql.sql` một lần để chuyển wishlist cũ sang đúng khóa sản phẩm và `database/migration-product-image-case-postgresql.sql` để sửa đường dẫn ảnh đã lưu. Backend tự bổ sung Facebook cho KAIRO/RHEA khi khởi động, chỉ cập nhật trường Facebook và giữ nguyên các liên kết mạng xã hội khác; SQL tương ứng nằm trong `database/migration-kairo-rhea-facebook-links-postgresql.sql` nếu cần áp dụng thủ công.

**Chạy backend API (cần .NET 10 SDK và PostgreSQL):**

```powershell
Set-Location .\backend\OwniverseApi
dotnet user-secrets set "ConnectionStrings:Owniverse" "<postgresql-connection-string>"
dotnet run
```

Backend kết nối PostgreSQL qua User Secrets khi chạy local hoặc `ConnectionStrings__Owniverse` trên hosting. Cổng mặc định local là `3000`; hosting dùng cổng được cấp qua biến môi trường `PORT` (nếu có). Chỉ tài khoản demo trong Development mới được tự tạo; không dùng thông tin admin demo trên hosting. Endpoint, payload, cấu hình database và kiểm thử được mô tả trong [docs/backend-api.md](docs/backend-api.md). Chạy test trong một terminal khác bằng:

```powershell
powershell -ExecutionPolicy Bypass -File .\backend\test-api.ps1
```

### Deploy frontend lên Vercel

1. Import repository trên Vercel và chọn thư mục gốc của repository làm **Root Directory**.
2. Chọn framework **Other**; website là static HTML/CSS/JavaScript nên không cần build command hay cài Node.js.
3. Giữ backend ASP.NET Core và PostgreSQL trên dịch vụ riêng. Frontend mặc định gọi `https://owniverse-api.onrender.com`; URL này có thể được ghi đè bằng thẻ `<meta name="owniverse-api-base" content="https://api.example.com">` trên trang cần cấu hình.
4. Backend đã cho phép các domain `*.vercel.app` qua CORS. Nếu dùng domain riêng, cấu hình `CorsOrigins__0` (và các chỉ số tiếp theo nếu cần) thành origin đầy đủ, ví dụ `https://owniverse.example.com`.
5. Đảm bảo backend đã được deploy và có `ConnectionStrings__Owniverse` hợp lệ trước khi kiểm tra đăng nhập hoặc các chức năng gọi API. Trên Render, cấu hình thêm `EmailVerification__SecretKey` (Base64 của khóa ngẫu nhiên tối thiểu 32 byte) và các biến `Gmail__SenderEmail`, `Gmail__ClientId`, `Gmail__ClientSecret`, `Gmail__RefreshToken` để gửi mã OTP. Không đặt connection string, khóa OTP hay thông tin Gmail trong frontend/Vercel static assets.

Với frontend host trên Render, đặt `CorsOrigins__0` ở backend thành origin HTTPS chính xác của frontend.

## 7. Vấn đề đã gặp và hướng khắc phục

Trong quá trình tích hợp và kiểm thử, nhóm ghi nhận các vấn đề chính:

| Vấn đề | Nguyên nhân / biểu hiện | Hướng xử lý và hiện trạng |
|---|---|---|
| **CSS không tải được (404)** | Một số trang tham chiếu `css/cart-common.css` nhưng tệp chưa có ở đường dẫn tương ứng. | Bổ sung stylesheet đúng đường dẫn; **chờ xác nhận kết quả kiểm thử lại sau khi áp dụng bản sửa**. |
| **Khai báo trùng JavaScript** | `cart.html` nạp `cart-store.js` hai lần, dẫn tới lỗi `CART_STORAGE_KEY has already been declared`. | Bỏ lần nạp trùng, giữ đúng thứ tự script; **chờ xác nhận kết quả kiểm thử lại**. |
| **Hiển thị khi lọc ít sản phẩm** | Thanh phân trang chưa phản ánh đúng số kết quả đang hiển thị. | Cần tiếp tục điều chỉnh và kiểm tra. |
| **Giao diện Mobile** | Thanh điều hướng có dấu hiệu bị cắt tại viewport 390px. | Cần kiểm tra khả năng cuộn/truy cập menu và tối ưu khi cần. |

## 8. Repository và tài liệu dự án

- **GitHub:** https://github.com/wiwinowo1511/owniverse-ptud-nhom6
- **Tài liệu yêu cầu:** [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md)
- **Backend API:** [`docs/backend-api.md`](docs/backend-api.md)
- **Kế hoạch dự án:** [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md)
- **Nhật ký sử dụng AI:** [`docs/AI_USAGE_LOG.md`](docs/AI_USAGE_LOG.md)

## 9. Sử dụng AI trong quá trình thực hiện

Nhóm sử dụng AI như công cụ **hỗ trợ tham khảo, đề xuất giải pháp và rà soát sản phẩm** trong các giai đoạn:

| Giai đoạn | Nội dung hỗ trợ được ghi nhận |
|---|---|
| **Phân tích và lập kế hoạch** | Hỗ trợ xây dựng, phản biện yêu cầu; gợi ý kế hoạch và phân công công việc. |
| **Thiết kế và phát triển giao diện** | Gợi ý bố cục, HTML/CSS, responsive, kiểm tra các thành phần giao diện và xử lý carousel. |
| **Tích hợp, kiểm thử và tài liệu** | Hỗ trợ xây dựng test case, phân tích thông báo lỗi DevTools, đề xuất cách khắc phục và biên soạn tài liệu dự án. |
