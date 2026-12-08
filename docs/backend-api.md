# Backend API: quản trị danh mục, sản phẩm, giỏ hàng và đơn hàng

Backend dùng ASP.NET Minimal API, Dapper và Npgsql; PostgreSQL là nguồn dữ liệu chuẩn. Khởi chạy API từ thư mục dự án:

```powershell
Set-Location .\backend\OwniverseApi
dotnet run
```

Với launch profile hiện tại, API chạy tại `http://localhost:5055`; môi trường triển khai có thể chỉ định cổng bằng biến `PORT`. Trước tiên tạo database `Owniverse`, sau đó kết nối `psql` tới database đó và chạy `database/create-database-postgresql.sql` (tạo bảng) cùng `database/seed-data-postgresql.sql` (dữ liệu mẫu). Script schema chỉ dùng cho database mới; không chạy trên database đã có schema hoặc dữ liệu cần giữ. Cấu hình chuỗi kết nối ứng dụng bằng `ConnectionStrings__Owniverse`; không commit thông tin xác thực. Các request ghi qua API được lưu bằng transaction PostgreSQL trước khi trả phản hồi thành công.

Trang admin mặc định dùng API production. Để dùng backend local từ trình duyệt, đặt API base trước khi tải trang:

```js
localStorage.setItem("owniverse_api_base", "http://localhost:5055");
location.reload();
```

Mọi API quản trị yêu cầu token admin trong header `Authorization: Bearer <token>`.

Các API giỏ hàng và đơn hàng yêu cầu tài khoản khách hàng đã đăng nhập. Gửi token nhận được từ `POST /api/auth/login` trong header:

```http
Authorization: Bearer <token>
```

## Tài khoản demo nghệ sĩ

Để đăng nhập KAIRO trong bản demo, đặt mật khẩu cục bộ bằng User Secrets từ thư mục `backend/OwniverseApi` rồi khởi động backend ở môi trường Development:

```powershell
dotnet user-secrets set "ArtistBootstrap:Password" "<mat-khau-demo-tu-chon>"
```

Backend chỉ mở tài khoản seed `kairo@owniverse.vn` khi có cấu hình này; mật khẩu được lưu dưới dạng hash. Không commit mật khẩu. Sau đó có thể đăng nhập tại `artist-login.html`.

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

`GET /api/products` hỗ trợ các query tùy chọn `q`, `artistId`, `categoryId`, `minPrice`, `maxPrice` và `sort` (`price-asc`, `price-desc`, `name-asc`). Ví dụ: `/api/products?q=hoodie&artistId=1&sort=price-asc`.

Thông tin sản phẩm gồm ID, tên, mô tả, giá VND, nghệ sĩ, danh mục, ảnh, tổng tồn kho và các biến thể (`id`, `sku`, `name`, `stock`). Sản phẩm ẩn không xuất hiện trong API công khai.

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

Tạo đơn:

```json
{
  "receiverName": "Nguyen Van A",
  "receiverPhone": "0901234567",
  "shippingAddress": "12 Nguyen Hue, Quan 1, TP.HCM",
  "note": "Giao giờ hành chính"
}
```

Backend kiểm tra người nhận, sản phẩm và tồn kho trong cùng một thao tác; giá, tổng tiền và mã đơn do backend xác định. Đơn mới có trạng thái `Pending` (nhãn hiển thị `Chờ xác nhận`), tạo thành công sẽ trừ tồn kho và làm trống giỏ. Đơn không chứa dữ liệu giá do trình duyệt gửi lên.

## Kiểm thử

Khi backend đang chạy trên database local/kiểm thử dùng riêng, thực thi:

```powershell
powershell -ExecutionPolicy Bypass -File .\backend\test-api.ps1
```

Bài kiểm thử tạo và thay đổi dữ liệu. Mặc định gọi `http://localhost:5055`; có thể đổi bằng biến môi trường `OWNIVERSE_API_BASE`. Không chạy với production database.

## Giới hạn hiện tại

Ở môi trường Development, API tự tạo các tài khoản demo thiếu trong database; mật khẩu được hash. KAIRO chỉ được mở khóa khi đã đặt `ArtistBootstrap:Password` bằng User Secrets như phần tài khoản demo nghệ sĩ. Có thể đăng nhập bằng `admin@owniverse.com` / `admin123` hoặc `customer@owniverse.com` / `Customer123`. Tồn kho seed ban đầu là 0 và cần được cập nhật trước khi đặt hàng. Phí vận chuyển hiện bằng 0 và API chưa thực hiện thanh toán trực tuyến.
