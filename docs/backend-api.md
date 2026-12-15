# Backend API: xác thực, sản phẩm, giỏ hàng, đơn hàng, thanh toán, cộng đồng và tin tức

Backend dùng ASP.NET Minimal API, Npgsql và PostgreSQL. Không lưu connection string trong file cấu hình được commit. Khi chạy local, đặt bằng User Secrets:

```powershell
Set-Location .\backend\OwniverseApi
dotnet user-secrets set "ConnectionStrings:Owniverse" "<postgresql-connection-string>"
dotnet run
```

Backend mặc định lắng nghe `http://localhost:3000` khi chạy local. Render cung cấp `PORT` tự động và backend sẽ ưu tiên cổng đó khi deploy; cấu hình biến môi trường `ConnectionStrings__Owniverse` bằng connection string của Neon. Với frontend không chạy ở localhost hoặc `*.vercel.app`, cấu hình thêm `CorsOrigins__0` bằng origin HTTPS chính xác của frontend. Không đưa connection string vào frontend.

Các bảng cần thiết phải được khởi tạo trước khi gọi API. Với database đã có từ trước khi bật xác thực email, chạy `database/migration-email-verification-postgresql.sql` một lần trên đúng database mà backend dùng. File này thêm `emailverifiedat`, `requiresverification` và tạo `public.emailverificationcodes`; thiếu bảng OTP sẽ làm `POST /api/auth/register` lỗi PostgreSQL `42P01` và trình duyệt có thể hiển thị thêm lỗi CORS do phản hồi lỗi 500 không có header CORS. `create-database-postgresql.sql` đã tạo schema OTP cho database mới. Để bật phần tin tức, chạy `database/news-postgresql.sql`, sau đó `database/seed-news-articles-postgresql.sql` trên PostgreSQL/Neon. File seed có thể chạy lặp lại và chỉ tạo bài viết ở trạng thái `draft`; tải ảnh lên, cập nhật URL, rồi xuất bản sau khi duyệt. Mỗi request thay đổi dữ liệu của các module hiện có được ghi trong transaction trước khi phản hồi thành công.

## Đăng ký và xác thực email

`POST /api/auth/register` tạo tài khoản ở trạng thái chờ xác thực, phát hành OTP rồi gửi email. Trên Render cần đặt `EmailVerification__SecretKey` (Base64 của ít nhất 32 byte ngẫu nhiên) và cấu hình Gmail API bằng `Gmail__SenderEmail`, `Gmail__ClientId`, `Gmail__ClientSecret`, `Gmail__RefreshToken`. Nếu API trả `201` với `emailSent: false`, tài khoản đã được tạo nhưng email chưa gửi được; kiểm tra các biến Gmail và log backend, sau đó dùng chức năng gửi lại mã. Xác thực bằng `POST /api/auth/verify-email`; gửi lại mã bằng `POST /api/auth/resend-otp`.

Với database đã có dữ liệu, chạy `database/migration-wishlist-product-catalog-ids-postgresql.sql` một lần để ánh xạ wishlist cũ sang ProductId trong database và `database/migration-product-image-case-postgresql.sql` để sửa các đường dẫn ảnh sai chữ hoa/thường. Khuyến mãi sản phẩm được lưu riêng trong `public.productpromotions`; backend tự tạo bảng và gán mức giảm cho các album KAIRO (10%), RHEA (15%) và MIRA (20%) theo nghệ sĩ cùng slug danh mục khi khởi động. Có thể chạy lại `database/migration-product-promotions-postgresql.sql` để áp dụng trước khi deploy hoặc cập nhật các mức giảm. Backend tự bổ sung Facebook cho KAIRO/RHEA khi khởi động; thao tác chỉ cập nhật trường `facebook`, giữ nguyên các liên kết social còn lại. Có thể chạy `database/migration-kairo-rhea-facebook-links-postgresql.sql` thủ công nếu cần áp dụng ngoài backend.

## Hồ sơ nghệ sĩ

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/artists/me` | Lấy hồ sơ đã liên kết với tài khoản nghệ sĩ hiện tại |
| `PUT` | `/api/artists/me` | Cập nhật các trường hồ sơ được gửi lên |
| `POST` | `/api/artists` | Admin tạo nghệ sĩ; bắt buộc gửi `userId` của tài khoản có vai trò `artist` |
| `PUT` | `/api/admin/artists/{id}/account` | Admin gắn hồ sơ với tài khoản artist hiện có |

Hồ sơ tự cập nhật hỗ trợ `name`, `slug`, `realName`, `birthDate`, `debutDate`, `hometown`, `description`, `summary`, `avatar`, `cover`, `photo`, `photos` (tối đa 12 ảnh) và `social` (`facebook`, `instagram`, `youtube`, `tiktok`). Ảnh được lưu cùng dữ liệu hồ sơ và đồng bộ thứ tự vào bảng `ArtistImages` hiện có; các trường không gửi lên được giữ nguyên. Slug `me`, slug dạng số, tên trùng hoặc slug đã dùng sẽ bị từ chối.

Tạo tài khoản artist trước trong phần quản trị, sau đó dùng ID hiển thị trong danh sách tài khoản khi tạo hồ sơ mới hoặc gắn hồ sơ có sẵn. Nghệ sĩ không có tài khoản liên kết không được tạo thành công vì `Artists.UserId` bắt buộc trong schema.

Khi `GET /api/artists/me` trả 404 với thông báo chưa liên kết hồ sơ, đăng nhập admin trên đúng backend/database đang deploy, lấy user ID artist từ `/api/admin/users?role=artist` và artist ID từ `/api/admin/artists`, rồi gọi `PUT /api/admin/artists/{artistId}/account` với body `{"userId": <userId>}`. API lưu liên kết vào PostgreSQL; sau khi thành công, đăng nhập lại bằng tài khoản artist. Nếu backend không kết nối được database, nó sẽ không khởi động bình thường; nếu thao tác lưu thất bại, API trả 500.

Thông báo trong Artist Panel dùng chung API PostgreSQL theo tài khoản đăng nhập: `GET /api/users/me/notifications` để tải, `PATCH /api/users/me/notifications/{notificationId}/read` để đánh dấu đã đọc và `POST /api/users/me/notifications/read-all` để đánh dấu tất cả. Trang tổng quan hiển thị tối đa 5 thông báo mới nhất trong menu và hoạt động gần đây; thông báo được tạo từ tương tác bài viết và lần đầu customer tham gia cộng đồng. Seed mẫu thêm 3 lượt thích và 2 bình luận cho mỗi bài viết mẫu cùng thông báo thành viên mới; database hiện có cần chạy migration `database/migration-artist-events-community-seed-postgresql.sql`.

Trong Artist Panel, `GET /api/communities/{id}/members` đọc thành viên từ `CommunityMembers`; tài khoản customer được thêm vào bảng này khi tham gia community. Seed PostgreSQL tạo 100/110/120 tài khoản mẫu bị khóa và liên kết vào ba cộng đồng KAIRO/MIRA/RHEA để hiển thị số lượng cùng danh sách thành viên. `POST /api/communities/{id}/posts` ghi bài vào `Posts` và ảnh vào `PostMedia` trong transaction, rồi trả `201 Created` kèm `postId` sau khi commit. Backend tự gán `Section`: customer đăng vào `Fan`, artist sở hữu community đăng vào `Artist`; yêu cầu chọn sai section bị từ chối. `GET /api/communities/{id}/posts?section=Fan|Artist` chỉ trả bài thuộc mục được chọn. Nghệ sĩ có thể đăng lại bài Fan cùng community bằng `POST /api/posts/{postId}/repost` với body `{"caption":"..."}`; caption có thể để trống. API tạo một bài Artist mới liên kết `SharedPostId` tới bài gốc, kèm thông báo cho thành viên và trả `201 Created`. Bài repost trả thêm `sharedPostId` cùng object `sharedPost` chứa tác giả, nội dung, ngày đăng và media gốc. Nghệ sĩ không thể repost bài ẩn/đã xóa, bài Artist hoặc bài thuộc community khác. Với database PostgreSQL đã có dữ liệu, chạy `database/migration-community-post-sharing-postgresql.sql` trước khi dùng endpoint này. Seed PostgreSQL thêm bài mẫu cho cả hai mục ở mỗi cộng đồng, dùng ảnh artists/events. `POST /api/uploads/images` trả đường dẫn tương đối của API; frontend chuẩn hóa đường dẫn theo API base URL đã cấu hình để dùng được sau HTTPS proxy như Render. Tệp upload nằm trong `wwwroot/uploads` trên backend, không nằm trong Neon. Muốn ảnh upload còn tồn tại sau khi Render thay thế filesystem, phải gắn persistent disk vào đúng thư mục này hoặc chuyển sang object storage; nếu chưa cấu hình lưu trữ bền vững thì upload có thể mất sau restart/deploy.

Bảng xếp hạng cộng đồng đọc qua `GET /api/communities/{id}/spotlight?limit=3`. API trả `userId`, tên hiển thị, số bài Fan, số bình luận và điểm cho từng thành viên trong tuần hiện tại (UTC, tính từ thứ Hai); điểm là 10 cho mỗi bài và 2 cho mỗi bình luận. Đây là API đọc dữ liệu hiện có nên không cần migration.

Các hoạt động nghệ sĩ được lưu trong `public.artistevents`. `GET /api/artists/me/events`, `GET /api/artists/{id}/events` và `GET /api/artists/{id}/events/{eventId}` đọc dữ liệu đã nạp từ bảng này; cập nhật `Activities` qua hồ sơ Artist cũng đồng bộ về bảng. Seed dùng ảnh trong `images/event/`. Với PostgreSQL/Neon đã có sẵn, chạy `database/migration-artist-events-community-seed-postgresql.sql` cho thay đổi cộng đồng/sự kiện, `database/migration-kairo-community-post-images-postgresql.sql` để thêm hai bài KAIRO kèm ảnh, và `database/migration-mira-social-links-postgresql.sql` riêng cho các liên kết mạng xã hội MIRA. Database mới dùng schema và seed PostgreSQL như bình thường.

Admin bootstrap mặc định chỉ tự chạy ở Development với PostgreSQL localhost. Với Neon/remote database, bootstrap admin mặc định tắt; muốn bật phải cấu hình `AdminBootstrap__Enabled=true`, email và mật khẩu ít nhất 16 ký tự. Nếu admin đã tồn tại, bootstrap remote không đổi mật khẩu hoặc trạng thái của tài khoản đó. Sau khi tạo admin lần đầu, tắt cờ bootstrap và xóa biến mật khẩu khỏi hosting.

Các API giỏ hàng và đơn hàng yêu cầu tài khoản khách hàng đã đăng nhập. Gửi token nhận được từ `POST /api/auth/login` trong header:

```http
Authorization: Bearer <token>
```

## Bootstrap tài khoản nghệ sĩ KAIRO

Artist bootstrap mặc định tắt và chỉ chạy ở Development khi được bật rõ ràng. Nó tạo hoặc kích hoạt tài khoản artist, liên kết tài khoản đó với hồ sơ KAIRO trong PostgreSQL, và chỉ tạo community KAIRO nếu community chưa tồn tại. Mật khẩu được hash; bootstrap không tạo customer hoặc tự tham gia customer vào community.

Trên database kiểm thử/branch Neon đã chọn, đặt secret từ thư mục dự án:

```powershell
Set-Location .\backend\OwniverseApi
```

Nếu backend cũ đang chạy ở cổng 3000, dừng nó bằng `Ctrl+C` trong terminal đang chạy `dotnet run`; không cần chạy song song hai backend. Sau đó bật bootstrap và khởi động lại:

```powershell
dotnet user-secrets set "ArtistBootstrap:Enabled" "true"
dotnet user-secrets set "ArtistBootstrap:Email" "kairo@owniverse.com"
dotnet user-secrets set "ArtistBootstrap:Password" "<mat-khau-rieng-it-nhat-12-ky-tu>"
dotnet run --launch-profile http
```

Sau khi backend khởi động thành công, đăng nhập ở `login.html` bằng email và mật khẩu vừa cấu hình; tài khoản artist sẽ được chuyển tới Artist Panel. Bootstrap có thể thay `UserId` đang gắn với hồ sơ KAIRO và bật tài khoản cùng email đã cấu hình; không bật trên database production nếu không muốn thay đổi đó. Sau khi xác minh, tắt cờ và khởi động lại:

```powershell
dotnet user-secrets set "ArtistBootstrap:Enabled" "false"
```

Customer vẫn cần tài khoản customer riêng. Đăng ký qua website nếu chưa có, sau đó tham gia community KAIRO từ phía customer. Like/bình luận bài viết của artist và bài đăng artist trong community dùng các API hiện có để tạo thông báo qua PostgreSQL.

## Quản trị sản phẩm và danh mục

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/admin/products` | Danh sách sản phẩm kèm nghệ sĩ, danh mục, biến thể và tổng tồn kho |
| `GET` | `/api/admin/products/{id}` | Chi tiết sản phẩm |
| `POST` | `/api/admin/products` | Tạo sản phẩm và biến thể tồn kho đầu tiên |
| `PUT` | `/api/admin/products/{id}` | Cập nhật các trường sản phẩm được gửi |
| `DELETE` | `/api/admin/products/{id}` | Xóa nếu sản phẩm không nằm trong giỏ/đơn |
| `PUT` | `/api/admin/products/{id}/variants/{variantId}` | Cập nhật SKU/tên/tồn kho biến thể |
| `GET` | `/api/admin/categories` | Danh sách danh mục kèm số sản phẩm |
| `POST` | `/api/admin/categories` | Tạo danh mục `{ "name": "...", "slug": "..." }` |
| `PUT` | `/api/admin/categories/{id}` | Cập nhật tên hoặc slug |
| `DELETE` | `/api/admin/categories/{id}` | Xóa danh mục khi không còn sản phẩm |

Sản phẩm cần tham chiếu nghệ sĩ đã liên kết với tài khoản và một danh mục hợp lệ. Tồn kho được lưu theo biến thể. Danh mục trong schema hiện chỉ có tên, slug và cờ hoạt động; API quản trị chưa hỗ trợ mô tả/trạng thái riêng cho danh mục.

## Sản phẩm công khai

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/products` | Danh sách sản phẩm đang bán |
| `GET` | `/api/products/{id}` | Chi tiết sản phẩm |
| `GET` | `/api/products/catalog/{catalogId}` | Chi tiết sản phẩm theo ID ổn định trong `products.js` |

`GET /api/products` hỗ trợ các query tùy chọn `q`, `artistId`, `categoryId`, `minPrice`, `maxPrice` và `sort` (`price-asc`, `price-desc`, `name-asc`). Ví dụ: `/api/products?q=hoodie&artistId=1&sort=price-asc`.

Thông tin sản phẩm gồm ID, tên, mô tả, `price` (giá đang áp dụng), `originalPrice`, `discountPercent`, nghệ sĩ, danh mục, ảnh, tổng tồn kho và các biến thể (`id`, `sku`, `name`, `stock`). Giá giảm được dùng cho sắp xếp/lọc theo giá, giỏ hàng và tính giá đơn hàng; sản phẩm ẩn không xuất hiện trong API công khai.

## Tin tức

Các endpoint tin tức chỉ đọc từ `public.v_news_published`, vì vậy bài nháp, bài lưu trữ, bài chưa đến ngày xuất bản và bài thuộc danh mục không hoạt động sẽ không được trả về.

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/news?category=<slug>&page=1&pageSize=6` | Danh sách bài đã xuất bản, lọc và phân trang |
| `GET` | `/api/news/{id}` | Chi tiết bài viết; trả `404` nếu không tìm thấy |
| `GET` | `/api/news/{id}/related?limit=3` | Tối đa ba bài liên quan |

Danh sách trả về `{ items, page, pageSize, totalItems, totalPages }`. Mỗi bài gồm `id`, `slug`, `title`, `excerpt`, `thumbnailUrl`, `thumbnailAlt`, `publishedAt`, `categorySlug` và `categoryName`. Chi tiết bổ sung `content`, `coverUrl`, `coverAlt`, `authorName` và `readingMinutes`. Nội dung `content` dùng các khối văn bản phân tách bằng dòng trống; `## Tiêu đề` tạo tiêu đề phụ, còn `![mô tả](URL)` tạo ảnh minh họa.

Seed bốn bài mẫu ở trạng thái `draft`; quản trị viên duyệt ảnh/nội dung và đăng bài qua các API quản trị tin tức ở mục "Các API còn lại" bên dưới (hoặc cập nhật trạng thái cùng `published_at` trong PostgreSQL). API công khai chỉ đọc bài đã xuất bản.

## Giỏ hàng

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/cart` | Xem giỏ hàng của tài khoản hiện tại |
| `POST` | `/api/cart/items` | Thêm sản phẩm vào giỏ |
| `PUT` | `/api/cart/items/{variantId}` | Cập nhật số lượng biến thể |
| `DELETE` | `/api/cart/items/{variantId}` | Xóa một biến thể khỏi giỏ |
| `DELETE` | `/api/cart` | Làm trống giỏ |

Thêm sản phẩm:

```json
{
  "productId": 4,
  "variantId": 4,
  "quantity": 1
}
```

`variantId` có thể bỏ qua nếu sản phẩm chỉ có một biến thể. Cập nhật số lượng nhận `{"quantity": 2}`. Số lượng phải từ 1 đến 99 và không vượt tồn kho. Phản hồi giỏ hàng gồm `items`, `totalQuantity` và `subtotal`; mỗi dòng có thông tin sản phẩm, biến thể, đơn giá, tồn kho và thành tiền.

## Đơn hàng

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/orders` | Tạo đơn từ giỏ hàng hiện tại |
| `GET` | `/api/orders` | Xem các đơn của tài khoản hiện tại |
| `GET` | `/api/orders/{id}` | Xem chi tiết đơn do tài khoản hiện tại sở hữu |

Tạo đơn (đăng nhập customer; `paymentMethod` nhận `cod` hoặc `bank_transfer`):

```json
{
  "receiverName": "Nguyen Van A",
  "receiverPhone": "0901234567",
  "shippingAddress": "12 Nguyen Hue, Quan 1, TP.HCM",
  "note": "Giao giờ hành chính",
  "couponCode": null,
  "paymentMethod": "cod",
  "items": [{ "variantId": 4, "quantity": 1 }]
}
```

Khi GHN được bật, frontend gửi thêm `shipping` (`{ provinceId, wardId, address, couponCode, items }`), `expectedTotal`, `expectedShippingFee` và `checkoutRequestId` (UUID chống tạo đơn trùng); backend đối chiếu các giá trị này với dữ liệu tự tính. Backend kiểm tra người nhận, sản phẩm và tồn kho trong cùng một transaction; giá, giảm giá, phí vận chuyển, tổng tiền và mã đơn do backend xác định. Đơn mới có trạng thái `Pending` (nhãn hiển thị `Chờ xác nhận`), tạo thành công sẽ trừ tồn kho. Đơn không chứa dữ liệu giá do trình duyệt gửi lên. Ngoài tạo/xem đơn, bản cuối có thêm huỷ đơn, theo dõi vận chuyển, lấy hoá đơn PDF và trạng thái/khởi tạo thanh toán — xem mục "Các API còn lại".

## Kiểm thử

Khi backend đang chạy trên database local/kiểm thử dùng riêng, thực thi:

```powershell
powershell -ExecutionPolicy Bypass -File .\backend\test-api.ps1
```

Bài kiểm thử tạo và thay đổi dữ liệu. Mặc định gọi `http://localhost:3000`; có thể đổi bằng biến môi trường `OWNIVERSE_API_BASE`. Không chạy với production database.

## Các API còn lại (bản cuối)

`Program.cs` hiện khai báo hơn 130 endpoint. Các mục trên trình bày chi tiết sản phẩm/giỏ/đơn/tin tức công khai; phần còn lại được gom theo nhóm dưới đây (quyền kiểm tra bằng Bearer token và `CheckRole` ngay trong endpoint; nhóm admin dùng `MapGroup("/api/admin")` nên mọi route admin đều bắt đầu bằng `/api/admin`).

### Xác thực và tài khoản khách hàng

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/auth/register`, `/verify-email`, `/resend-otp`, `/login`, `/forgot-password`, `/reset-password`, `/logout` | Đăng ký (chờ xác thực OTP), xác thực/gửi lại OTP, đăng nhập, quên/đặt lại mật khẩu, đăng xuất |
| `GET` | `/api/auth/me`, `/api/users/me` | Hồ sơ hiện tại (hai route cùng handler) |
| `PUT` | `/api/users/me`, `/api/users/me/password` | Cập nhật hồ sơ, đổi mật khẩu |
| `GET` | `/api/users/me/orders` | Đơn hàng của tôi |
| `GET/POST/PUT/DELETE` | `/api/users/me/addresses`, `/api/users/me/addresses/{id}`; `PATCH .../{id}/default` | Sổ địa chỉ, đặt địa chỉ mặc định |
| `GET/POST/DELETE` | `/api/users/me/wishlist`, `/api/users/me/wishlist/{productId}` | Danh sách yêu thích |
| `GET` | `/api/users/me/following`, `/api/users/me/communities` | Nghệ sĩ đang theo dõi (API follow), cộng đồng đã tham gia |
| `GET/PATCH/POST` | `/api/users/me/notifications`, `.../{notificationId}/read`, `.../read-all`, `.../unread-all` | Thông báo của tài khoản hiện tại |

### Nghệ sĩ, sự kiện và cộng đồng

| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/artists`, `/api/artists/{key}`, `/api/artists/me` | Danh sách/chi tiết nghệ sĩ, hồ sơ của nghệ sĩ đang đăng nhập |
| `PUT` | `/api/artists/me` | Nghệ sĩ tự cập nhật hồ sơ (xem mục Hồ sơ nghệ sĩ ở trên) |
| `POST/DELETE` | `/api/artists/{id:int}/follow` | Theo dõi/bỏ theo dõi nghệ sĩ (customer) |
| `GET` | `/api/artists/me/events`, `/api/artists/{id}/events`, `/api/artists/{id}/events/{eventId}` | Sự kiện của nghệ sĩ |
| `GET/PUT` | `/api/communities`, `/api/communities/{id:int}` | Danh sách/chi tiết cộng đồng; PUT chỉ artist sở hữu cộng đồng hoặc admin |
| `POST/DELETE` | `/api/communities/{id:int}/join`, `/leave` | Tham gia/rời cộng đồng (customer) |
| `GET` | `/api/communities/{id:int}/members`, `/api/communities/{id:int}/spotlight?limit=3` | Thành viên; bảng xếp hạng tuần có bài Fan/bình luận |
| `GET/POST` | `/api/communities/{id:int}/posts` | Bài viết theo `section=Fan\|Artist`; customer đăng Fan, artist sở hữu đăng Artist |
| `GET/PUT/DELETE` | `/api/posts/{postId:int}`; `PUT /api/posts/{postId:int}/status` | Chi tiết, sửa/xoá bài, ẩn/hiện bài |
| `POST` | `/api/posts/{postId:int}/repost`, `/share` | Artist đăng lại bài Fan vào mục Artist; chia sẻ bài viết |
| `POST/DELETE` | `/api/posts/{postId:int}/like` | Thích/bỏ thích |
| `GET/POST` | `/api/posts/{postId:int}/comments` | Bình luận theo bài |
| `PUT/DELETE` | `/api/comments/{commentId:int}` | Sửa/xoá bình luận (chủ bình luận hoặc admin) |
| `POST` | `/api/uploads/images` | Tải ảnh (artist/admin), trả đường dẫn tương đối của API |

### Quản trị (nhóm `/api/admin`, chỉ Admin)

| Nhóm | Endpoint chính |
|---|---|
| Nghệ sĩ/cộng đồng | `GET /artists`, `PUT /artists/{id}`, `PUT /artists/{id}/status`, `PUT /artists/{id}/account`, `PUT /artists/{id}/note`, `GET /communities`, `DELETE /posts/{postId}` |
| Đơn hàng/vận chuyển | `GET /orders`, `GET /orders/{id}`, `PUT /orders/{id}/status`, `POST /orders/{id}/shipment` (tạo vận đơn GHN khi bật tính năng) |
| Khuyến mãi | `GET/POST /promotions`, `PUT/DELETE /promotions/{id}` (kèm `q`, `status`) |
| Người dùng | `GET /users` (lọc `role`/`status`/`q`), `GET/PUT /users/{id}`, `POST /users`, `PUT /users/{id}/status`, `PUT /users/{id}/password`, `DELETE /users/{id}` |
| Danh mục/sản phẩm | `GET/POST /categories`, `PUT/DELETE /categories/{id}`; `GET/POST /products`, `GET/PUT/DELETE /products/{id}`, `POST /products/{id}/variants`, `PUT/DELETE /products/{id}/variants/{variantId}` |
| Thống kê | `GET /stats/dashboard`, `/stats/orders`, `/stats/products`, `/stats/categories`, `/stats/artists`, `/stats/users`, `/stats/promotions`, `/stats/news` (đa số nhận `days` ∈ 7/30/90) |
| Tin tức | `GET /api/admin/news/categories`, `GET/POST /api/admin/news`, `GET/PUT/DELETE /api/admin/news/{id}` |

### Mã giảm giá, vận chuyển, thanh toán và hoá đơn

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/coupons/validate` | Kiểm tra mã giảm giá theo giỏ/tổng tiền hiện tại (customer) |
| `GET` | `/api/shipping/config` | Cờ tính năng vận chuyển phía server (`checkoutEnabled`...) |
| `GET` | `/api/shipping/provinces`, `/api/shipping/wards?provinceId=<id>` | Tỉnh/thành, phường/xã theo GHN |
| `POST` | `/api/shipping/quote` | Báo giá ship + tổng tiền (nhận `ShippingQuoteRequest`) |
| `POST` | `/api/orders/{id:int}/cancel` | Khách huỷ đơn, kèm lý do tuỳ chọn |
| `GET` | `/api/orders/{id:int}/tracking` | Hành trình đơn/vận đơn của khách sở hữu |
| `GET` | `/api/orders/{id:int}/invoice` | Hoá đơn PDF (QuestPDF) của đơn sở hữu |
| `GET` | `/api/orders/{id:int}/payment` | Thanh toán mới nhất của đơn |
| `POST` | `/api/orders/{id:int}/payments` | Tạo payment attempt SePay (mã `SEVQR...`, thời hạn) cho đơn `bank_transfer` |
| `GET` | `/api/orders/{id:int}/payment-status` | Trạng thái thanh toán để frontend polling |
| `POST` | `/api/webhooks/sepay` | SePay Bank Webhook (HMAC-SHA256) — đánh dấu `Paid` khi khớp mã/số tiền |
| `POST` | `/api/payments/sepay/ipn` | IPN dự phòng của cổng SePay |
| `POST` | `/api/webhooks/ghn` | Webhook GHN cập nhật trạng thái vận đơn/hành trình |
| `POST` | `/api/contact` | Gửi yêu cầu hỗ trợ (chống gửi trùng bằng khóa idempotency phía frontend) |

### Hỗ trợ khách hàng

`POST /api/contact` lưu yêu cầu vào `public.support_requests` và hàng đợi gửi mail `public.support_mail` (cần chạy `database/migration-support.sql`); backend gửi thư xác nhận bằng Gmail khi cấu hình đầy đủ. Đây là hỗ trợ một chiều qua biểu mẫu liên hệ, không phải hệ thống ticket hai chiều.

## Giới hạn hiện tại

- Tài khoản artist KAIRO chỉ được tạo/kích hoạt khi bật `ArtistBootstrap` bằng User Secrets như hướng dẫn trên. Tài khoản admin demo chỉ tự bootstrap với database localhost ở Development. `TestDataBootstrap` không tự chạy; không mặc định giả định customer demo có sẵn. Tồn kho seed ban đầu có thể bằng 0 và cần được cập nhật trước khi đặt hàng.
- **Phí vận chuyển:** đã tích hợp GHN (tỉnh/phường, báo giá, vận đơn, tracking, webhook) nhưng mặc định tắt trong `appsettings.json` (`Ghn:EnableCheckout`/`EnableShipmentCreation`/`EnableWebhook` đều `false`). Khi GHN tắt, checkout dùng cách tính phía server không qua GHN và frontend ẩn các trường địa chỉ GHN; khi bật, đơn bắt buộc có `shipping` + `expectedTotal` + `expectedShippingFee` + `checkoutRequestId`.
- **Thanh toán:** đã có COD và chuyển khoản SePay (tạo mã, QR VietinBank phía frontend, webhook tự đánh dấu Paid, polling 3 giây); đơn Pending quá hạn được `PendingOrderAutoCancelService` tự huỷ/hoàn tồn sau `AutoCancelPendingHours` (mặc định 24 giờ, mỗi phút quét một lần). Đây vẫn là thanh toán mô phỏng theo cấu hình triển khai, không phải luồng thu tiền thật để vận hành thương mại.
- Bài viết tin tức mẫu seed ở trạng thái `draft`; API công khai chỉ trả bài đã xuất bản đủ điều kiện qua view `v_news_published`.
- Chưa có API đánh giá sản phẩm (bảng `productreviews` đã có trong schema nhưng frontend dùng đánh giá mẫu + `localStorage`), chưa có API lịch mở bán/pre-order, chưa có vai trò Staff/Collaborator và chưa có API doanh thu/tồn kho dành riêng cho Artist Panel theo phạm vi được gán (F27–F29 trong `REQUIREMENTS.md`).
- Ảnh upload nằm trong `wwwroot/uploads` trên backend, không nằm trong Neon; cần persistent disk/object storage nếu muốn giữ ảnh sau restart/deploy trên Render.
