# Thiết kế giao diện — Owniverse (bản cuối)

Tài liệu này mô tả **giao diện đã triển khai thật** trong mã nguồn: hệ biến CSS dùng chung, header/footer, theme galaxy và cách tổ chức file. Quy chuẩn thiết kế giai đoạn đầu (5 trang, wireframe) nằm ở [`chuan-giao-dien.md`](chuan-giao-dien.md); khi hai tài liệu khác nhau, mã nguồn trong `css/` và `js/` là nguồn đúng.

## 1. Tổ chức file

| Thư mục | Nội dung |
|---|---|
| `css/style.css` | Biến `:root` dùng chung, reset, nút/form cơ bản, trạng thái focus, `prefers-reduced-motion` |
| `css/chuanHeader.css`, `css/chuanFooter.css` | Header/footer dùng chung (markup mẫu ở `chuanHeader.html`/`chuanFooter.html` tại thư mục gốc) |
| `css/pages/<trang>.css` | CSS riêng từng trang, đặt cùng tên với trang HTML (ví dụ `css/pages/checkout.css`) |
| `css/auth/` | CSS trang đăng nhập/đăng ký/quên mật khẩu |
| `css/common/` | `account-menu.css`, `feedback.css` dùng chung cho menu tài khoản và thông báo phản hồi |
| `css/pages/galaxy-theme.css`, `galaxy-pages.css`, `adv-index.css` | Biến thể giao diện không gian/galaxy ở trang chủ và một số trang |
| `js/common/galaxy-background.js`, `constellation`… | Nền canvas sao/chòm sao và hiệu ứng tương tác ở các trang áp dụng theme galaxy |

Mỗi trang HTML liên kết Google Fonts ở `<head>` rồi nạp lần lượt `css/style.css`, CSS header/footer (nếu có) và CSS riêng của trang; script JS được nạp cuối `<body>`.

## 2. Màu sắc và kiểu chữ (theo `css/style.css`)

Biến dùng chung trong `:root`:

| Biến | Giá trị | Vai trò |
|---|---|---|
| `--bg-black` | `#0B0B0F` | Chữ chính, nút chính |
| `--brand-purple` | `#A78BFA` | Màu nhấn thương hiệu, trạng thái hover/focus |
| `--brand-purple-hover` | `#9370F0` | Hover đậm hơn của màu nhấn |
| `--brand-purple-soft` | `#E9DBFF` | Nền phụ, viền khi focus |
| `--border-gray` / `--img-frame` | `#E5E7EB` | Viền card, khung ảnh |
| `--bg-soft` | `#F3F4F6` | Nền phụ |
| `--pure-white` | `#FFFFFF` | Nền trang sáng |
| `--text-muted` / `--text-secondary` | `#626273` / `#4B4B5A` | Chữ phụ |

- Font tiêu đề: **Montserrat** (`--font-heading`); font thân bài: **Inter** (`--font-body`), nạp từ Google Fonts. Riêng `account.html` nạp thêm Be Vietnam Pro.
- Bo góc: `--radius-card: 20px`, `--radius-image: 14px`, `--radius-pill: 9999px` cho nút pill; chuyển động `--transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1)`.
- Focus rõ ràng: `outline` tím `#A78BFA` cho link/nút/input khi `:focus-visible`; có khối `@media (prefers-reduced-motion: reduce)` tắt chuyển động thừa.
- Theme galaxy (một số trang): nền gradient tối `#06051a → #4332ab → #221b62` với sao/canvas trong `galaxy-theme.css` và `galaxy-background.js`; nút nhấn dùng gradient `--ow-grad`. Đây là lớp biến thể trên cùng hệ màu tím thương hiệu, không phải bộ màu thay thế toàn site.

## 3. Header và footer dùng chung

**Header** (`chuanHeader.html` + `chuanHeader.css`): logo Owniverse bên trái; menu giữa gồm Trang chủ, Về chúng tôi, Sản phẩm, Nghệ sĩ, Cộng đồng; bên phải gồm nút tìm kiếm (mở tìm kiếm toàn cục), chuông thông báo (dropdown + link `noti.html`), giỏ hàng và nút tài khoản (menu theo trạng thái đăng nhập/vai trò).

**Footer** (`chuanFooter.html` + `chuanFooter.css`): logo và câu giới thiệu; cột mua sắm (Tất cả sản phẩm, Giỏ hàng, Đơn hàng, Tìm kiếm); cột Khám phá (Giới thiệu, Nghệ sĩ, Cộng đồng, Tin tức); cột Hỗ trợ (Liên hệ hỗ trợ, FAQ); nhóm chính sách (Vận chuyển & đổi trả, Bảo mật, Điều khoản); dòng bản quyền Owniverse.

Trang quản trị có bố cục riêng: `admin.html` với sidebar + biểu đồ (`css/pages/admin.css`, `admin-charts.css`, `admin-onepage.css`; logic `js/pages/admin.js`/`admin-onepage.js`/`admin-charts.js`). Artist Panel dùng `artist-panel-shell.js` để dựng khung chung cho các trang trong `artist-panel/`.

## 4. Thành phần và tương tác nổi bật

- **Card sản phẩm:** ảnh → tên → nghệ sĩ/danh mục → giá (đã gồm khuyến mãi nếu có) → nút xem chi tiết/thêm vào giỏ; trang danh sách có bộ lọc nghệ sĩ/danh mục/khoảng giá thu gọn thành nút mở/đóng ở màn hình hẹp (≤ 991px).
- **Card nghệ sĩ & sự kiện:** ảnh nghệ sĩ/sự kiện, tên, mô tả ngắn, nút sang trang chi tiết; trang chi tiết nghệ sĩ hiển thị sự kiện từ `artistevents`.
- **Tìm kiếm:** `js/common/global-search.js` + `search-engine.js` hỗ trợ tìm không dấu trên toàn site; trang sản phẩm có tìm/lọc/sắp xếp riêng bằng `normalizeText` trong `products.js`.
- **Thông báo/phản hồi:** dropdown thông báo trên header (`js/common/notifications.js`) và thông báo phản hồi thao tác (`js/common/feedback.js`), tránh dùng `alert` mặc định.
- **Trang chủ:** carousel banner (`index-carousel.js`/`adv-index.js`), khối sản phẩm bán chạy và nền galaxy canvas.
- **Phạm vi responsive:** mỗi trang tự định nghĩa media query trong CSS riêng; không có một breakpoint dùng chung duy nhất ngoài các mốc thường gặp ở từng file (ví dụ bộ lọc sản phẩm ≤ 991px). Kiểm thử cuối cùng quan sát trên desktop/tablet/mobile qua DevTools như ghi ở `AI_USAGE_LOG.md`.

## 5. Lưu ý khi sửa giao diện

- Sửa màu/font dùng chung tại `:root` trong `css/style.css`, sửa header/footer tại `css/chuanHeader.css`/`chuanFooter.css` để đồng bộ mọi trang.
- Không ghi đè biến thể galaxy khi chỉ sửa trang thường — kiểm tra trang đích có nạp `galaxy-theme.css`/`galaxy-pages.css` hay không.
- Quy ước đặt tên class/kebab-case và cấu trúc thư mục CSS/JS xem [`../STANDARDIZATION.md`](../STANDARDIZATION.md).
