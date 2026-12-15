# Vai trò người dùng — Owniverse (bản cuối)

Tài liệu này mô tả các vai trò **đang tồn tại trong mã nguồn bản cuối**, đối chiếu với `Roles` trong `backend/OwniverseApi/Model.cs`, cơ chế `CheckRole` trong `Program.cs` và guard phía frontend `requireRole(role, loginPage)` trong `js/common/role-guard.js` (cùng `js/common/auth-guard.js`).

## 1. Các vai trò trong hệ thống

| Vai trò | Giá trị trong DB/API | Đăng ký/được cấp bởi | Trang chính được truy cập |
|---|---|---|---|
| Guest | — (chưa đăng nhập) | — | Trang chủ, giới thiệu, sản phẩm/chi tiết, nghệ sĩ/chi tiết, tin tức, cộng đồng (xem), FAQ/chính sách, liên hệ; thêm sản phẩm vào giỏ phía trình duyệt |
| Customer | `customer` | Tự đăng ký qua `register.html` (+ xác thực OTP) | Như Guest, cộng thêm: tài khoản/sổ địa chỉ/đơn của mình, checkout, yêu thích, tham gia cộng đồng, thông báo |
| Artist | `artist` | Admin tạo tài khoản và gắn với hồ sơ nghệ sĩ (xem mục 3) | Artist Panel (`artist-panel/*`), hồ sơ nghệ sĩ của mình, cộng đồng của mình |
| Admin | `admin` | Bootstrap ở Development/localhost, hoặc cấu hình `AdminBootstrap` trên hosting; sau đó Admin tạo thêm | `admin.html` và toàn bộ API quản trị `/api/admin/*` |

Chỉ có đúng ba giá trị vai trò trong code: `customer`, `artist`, `admin`. **Không có** vai trò `staff` (nhân viên xử lý đơn) hay `collaborator` (đối tác nghệ sĩ được gán phạm vi) riêng trong bản cuối — hai vai trò này mới ở mức yêu cầu dự kiến trong `REQUIREMENTS.md` (F21, F27–F29) và chưa được triển khai thành tài khoản riêng.

## 2. Quyền theo vai trò

### Guest (khách chưa đăng nhập)

- Xem trang chủ, giới thiệu, danh sách/chi tiết sản phẩm và nghệ sĩ, tin tức đã xuất bản, cộng đồng công khai, các trang chính sách/FAQ.
- Tìm kiếm (kể cả không dấu), lọc và sắp xếp sản phẩm trên trình duyệt.
- Thêm sản phẩm vào giỏ lưu bằng `localStorage` (chưa cần tài khoản).
- Giới hạn: checkout yêu cầu đăng nhập customer; không đăng bài cộng đồng, không xem thông báo/đơn hàng.

### Customer (`customer`)

- Quản lý hồ sơ, đổi mật khẩu, sổ địa chỉ (thêm/sửa/xoá/đặt mặc định), danh sách yêu thích.
- Đặt hàng: checkout COD hoặc chuyển khoản SePay, áp dụng mã giảm giá, xem phí vận chuyển GHN khi được bật; theo dõi đơn, huỷ đơn, xem/tải hoá đơn PDF, tra cứu hành trình.
- Chỉ xem/sửa đơn, địa chỉ, wishlist, thông báo của **chính mình** (endpoint `/api/users/me/*`, `/api/orders/{id}` đều kiểm tra chủ sở hữu).
- Cộng đồng: tham gia cộng đồng của nghệ sĩ, đăng bài mục **Fan**, thích/bình luận/chia sẻ bài.
- Theo dõi nghệ sĩ qua API (`POST /api/artists/{id}/follow`) — backend đã có, giao diện chưa có nút bấm ở bản cuối.

### Artist (`artist`)

- Đăng nhập vào **Artist Panel** (`artist-panel/dashboard.html`, `community.html`, `notifications.html`, `profile.html`, `settings.html`); bị `requireRole('artist')` chặn nếu dùng tài khoản customer/admin.
- Xem/cập nhật hồ sơ của chính mình: `GET/PUT /api/artists/me`, sự kiện `GET /api/artists/me/events`.
- Cộng đồng: quản lý cộng đồng **mà mình sở hữu** (backend kiểm tra `GetMemberArtistOwnerAsync`), đăng bài mục **Artist** và đăng lại (repost) bài Fan vào cộng đồng của mình; xem thành viên cộng đồng của mình.
- Nhận thông báo qua `/api/users/me/notifications` (tương tác bài viết/cộng đồng).
- Giới hạn: không xem dashboard doanh thu theo phạm vi, không cập nhật tồn kho bán hàng, không gửi đề xuất lịch mở bán để Admin duyệt — các chức năng F27–F29 trong `REQUIREMENTS.md` chưa được triển khai; không truy cập được trang quản trị Admin.

### Admin (`admin`)

- Toàn bộ API nhóm `/api/admin/*`: người dùng, nghệ sĩ (gồm gắn tài khoản artist, khoá/mở hồ sơ, ghi chú nội bộ), danh mục, sản phẩm/biến thể, đơn hàng/vận chuyển, khuyến mãi, tin tức (CRUD), thống kê dashboard.
- Không xoá/khoá admin cuối cùng đang hoạt động (backend từ chối hạ quyền/khoá/xoá admin active duy nhất).
- Admin bootstrap chỉ tự chạy ở Development với PostgreSQL localhost, hoặc khi cấu hình rõ `AdminBootstrap:Enabled` trên hosting; bootstrap trên remote không đổi mật khẩu/trạng thái của admin đã tồn tại.

## 3. Cách tài khoản artist được gắn với hồ sơ nghệ sĩ

Schema yêu cầu `artists.userid` bắt buộc (mỗi hồ sơ nghệ sĩ gắn đúng một tài khoản `artist`). Luồng chuẩn:

1. Admin tạo tài khoản có vai trò `artist` trong trang quản trị người dùng.
2. Admin tạo hồ sơ nghệ sĩ mới kèm `userId` của tài khoản đó, hoặc gắn hồ sơ có sẵn bằng `PUT /api/admin/artists/{id}/account` với body `{"userId": <id>}`.
3. Artist đăng nhập lại để nhận hồ sơ qua `GET /api/artists/me`; nếu trả 404 "chưa liên kết hồ sơ" thì kiểm tra lại các bước trên.
4. Riêng tài khoản KAIRO dùng để demo có thể được tạo/kích hoạt bằng `ArtistBootstrap` (User Secrets, chỉ Development) — xem [`backend-api.md`](backend-api.md) mục "Bootstrap tài khoản nghệ sĩ KAIRO".

## 4. Phân quyền được kiểm tra ở đâu

| Tầng | Cơ chế |
|---|---|
| Backend | `CheckRole(ctx, Roles...)` trong từng endpoint; API cần đăng nhập mà thiếu/sai token trả 401, đúng token sai vai trò trả 403 |
| Chủ sở hữu dữ liệu | Đơn hàng, địa chỉ, wishlist, thông báo, hoá đơn chỉ cho chủ sở hữu; cộng đồng kiểm tra quyền sở hữu nghệ sĩ (artist owner) |
| Frontend | `requireRole` chuyển sang trang đăng nhập khi chưa đăng nhập và chặn hiển thị khi sai vai trò — đây chỉ là lớp UX, không thay thế kiểm tra phía server |

## 5. Những gì chưa có trong bản cuối

- Vai trò Staff xử lý đơn hàng (mới có dự kiến trong `REQUIREMENTS.md`).
- Vai trò Collaborator/đối tác nghệ sĩ: gán phạm vi theo nghệ sĩ/bộ sưu tập, dashboard doanh thu F27, cập nhật tồn kho có lịch sử F28, đề xuất thay đổi lịch mở bán được Admin duyệt F29.
- Phân quyền chi tiết theo từng nghệ sĩ cho Admin ngoài phạm vi toàn hệ thống (Admin hiện xem toàn bộ dữ liệu).
