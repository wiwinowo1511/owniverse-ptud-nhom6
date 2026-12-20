# YÊU CẦU & THIẾT KẾ TÍNH NĂNG: GỢI Ý NGHỆ SĨ, SẢN PHẨM ĐÃ XEM, THEO DÕI NGHỆ SĨ

## 1. Mục tiêu
Thêm vào trang chủ Owniverse:
- Mục "Sản phẩm đã xem gần đây" (lưu trong localStorage)
- Mục "Gợi ý nghệ sĩ cho bạn" (dựa trên nghệ sĩ đã follow / thể loại ưa thích)
- Nút "Theo dõi nghệ sĩ" trên trang chi tiết nghệ sĩ, liên kết với chức năng tham gia cộng đồng

## 2. Các tính năng chi tiết

### 2.1 Sản phẩm đã xem gần đây (Recently Viewed Products)
- **Vị trí:** Trang chủ (`index.html`), section sau "Sản phẩm nổi bật"
- **Nguồn dữ liệu:** `localStorage` (key: `owniverse_recently_viewed`), không cần backend. Chỉ lưu `{id, viewedAt}`; khi hiển thị tra lại `PRODUCTS` nên giá/ảnh/khuyến mãi luôn mới nhất
- **Hành vi:** Khi user xem trang chi tiết sản phẩm (`product-detail.html`), sản phẩm được ghi vào lịch sử xem (tối đa 8 mục, dedupe theo id, sản phẩm mới nhất lên đầu)
- **Hiển thị:** Lưới thẻ sản phẩm (ảnh, tên, giá, nghệ sĩ), nút "Xóa lịch sử"
- **Trạng thái rỗng:** Hiển thị thông báo khi chưa có sản phẩm nào được xem

### 2.2 Gợi ý nghệ sĩ để theo dõi (Suggested Artists to Follow)
- **Vị trí:** Trang chủ (`index.html`), section sau "Sản phẩm đã xem gần đây"
- **API backend:** `GET /api/artists/suggested` (công khai; nếu gửi kèm Bearer token thì được cá nhân hóa, khách chưa đăng nhập nhận danh sách chung)
- **Logic gợi ý:**
  - Lấy danh sách nghệ sĩ đã follow từ `GET /api/users/me/following`
  - Loại trừ các nghệ sĩ đang follow
  - Tách genre thành các thẻ theo dấu `/` (vd. `Pop / R&B / Dance-pop`), đếm tần suất thẻ trong danh sách đã follow
  - Chấm điểm mỗi nghệ sĩ theo tổng tần suất các thẻ trùng, ưu tiên điểm cao, đồng điểm xếp theo tên
  - Tài khoản `artist`/`admin` không hiển thị mục này
  - Giới hạn 6 nghệ sĩ
- **Hiển thị:** Lưới thẻ nghệ sĩ (avatar, tên, handle, thể loại, nút "Xem hồ sơ", nút "Theo dõi" / "Đã theo dõi")
- **Nút follow:** Gọi `POST /api/artists/{id}/follow` hoặc `DELETE /api/artists/{id}/follow`

### 2.3 Theo dõi nghệ sĩ trên trang chi tiết nghệ sĩ (Follow Artist)
- **Vị trí:** `artist-detail.html`, trong khối `.artist-detail-profile-action` bên cạnh nút "THAM GIA CỘNG ĐỒNG"
- **API:** `POST /api/artists/{id}/follow` (bật), `DELETE /api/artists/{id}/follow` (tắt)
- **Kiểm tra trạng thái:** `GET /api/users/me/following` khi vào trang
- **Giới hạn vai trò:** Chỉ tài khoản `Customer` mới được follow. `Artist` và `Admin` nhận lỗi 403 (nút bị ẩn nếu user là artist)
- **UI:** Nút chuyển đổi giữa "Theo dõi" và "Đã theo dõi", hiển thị toast thông báo

### 2.4 Tích hợp với trang cộng đồng (Artist Community)
- Nút "THAM GIA CỘNG ĐỒNG" hiện có trên `artist-detail.html` (điều hướng đến `artist-community.html` qua `artist.communityLink`)
- Nút follow mới hoàn thiện luồng: user theo dõi nghệ sĩ → có thể nhấn "THAM GIA CỘNG ĐỒNG" để vào cộng đồng chuyên属 của nghệ sĩ đó
- Backend đã có sẵn `POST/DELETE /api/artists/{id}/follow` (tham gia/rời cộng đồng) và `GET /api/users/me/following`

## 3. Các file đã tạo / chỉnh sửa

### File mới (2 file)
| File | Mục đích |
|------|----------|
| `js/pages/recently-viewed.js` | Module localStorage: `add`, `get`, `clear` sản phẩm đã xem |
| `js/pages/suggested-artists.js` | Gọi API gợi ý nghệ sĩ, render thẻ, xử lý sự kiện follow/unfollow |

### File chỉnh sửa (7 file)
| File | Thay đổi |
|------|----------|
| `backend/OwniverseApi/Program.cs` | Thêm endpoint `GET /api/artists/suggested` |
| `js/pages/product-detail.js` | Gọi `OwniverseRecentlyViewed.add(product)` khi load trang chi tiết |
| `product-detail.html` | Thêm script include `products.js`, `recently-viewed.js`, `product-detail.js` |
| `index.html` | Thêm 2 section mới (recently viewed + suggested artists); thêm script include 2 module + inline render |
| `css/pages/home.css` | Thêm CSS cho 2 section mới trên trang chủ (grid, responsive) |
| `artist-detail.html` | Thêm nút `#artist-follow-btn` bên cạnh nút THAM GIA CỘNG ĐỒNG |
| `js/pages/artist-detail.js` | Thêm logic follow: `loadFollowState`, `renderFollowButton`, `toggleFollowArtist`, `initFollowArtist` |
| `css/pages/artist-detail.css` | Thêm style nút follow artista (màu tím khi đã follow) |

## 4. API Backend (mới thêm)

### `GET /api/artists/suggested`
- **Auth:** Tùy chọn (Bearer token để cá nhân hóa)
- **Mô tả:** Trả về danh sách nghệ sĩ gợi ý để theo dõi
- **Logic:** Loại trừ nghệ sĩ đã follow, chấm điểm theo số thẻ thể loại trùng với các nghệ sĩ đã follow
- **Trả về:** Mảng đối tượng nghệ sĩ (`id`, `slug`, `name`, `handle`, `genre`, `description`, `cover`, `avatar`, `summary`, `communityLink`, `social`, `promotion`, `status`)

### API đã có sẵn (không thay đổi)
| Endpoint | Phương thức | Auth | Mô tả |
|----------|-------------|------|-------|
| `/api/artists/{id:int}/follow` | POST | Có | Tham gia cộng đồng / theo dõi nghệ sĩ (chỉ Customer) |
| `/api/artists/{id:int}/follow` | DELETE | Có | Rời khỏi / bỏ theo dõi nghệ sĩ (chỉ Customer) |
| `/api/users/me/following` | GET | Có | Lấy danh sách ID nghệ sĩ đang theo dõi |

## 5. Kế hoạch mở rộng sau này
- Đồng bộ lịch sử xem lên backend (thay vì chỉ localStorage)
- Gợi ý nghệ sĩ dựa trên sản phẩm đã xem (không chỉ dựa trên follow)
- Trang "Sản phẩm đã xem" độc lập (`recently-viewed.html`)
- Hiển thị số lượng follower cho mỗi nghệ sĩ

---

## Mở rộng: gợi ý theo hành vi ở nhiều trang

Lõi gợi ý dùng chung: `js/common/recommendations.js` (chỉ tính toán). Mỗi trang tự hiển thị bằng khung, tiêu đề, thẻ, lưới và breakpoint riêng của trang đó (`js/pages/reco-mount.js` chỉ sinh HTML đúng kiểu thẻ của từng trang).

- **Tín hiệu:** nghệ sĩ đang theo dõi, sản phẩm đã mua (`GET /api/orders`, bỏ đơn đã hủy, nhớ 10 phút trong `sessionStorage`), sản phẩm trong giỏ, sản phẩm đã xem, sản phẩm đang xem / vừa đặt.
- **Gợi ý sản phẩm:** chấm điểm theo nghệ sĩ theo dõi, nghệ sĩ đã mua/đã xem, cùng nghệ sĩ/loại với sản phẩm đang xem, đang giảm giá; xen kẽ nghệ sĩ; mỗi thẻ có lý do ngắn.
- **Gợi ý nghệ sĩ để theo dõi:** từ nghệ sĩ của sản phẩm vừa đặt > đã mua > đang xem > trong giỏ > đã xem; sau đó bổ sung nghệ sĩ cùng thể loại. Loại nghệ sĩ đã theo dõi; ẩn với tài khoản `artist`/`admin`.
- **Vị trí:** Trang chủ (Dành riêng cho bạn, Đã xem gần đây, Gợi ý nghệ sĩ), Danh sách sản phẩm, Chi tiết sản phẩm (cùng nghệ sĩ/loại, đã xem, nghệ sĩ), Giỏ hàng (mua thêm để freeship), Xác nhận đơn hàng (nghệ sĩ nên theo dõi + sản phẩm tiếp theo), Chi tiết nghệ sĩ và Danh sách nghệ sĩ (nghệ sĩ bạn có thể thích).
- **Endpoint** `GET /api/artists/suggested` (có `?like=` và `?limit=`) vẫn còn ở backend nhưng giao diện hiện tính gợi ý nghệ sĩ ở frontend từ `GET /api/artists`.
