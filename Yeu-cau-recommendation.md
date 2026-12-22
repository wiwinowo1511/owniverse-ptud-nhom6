# YÊU CẦU & THIẾT KẾ TÍNH NĂNG: GỢI Ý SẢN PHẨM / NGHỆ SĨ, SẢN PHẨM ĐÃ XEM, THEO DÕI NGHỆ SĨ

## 1. Mục tiêu
Trên Owniverse, gợi ý nội dung phù hợp với từng người dùng ở nhiều trang, dựa trên hành vi của họ:
- "Sản phẩm đã xem gần đây" (lưu trong `localStorage`)
- Gợi ý **sản phẩm** theo gu (nghệ sĩ đang theo dõi, sản phẩm đã mua / đã xem, sản phẩm đang xem)
- Gợi ý **nghệ sĩ để theo dõi** từ chính các sản phẩm người dùng đã mua / đã xem / đang xem / trong giỏ
- Nút "Theo dõi nghệ sĩ" trên trang chi tiết nghệ sĩ, liên kết với chức năng tham gia cộng đồng

**Nguyên tắc giao diện:** mỗi khối gợi ý dùng đúng khung (container, gutter), tiêu đề, thẻ sản phẩm/nghệ sĩ, lưới và breakpoint **có sẵn của từng trang**, không tạo khung riêng. Chỉ thẻ nghệ sĩ gợi ý dùng chung một file CSS (`css/common/artist-suggest.css`, sao từ thiết kế thẻ trong `home.css`); lưới chứa thẻ do từng trang tự định nghĩa.

## 2. Kiến trúc

| Lớp | File | Vai trò |
|-----|------|---------|
| Lõi gợi ý | `js/common/recommendations.js` | Chỉ tính toán (không vẽ giao diện): thu thập tín hiệu, chấm điểm sản phẩm và nghệ sĩ, trả về kèm lý do |
| Gắn vào trang | `js/pages/reco-mount.js` | Mỗi trang một hàm vẽ riêng, sinh HTML đúng kiểu thẻ của trang đó; chọn vị trí bằng thuộc tính `data-reco` |
| Lịch sử xem | `js/pages/recently-viewed.js` | `add`, `get`, `clear`, `render` trên `localStorage` |
| Thẻ nghệ sĩ + follow | `js/pages/suggested-artists.js` | Vẽ thẻ nghệ sĩ gợi ý (kèm lý do), xử lý nút Theo dõi / Đã theo dõi |
| CSS thẻ nghệ sĩ | `css/common/artist-suggest.css` | Thẻ `.suggested-artist-*` dùng chung, không khai báo lưới/khung |

Thứ tự nạp script (cần nạp sau `products.js`, `auth.js`): `recently-viewed.js` → `recommendations.js` → `suggested-artists.js` → `reco-mount.js`.

### 2.1 Tín hiệu người dùng
| Tín hiệu | Nguồn |
|----------|-------|
| Nghệ sĩ đang theo dõi | `GET /api/users/me/following` (chỉ tài khoản `customer`) + `GET /api/artists` để đổi id sang tên |
| Sản phẩm đã mua | `GET /api/orders` (bỏ đơn đã hủy), khớp `productName` với `PRODUCTS`; nhớ 10 phút trong `sessionStorage` (`owniverse_reco_purchased`) |
| Sản phẩm trong giỏ | `getCart()` |
| Sản phẩm đã xem | `localStorage` (`owniverse_recently_viewed`) |
| Ngữ cảnh trang | Sản phẩm đang xem (chi tiết sản phẩm), sản phẩm vừa đặt (xác nhận đơn hàng), sản phẩm đắt nhất trong giỏ (giỏ hàng) |

### 2.2 Chấm điểm gợi ý sản phẩm
Điểm cộng, lấy lý do của mục điểm cao nhất làm nhãn hiển thị trên thẻ:

| Điều kiện | Điểm | Nhãn lý do (ví dụ) |
|-----------|------|--------------------|
| Cùng nghệ sĩ với sản phẩm đang xem | 7 | "Cùng nghệ sĩ Kairo" |
| Nghệ sĩ đang theo dõi | 6 | "Vì bạn theo dõi Kairo" |
| Nghệ sĩ đã từng mua | 5 | "Bạn đã mua của Rhea" |
| Nghệ sĩ đã xem (tối đa 4, xem càng gần đây càng nặng) | 1–4 | "Hợp gu Mira của bạn" |
| Cùng loại với sản phẩm đang xem | 3 | "Cùng loại · Áo thun" |
| Loại sản phẩm hay xem (tối đa 2) | 1–2 | "Bạn hay xem Album" |
| Đang giảm giá | 1 | "Đang giảm 10%" |
| Giỏ hàng: đủ để đạt freeship / gần đủ | 8 / 1 | "Thêm món này là freeship" |

Loại khỏi kết quả: sản phẩm trong giỏ, sản phẩm đang xem, (tùy trang) sản phẩm đã xem hoặc đã đặt. Giới hạn số sản phẩm mỗi nghệ sĩ (mặc định 3) và xen kẽ nghệ sĩ để danh sách không bị một người chiếm hết.

### 2.3 Gợi ý nghệ sĩ để theo dõi
- Gom điểm theo nghệ sĩ của từng sản phẩm tín hiệu:

| Nguồn tín hiệu | Điểm | Lý do hiển thị |
|----------------|------|----------------|
| Sản phẩm vừa đặt (trang xác nhận) | 12 | "Bạn vừa đặt “…”" |
| Sản phẩm đã mua | 10 | "Bạn đã mua “…”" |
| Sản phẩm đang xem (trang chi tiết) | 8 | "Bạn đang xem “…”" |
| Sản phẩm trong giỏ | 6 | "“…” đang trong giỏ hàng" |
| Sản phẩm đã xem (6 mục gần nhất) | 3 | "Bạn vừa xem “…”" |

- Cộng thêm `1.5 × số thẻ thể loại trùng` với thể loại ưa thích (từ nghệ sĩ đang theo dõi và nghệ sĩ có tín hiệu ≥ 6). Genre được tách theo dấu `/` (vd. `Pop / R&B / Dance-pop` → `pop`, `r&b`, `dance-pop`).
- Nghệ sĩ không có tín hiệu sản phẩm: lý do "Cùng thể loại với {tên}" hoặc "Nghệ sĩ nổi bật trên Owniverse".
- Loại nghệ sĩ đã theo dõi, nghệ sĩ không ở trạng thái `active` và nghệ sĩ bị loại trừ theo trang (`excludeIds`). Ẩn cả mục với tài khoản `artist` / `admin` (backend trả 403 khi follow).
- Nút follow: `POST /api/artists/{id}/follow` hoặc `DELETE`; khách chưa đăng nhập bấm sẽ được chuyển đến trang đăng nhập.

## 3. Vị trí hiển thị và bố cục theo trang

| Trang | Khối gợi ý (`data-reco`) | Khung / lưới / thẻ dùng lại của trang | Số lượng |
|-------|--------------------------|---------------------------------------|----------|
| `index.html` | **Dành riêng cho bạn** (`home-for-you`) | `.index-section` + `.home-section-heading` + `.home-featured-grid` (3 cột, 2 cột ≤ 767px), thẻ `.product-card` như "Sản phẩm nổi bật" | 6 |
| | **Sản phẩm đã xem gần đây** | `.home-recently-viewed-grid`, thẻ `.recently-viewed__card` | ≤ 8 |
| | **Gợi ý nghệ sĩ cho bạn** (`#suggested-artist-grid`) | `.home-suggested-artist-grid` (4 cột, 2 cột ≤ 1024px, 1 cột ≤ 600px) | 4 |
| `products.html` | **Có thể bạn sẽ thích** (`list-products`) | Trong `.products-content`, sau phân trang; `.products-grid` + thẻ `.product-card` | 4 |
| `product-detail.html` | **Có thể bạn cũng thích** (`pd-related`), **Bạn đã xem gần đây** (`pd-viewed`), **Nghệ sĩ bạn có thể thích** (`pd-artists`) | `.section-title` + `.product-detail__related-grid` (4 cột, 2 cột ≤ 900px; lưới nghệ sĩ 1 cột ≤ 480px) | 4 / 4 / 4 |
| `cart.html` | **Thêm một món để được freeship** (`cart`) | Trong `.cart-content` dưới danh sách; dùng dòng `.cart__item`; có bản màu nền galaxy (`galaxy-pages.css`) | 4 |
| `order-confirmation.html` | **Có thể bạn muốn theo dõi** (`order-artists`), **Tiếp tục khám phá** (`order-products`) | Khung `.ow-confirm-card` trong `.ow-checkout-container` (lưới 3 / 4 cột, 2 cột ≤ 950px) | 3 / 4 |
| `artist-detail.html` | **Nghệ sĩ bạn có thể thích** (`ad-artists`) | `.artist-detail-section.container` + `.artist-detail-section-header`; lưới 4 cột, 2 cột ≤ 992px, 1 cột ≤ 600px | 4 |
| `artist.html` | **Nghệ sĩ bạn có thể thích** (`list-artists`) | Lưới 4 cột, 2 cột ≤ 900px, 1 cột ≤ 600px (cùng breakpoint với `artist.css`) | 4 |

Trang giỏ hàng dùng mốc miễn phí vận chuyển của chính `cart-page.js` (`window.OwniverseFreeShippingThreshold`); khối gợi ý tự cập nhật khi giỏ thay đổi (sự kiện `cart:change`), và nút "Thêm vào giỏ" phát sự kiện `reco:cart-added` để `cart-page.js` vẽ lại danh sách.

## 4. Chức năng chi tiết

### 4.1 Sản phẩm đã xem gần đây
- **Nguồn dữ liệu:** `localStorage` (key: `owniverse_recently_viewed`), không cần backend. Chỉ lưu `{id, viewedAt}`; khi hiển thị tra lại `PRODUCTS` nên giá / ảnh / khuyến mãi luôn mới nhất, id không còn trong danh mục sẽ bị bỏ qua.
- **Ghi nhận:** khi mở `product-detail.html`, `OwniverseRecentlyViewed.add(product)` ghi sản phẩm (tối đa 8 mục, dedupe theo id, mới nhất lên đầu).
- **Hiển thị:** trang chủ (lưới thẻ, nút "Xóa lịch sử", thông báo khi rỗng) và trang chi tiết sản phẩm (loại sản phẩm đang xem, kèm "5 phút trước", "2 giờ trước"...).

### 4.2 Theo dõi nghệ sĩ trên trang chi tiết nghệ sĩ
- **Vị trí:** `artist-detail.html`, trong `.artist-detail-profile-action`, cạnh nút "THAM GIA CỘNG ĐỒNG".
- **API:** `POST /api/artists/{id}/follow` (bật), `DELETE` (tắt); trạng thái ban đầu từ `GET /api/users/me/following`.
- **Vai trò:** chỉ `customer` được follow. Nút bị ẩn với `artist` / `admin` (kiểm tra `user.role` viết thường; CSS `.artist-detail-follow-btn[hidden]` đảm bảo thuộc tính `hidden` có tác dụng).
- **Khách chưa đăng nhập:** vẫn bấm được nút và được chuyển sang trang đăng nhập.
- **UI:** nút chuyển "Theo dõi" ↔ "Đã theo dõi", có toast; khi đã theo dõi, nút cộng đồng đổi nhãn từ "+ THAM GIA CỘNG ĐỒNG" thành "VÀO CỘNG ĐỒNG" (vì theo dõi chính là tham gia cộng đồng).

### 4.3 Liên kết với cộng đồng
- `POST/DELETE /api/artists/{id}/follow` dùng chung dữ liệu thành viên cộng đồng, nên theo dõi nghệ sĩ cũng là tham gia cộng đồng của nghệ sĩ đó và ngược lại.
- Nút "THAM GIA CỘNG ĐỒNG" vẫn điều hướng đến `artist-community.html` qua `artist.communityLink`.

## 5. Các file đã tạo / chỉnh sửa

### File mới (3 file)
| File | Mục đích |
|------|----------|
| `js/common/recommendations.js` | Lõi gợi ý sản phẩm và nghệ sĩ (tín hiệu, chấm điểm, lý do) |
| `js/pages/reco-mount.js` | Vẽ khối gợi ý đúng kiểu thẻ / lưới của từng trang |
| `css/common/artist-suggest.css` | Thẻ nghệ sĩ gợi ý dùng chung |

### File viết lại / chỉnh sửa
| File | Thay đổi |
|------|----------|
| `js/pages/recently-viewed.js` | Lưu `{id, viewedAt}`, tra `PRODUCTS` khi hiển thị, `render` với nút xóa lịch sử |
| `js/pages/suggested-artists.js` | Dùng lõi gợi ý, thẻ có dòng lý do, nút follow; ẩn mục với artist/admin |
| `backend/OwniverseApi/Program.cs` | `GET /api/artists/suggested`: chấm điểm theo thẻ thể loại, hỗ trợ `?like=` và `?limit=` (giao diện hiện không gọi endpoint này) |
| `index.html`, `css/pages/home.css` | Thêm "Dành riêng cho bạn", nối module, thêm dòng lý do trên thẻ; hai mục đã xem / gợi ý nghệ sĩ dùng markup gốc |
| `products.html`, `css/pages/products.css` | Khối "Có thể bạn sẽ thích" trong `.products-content` |
| `product-detail.html`, `js/pages/product-detail.js`, `css/pages/product-detail.css` | Ba khối gợi ý dùng lưới liên quan; ghi lịch sử xem; bỏ nạp trùng `products.js` / `product-detail.js` trong `<head>` |
| `cart.html`, `js/pages/cart-page.js`, `css/pages/cart.css`, `css/pages/galaxy-pages.css` | Khối gợi ý freeship, xuất mốc freeship, lắng nghe `reco:cart-added`, màu nền galaxy |
| `order-confirmation.html`, `js/pages/order-confirmation.js`, `css/pages/checkout.css` | Hai khối gợi ý sau đặt hàng; gọi `afterOrder(order)` khi render đơn |
| `artist-detail.html`, `js/pages/artist-detail.js`, `css/pages/artist-detail.css` | Nút follow, khối "Nghệ sĩ bạn có thể thích", đổi nhãn nút cộng đồng; sửa lỗi hàm `loadArtistProducts` bị lồng sai trong `renderProducts` |
| `artist.html`, `css/pages/artist.css` | Khối "Nghệ sĩ bạn có thể thích" |

## 6. API backend

### `GET /api/artists/suggested` (còn giữ, giao diện không còn dùng)
- **Auth:** tùy chọn (Bearer token để cá nhân hóa).
- **Tham số:** `like={artistId}` (loại nghệ sĩ này và cộng trọng số thể loại của họ), `limit` (1–12, mặc định 6).
- **Logic:** loại nghệ sĩ đã follow, chấm điểm theo số thẻ thể loại trùng với các nghệ sĩ đã follow, đồng điểm xếp theo tên.
- **Trả về:** mảng nghệ sĩ (`id`, `slug`, `name`, `handle`, `genre`, `description`, `cover`, `avatar`, `summary`, `communityLink`, `social`, `promotion`, `status`).

### API được frontend sử dụng (có sẵn)
| Endpoint | Phương thức | Auth | Mô tả |
|----------|-------------|------|-------|
| `/api/artists` | GET | Không | Danh sách nghệ sĩ (nguồn gợi ý nghệ sĩ) |
| `/api/orders` | GET | Customer | Lịch sử đơn hàng (tín hiệu "đã mua") |
| `/api/users/me/following` | GET | Có | ID nghệ sĩ đang theo dõi |
| `/api/artists/{id:int}/follow` | POST | Customer | Theo dõi / tham gia cộng đồng |
| `/api/artists/{id:int}/follow` | DELETE | Customer | Bỏ theo dõi / rời cộng đồng |

## 7. Hạn chế hiện tại
- Lịch sử xem lưu theo trình duyệt, chưa gắn với tài khoản (nhiều tài khoản dùng chung một trình duyệt sẽ thấy chung lịch sử).
- Sản phẩm đã mua được khớp với `PRODUCTS` theo **tên sản phẩm** trong đơn hàng; đổi tên sản phẩm sẽ làm mất tín hiệu này.
- Danh sách "đã mua" được nhớ 10 phút, nên đơn mới đặt có thể chưa phản ánh ngay ở các trang khác.
- Dữ liệu sản phẩm lấy từ `PRODUCTS` tĩnh trong `products.js`.

## 8. Kế hoạch mở rộng sau này
- Đồng bộ lịch sử xem lên backend, hoặc gắn khóa lưu với id người dùng và xóa khi đăng xuất
- Trang "Sản phẩm đã xem" độc lập (`recently-viewed.html`)
- Khớp sản phẩm đã mua theo `productId` thay vì tên
- Hiển thị số lượng follower cho mỗi nghệ sĩ
- Khối "Mua cùng nhau" dựa trên các đơn hàng thực tế (cần API backend)
- Gợi ý ở trang cộng đồng và trang yêu thích

