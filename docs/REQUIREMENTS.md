# Requirements

Dự án:  Owniverse - Website TMĐT bán merchandise chính hãng của người nổi tiếng Việt Nam 
Mô hình: Một cửa hàng do đơn vị vận hành quản lý tập trung, có cổng cộng tác viên nghệ sĩ được phân quyền; không phải sàn nhiều người bán.  
*(Tài liệu này là đặc tả yêu cầu giai đoạn đầu. Đối chiếu mức độ đã triển khai trong bản cuối cùng xem mục 7 ở cuối file.)*

## 1. Mục tiêu dự án

### 1.1. Mục tiêu kinh doanh

- Xây dựng website tập trung giới thiệu và bán merchandise như áo thun, hoodie, mũ, túi tote, photobook và các sản phẩm sưu tầm gắn với nghệ sĩ, KOL, streamer, nhà sáng tạo nội dung tại Việt Nam.
- Hỗ trợ người hâm mộ tìm kiếm theo nghệ sĩ, bộ sưu tập và sản phẩm thay vì phải tìm thông tin qua nhiều kênh rời rạc.
- Minh bạch thông tin đơn vị phát hành, nguồn cung, hồ sơ đối chiếu và trạng thái xác thực, không gắn nhãn chính hãng nếu chưa có căn cứ phù hợp.
- Vận hành được luồng mua hàng cho sản phẩm đang mở bán/có sẵn, từ tìm kiếm đến thanh toán thử nghiệm, giao hàng và theo dõi đơn.
- Cung cấp lịch/đợt mở bán ở mức cơ bản (sắp mở, đang mở, kết thúc), đồng thời quản lý tình trạng hàng giới hạn dựa trên dữ liệu và tồn kho thực tế trong hệ thống.
- Hỗ trợ quản lý nghệ sĩ, danh mục, sản phẩm/biến thể, tồn kho, giao dịch, voucher, đơn hàng và chỉ số bán hàng.
- Triển khai cổng Đối tác nghệ sĩ trong MVP để đối tác được Admin cấp quyền theo nghệ sĩ/bộ sưu tập xem số liệu bán hàng, cập nhật tồn kho được giao và đề xuất thay đổi thông tin mở bán; Admin giữ quyền duyệt và công bố cuối cùng.
- Xây dựng cấu trúc có thể mở rộng sau này cho pre-order đầy đủ và các hoạt động dành cho người hâm mộ.

### 1.2. Giá trị mang lại

| Đối tượng | Giá trị kỳ vọng |
|---|---|
| Người hâm mộ / khách hàng | Xem thông tin nghệ sĩ và merchandise tại một nơi; dễ tìm sản phẩm, đối chiếu thông tin phát hành, giá, tình trạng bán, phí giao và theo dõi đơn của mình. |
| Người mua sản phẩm giới hạn | Biết thời điểm mở bán, tình trạng còn/hết hàng và số lượng khả dụng; tránh hiểu nhầm sản phẩm chưa mở bán là đang nhận đơn. |
| Đơn vị vận hành | Quản lý tập trung dữ liệu sản phẩm, thông tin xác minh nguồn gốc, tồn kho, đơn hàng và thống kê theo quy trình nhất quán. |
| Đơn vị đại diện nghệ sĩ / Đối tác nghệ sĩ | Đăng nhập cổng đối tác; theo dõi số đơn, số lượng bán và doanh thu thử nghiệm theo phạm vi được gán; điều chỉnh tồn kho có lưu vết; gửi đề xuất thay đổi thông tin đợt mở bán để Admin xét duyệt. |

Bài toán trọng tâm của MVP: Tập trung kênh bán merchandise theo nghệ sĩ, làm rõ thông tin/căn cứ nguồn gốc, cung cấp quy trình mua hàng có thể kiểm thử và cộng tác quản lý sản phẩm qua đối tác nghệ sĩ theo phân quyền. Pre-order có đặt cọc, trả phần còn lại và cập nhật tiến độ sản xuất là hướng mở rộng ưu tiên nhưng chưa phải cam kết MVP.

## 2. Phạm vi

### 2.1. Trong phạm vi phiên bản đầu (MVP - 8 tuần)

A. Chức năng thương mại điện tử theo yêu cầu học phần

- Cửa hàng: Trang chủ, danh sách và hồ sơ nghệ sĩ, bộ sưu tập, danh mục, trang chi tiết sản phẩm, biến thể, sản phẩm liên quan, review/rating; tìm kiếm, sắp xếp và ít nhất 05 thuộc tính lọc có ý nghĩa (F01-F04, F12).
- Khách hàng: Đăng ký/đăng nhập, quản lý thông tin, giỏ hàng, checkout, lịch sử và trạng thái đơn của chính mình (F05-F07, F11).
- Giao dịch: Tích hợp ít nhất 01 cổng/phương thức thanh toán hợp lệ ở môi trường sandbox, có kiểm tra phản hồi giao dịch, trạng thái thành công/thất bại/hủy; tính phí giao hàng, thông tin giao hàng và voucher có điều kiện (F08-F10).
- Quản trị: Quản lý nghệ sĩ, bộ sưu tập, danh mục, sản phẩm, biến thể và tồn kho; đơn hàng, khách hàng, chương trình khuyến mãi/voucher; dashboard thống kê cơ bản (F17-F18, F20-F23). Quản lý tài khoản Collaborator và phạm vi nghệ sĩ/bộ sưu tập được cấp (F21).

B. Nghiệp vụ riêng của OWNIVERSE

- Thông tin nguồn gốc: Hiển thị nghệ sĩ, đơn vị phát hành, đối tác/nguồn cung và trạng thái đối chiếu trên trang sản phẩm (F03).
- Thông tin lịch mở bán ở mức cơ bản (F19): Admin nhập thời gian mở bán; website hiển thị "Sắp mở bán / Đang mở bán / Đã kết thúc". Chỉ sản phẩm đang được phép bán và còn khả dụng mới được thêm vào giỏ/đặt hàng.
- Sản phẩm giới hạn ở mức tồn kho: Hiển thị số lượng/trạng thái còn hàng và ngăn bán vượt số lượng khả dụng ở phía server. Hạn mức theo từng tài khoản, chống bot và xử lý flash-sale lưu lượng cao chưa nằm trong MVP mặc định.
- Cổng Đối tác nghệ sĩ (F27-F29): (1) xem dashboard số đơn, số lượng bán, doanh thu thử nghiệm và sản phẩm bán chạy thuộc nghệ sĩ/bộ sưu tập được giao; (2) xem và cập nhật tồn kho theo biến thể, ghi nhận người sửa/thời điểm/số trước-sau/lý do; (3) gửi đề xuất điều chỉnh thông tin hoặc lịch mở bán để Admin duyệt trước khi công bố. Admin gán và thu hồi phạm vi quyền ở F21; quyền được kiểm tra trong backend/API, không chỉ trên giao diện.
- Giới hạn vai trò Collaborator: Không tự đăng bán hoặc xác minh sản phẩm, không tự chỉnh giá/khuyến mãi hoặc duyệt thay đổi lịch mở bán; không truy cập dữ liệu riêng của nghệ sĩ khác hay thông tin cá nhân đầy đủ của khách hàng. Dashboard chưa bao gồm chia hoa hồng hoặc thanh toán/đối soát tiền cho đối tác.

C. Những điều kiện triển khai của MVP

- Mô hình một đơn vị vận hành, Admin có quyền công bố và quản lý sản phẩm; Collaborator có tài khoản/cổng làm việc riêng và quyền giới hạn theo dữ liệu được gán, không tự mở gian hàng hoặc nhận thanh toán riêng.
- Dùng dữ liệu mẫu có quyền sử dụng hoặc dữ liệu tự tạo; sản phẩm/nghệ sĩ minh họa phải có nhãn phù hợp.
- Thanh toán được demo bằng sandbox của phương thức/cổng thanh toán được chọn.
- Phí vận chuyển tính theo quy tắc cấu hình và ghi vào đơn (bản cuối đã tích hợp GHN ở mức code, bật/tắt bằng cấu hình — xem mục 7).

### 2.2. Ngoài phạm vi MVP / cần xác minh trước khi bổ sung

| Nhóm chức năng | Trạng thái dự kiến | Lý do / điều kiện để xem xét triển khai |
|---|---|---|
| Pre-order đầy đủ (F13, F15) | Cần xác minh - không cam kết MVP | Phải thống nhất thời điểm nhận đơn, số lượng được nhận, ngày giao dự kiến, chậm/hủy đơn và phương án hoàn tiền. |
| Đặt cọc và thanh toán phần còn lại (F14) | Giai đoạn sau | Phụ thuộc pre-order và thêm nghiệp vụ nhiều lần thanh toán, đối soát/hoàn tiền. |
| Email thông báo mở bán (F16) | Giai đoạn sau | Cần dịch vụ gửi email, quyền nhận tin và xử lý gửi thất bại; MVP vẫn hiển thị lịch mở bán ngay trên website. |
| Livestream/campaign (F24) | Giai đoạn sau | Không tích hợp phát video hoặc hệ thống chiến dịch riêng; có thể dùng liên kết ngoài như nội dung tĩnh. |
| Tích điểm, hạng thành viên (F25) | Giai đoạn sau | Cần cơ chế tính, đổi và đối soát điểm. |
| Bốc thăm quà có chữ ký (F26) | Giai đoạn sau | Cần thể lệ, xác minh quà tặng và quy tắc công bằng. |
| Marketplace đa nhà bán; chia hoa hồng tự động | Ngoài phạm vi | Trái với lựa chọn một đơn vị quản lý tập trung của MVP. |
| Ứng dụng di động riêng, đấu giá, mua bán lại, cộng đồng fan, AI cá nhân hóa, chống bot nâng cao | Giai đoạn sau / ngoài phạm vi | Vượt mục tiêu quy trình TMĐT khả thi trong 8 tuần. |
| Tích hợp COD, hãng vận chuyển, hoàn tiền tự động ở môi trường thật | Đã tích hợp ở mức demo/code trong bản cuối; vận hành thật cần xác minh | Bản cuối có COD, SePay VietQR và GHN (tắt mặc định bằng cấu hình); hoàn tiền tự động/thật chưa triển khai. Demo không thu tiền thật qua cổng. |

## 3. Người dùng

| Vai trò | Nhiệm vụ chính | Quyền hạn dự kiến | Trạng thái trong MVP |
|---|---|---|---|
| Khách chưa đăng nhập (Guest) | Xem nghệ sĩ, bộ sưu tập, sản phẩm, nguồn gốc, giá, tồn kho và lịch mở bán. | Truy cập thông tin công khai; tìm kiếm, lọc, sắp xếp; xem nội dung sản phẩm và trang nghệ sĩ; đăng ký/đăng nhập. | Bắt buộc |
| Khách hàng (Customer) | Chọn merchandise, quản lý giỏ, đặt hàng, thanh toán và theo dõi đơn. | Chỉ quản lý tài khoản, giỏ, lịch sử và đơn của mình; xem thông tin thanh toán/giao hàng; đánh giá sản phẩm đã mua khi đủ điều kiện. | Bắt buộc |
| Quản trị viên (Admin) | Quản lý danh mục, nghệ sĩ, sản phẩm, hồ sơ nguồn gốc, tồn kho, đơn hàng và kinh doanh. | Thêm/sửa/ẩn nội dung; đối chiếu và xét duyệt hồ sơ nguồn gốc; quản lý đơn, người dùng, voucher và dashboard; cập nhật lịch mở bán. | Bắt buộc |
| Đối tác nghệ sĩ (Đối tác nghệ sĩ) | Theo dõi hiệu quả bán merchandise, kiểm tra và cập nhật tồn kho, phối hợp chuẩn bị đợt mở bán cho nghệ sĩ/bộ sưu tập được gán. | Đăng nhập cổng đối tác; xem dashboard giới hạn theo quyền; cập nhật tồn kho biến thể được giao có lịch sử; gửi đề xuất sửa thông tin/lịch mở bán và xem kết quả Admin duyệt. Không xem dữ liệu nghệ sĩ khác, dữ liệu khách hàng riêng tư, không duyệt nguồn gốc hoặc thanh toán. | Bắt buộc (MVP) |
| Nhân viên xử lý đơn hàng (Staff) | Xác nhận, đóng gói và cập nhật đơn được giao. | Nếu phát triển sau: chỉ đọc/cập nhật đơn được phân công, không quản trị toàn hệ thống. | Giai đoạn sau |

## 4. Yêu cầu chức năng

Quy ước mức độ ưu tiên

- Bắt buộc (Học phần/MVP): Nghiệp vụ nền tảng hoặc mục có yêu cầu bắt buộc trong quy định đồ án; nhóm phải thực hiện/kiểm thử.
- Bắt buộc (MVP): Chức năng riêng mà nhóm đã quyết định phải triển khai và kiểm thử trong bản đầu.
- Cần xác minh (ngoài cam kết MVP): Chưa chốt điều kiện nghiệp vụ, dữ liệu, thời gian hoặc nguồn lực; chỉ đưa vào MVP sau khi nhóm phê duyệt thay đổi phạm vi.
- Giai đoạn sau: Chưa lập trình và không dùng làm tiêu chí nghiệm thu phiên bản đầu.

### 4.1. Chức năng cửa hàng và khách hàng

| Mã | Tên chức năng | Mô tả | Người sử dụng | Mức độ ưu tiên | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|
| F01 | Xem trang chủ | Hiển thị nghệ sĩ, bộ sưu tập, sản phẩm nổi bật, khuyến mãi và thông tin mở bán từ dữ liệu đã công bố. | Guest, Customer | Bắt buộc | Trang hiển thị đúng dữ liệu công khai; banner/sản phẩm dẫn đến trang liên quan; sản phẩm ẩn không xuất hiện. |
| F02 | Xem danh sách sản phẩm và nghệ sĩ | Duyệt theo nghệ sĩ, danh mục, bộ sưu tập; xem hồ sơ nghệ sĩ và sản phẩm liên quan. | Guest, Customer | Bắt buộc | Truy cập được trang danh sách/nghệ sĩ; chọn bộ lọc nhóm cho kết quả đúng; xử lý danh sách rỗng. |
| F03 | Xem chi tiết sản phẩm và thông tin phát hành | Xem ảnh, mô tả, giá, biến thể, số lượng, sản phẩm liên quan, đánh giá, đơn vị phát hành và trạng thái hồ sơ xác minh. | Guest, Customer | Bắt buộc | Chọn biến thể hiện đúng giá/tồn; sản phẩm không mở bán không thể thêm vào giỏ. |
| F04 | Tìm kiếm, lọc và sắp xếp | Tìm theo từ khóa, nghệ sĩ; lọc theo nghệ sĩ, bộ sưu tập, loại sản phẩm, khoảng giá và trạng thái mở bán/còn hàng (05 thuộc tính); thêm màu/size khi phù hợp. | Guest, Customer | Bắt buộc | Có ít nhất 05 thuộc tính lọc thực sự hoạt động; kết hợp được nhiều bộ lọc, sắp xếp và xử lý kết quả rỗng. |
| F05 | Đăng ký, đăng nhập và hồ sơ | Đăng ký tài khoản, đăng nhập/đăng xuất và cập nhật thông tin cá nhân cơ bản. | Guest, Customer | Bắt buộc | Không đăng ký email trùng; đăng nhập đúng/sai được xử lý; Customer chỉ chỉnh sửa hồ sơ của mình; mật khẩu lưu dạng băm. |
| F06 | Quản lý giỏ hàng | Thêm biến thể còn khả dụng, chỉnh số lượng, xóa sản phẩm; hiển thị tiền hàng tạm tính. | Customer | Bắt buộc | Tổng tiền tính đúng; không thêm hàng chưa mở bán/hết hàng; tồn kho và giá được kiểm tra lại trước đặt đơn. |
| F07 | Checkout và tạo đơn | Nhập thông tin người nhận, chọn cách giao và thanh toán; xác nhận tổng đơn; lưu ảnh chụp giá tại thời điểm đặt. | Customer | Bắt buộc | Đơn có mã duy nhất và chi tiết đúng; từ chối dữ liệu sai/vượt tồn; hiển thị phí giao và giảm giá trước xác nhận; không thay giá đơn cũ khi giá sản phẩm đổi. |
| F08 | Tích hợp thanh toán sandbox | Tạo giao dịch qua ít nhất 01 phương thức/cổng phù hợp yêu cầu thầy; tiếp nhận, xác minh kết quả và cập nhật trạng thái. | Customer, Admin (theo dõi) | Bắt buộc | Trình diễn luồng thành công, thất bại/hủy; server xác thực phản hồi/callback; không đánh dấu thành công chỉ từ thao tác client; không thu tiền thật. |
| F09 | Tính phí vận chuyển và theo dõi giao hàng | Thu địa chỉ, tính/lưu phí giao theo quy tắc; Admin cập nhật trạng thái giao, Customer theo dõi. | Customer, Admin | Bắt buộc | Phí giao được cộng vào tổng và lưu theo đơn; địa chỉ hợp lệ; Customer thấy trạng thái giao; không phải tích hợp API vận chuyển nếu quy tắc phí đã đầy đủ. |
| F10 | Áp dụng voucher | Nhập mã giảm giá hợp lệ tại checkout để tính lại tổng thanh toán. | Customer | Bắt buộc | Kiểm tra mã, thời hạn, điều kiện đơn, mức giảm và giới hạn lượt; mã sai/hết hạn không được áp dụng; số tiền giảm không vượt giới hạn. |
| F11 | Theo dõi đơn hàng | Xem lịch sử, chi tiết, tiền hàng, phí vận chuyển, thanh toán và tiến độ giao hàng. | Customer | Bắt buộc | Customer chỉ xem được đơn của chính mình; trạng thái và số tiền khớp với backend; có thông báo khi chưa có đơn. |
| F12 | Đánh giá / xếp hạng sản phẩm | Cho phép khách đã mua và nhận hàng đánh giá sản phẩm; hiển thị điểm và nhận xét ở trang chi tiết. | Customer, Guest (xem) | Bắt buộc | Chỉ đơn hợp lệ đã hoàn tất mới được đánh giá; điểm/nội dung được kiểm tra; dữ liệu hiển thị đúng sản phẩm, không bị chèn mã độc. |

### 4.2. Lịch mở bán và nghiệp vụ đặt trước

| Mã | Tên chức năng | Mô tả | Người sử dụng | Mức độ ưu tiên | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|
| F13 | Đặt hàng trước (pre-order) | Cho phép gửi đơn mua sản phẩm trước khi có hàng trong khoảng thời gian nhận đặt trước; theo dõi hạn mức riêng. | Customer | Cần xác minh (ngoài cam kết MVP) | Nếu triển khai: chỉ nhận trong khoảng thời gian đã công bố; lưu đợt pre-order, giá, thời gian giao dự kiến; có xử lý hết quota và hủy. Không nhầm với F19 chỉ hiển thị lịch mở bán. |
| F14 | Đặt cọc và thanh toán phần còn lại | Cho phép đặt cọc pre-order và trả phần còn lại qua giao dịch riêng. | Customer, Admin | Giai đoạn sau | Nếu triển khai: lưu mỗi lần thanh toán; số còn lại = tổng hợp lệ trừ khoản đã xác nhận; xử lý thất bại, hủy và hoàn tiền theo quy tắc đã duyệt. |
| F15 | Theo dõi tiến độ pre-order | Cập nhật và hiển thị trạng thái xử lý trước khi giao (nhận đơn, sản xuất, chuẩn bị giao...). | Customer, Admin (cập nhật) | Cần xác minh (ngoài cam kết MVP) | Nếu triển khai: khách chỉ xem đơn của mình; thay đổi do người có quyền; lưu thời điểm cập nhật và ngày giao dự kiến khi thay đổi. |
| F16 | Đăng ký email thông báo mở bán | Đăng ký/hủy nhận tin về bộ sưu tập, lịch mở bán và tiến độ quan trọng. | Customer, Admin | Giai đoạn sau | Nếu triển khai: quản lý đồng ý nhận tin; gửi đúng người đăng ký; ghi nhận trạng thái lỗi/thành công; không hứa gửi email khi chưa tích hợp dịch vụ. |

### 4.3. Chức năng quản trị

| Mã | Tên chức năng | Mô tả | Người sử dụng | Mức độ ưu tiên | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|
| F17 | Quản lý nghệ sĩ, bộ sưu tập, danh mục và sản phẩm | Thêm, sửa, ẩn sản phẩm; gắn nghệ sĩ/bộ sưu tập; quản lý hình ảnh, mô tả, giá, biến thể và trạng thái hiển thị; xét duyệt đề xuất thay đổi thuộc F29. | Admin | Bắt buộc | CRUD/ẩn hoạt động; dữ liệu nghệ sĩ-bộ sưu tập-sản phẩm đúng quan hệ; sản phẩm ẩn không xuất hiện công khai; thay đổi F29 chỉ công bố sau khi Admin duyệt. |
| F18 | Quản lý tồn kho toàn cục theo biến thể | Admin theo dõi số lượng của từng màu/size hoặc phiên bản; cập nhật khi có đơn hợp lệ/hủy. Collaborator chỉnh tồn trong phạm vi được gán thông qua F28. | Admin | Bắt buộc | Tồn kho không âm; ngăn bán vượt khả dụng ở server khi có đặt đồng thời; thống nhất dữ liệu tồn kho giữa Admin và F28; có lịch sử điều chỉnh. |
| F19 | Quản lý lịch mở bán cơ bản | Admin thiết lập ngày/giờ và trạng thái sắp mở/đang mở/đã kết thúc; Collaborator có thể đề xuất thay đổi qua F29, không tự công bố. | Admin; Guest, Customer (xem) | Bắt buộc - MVP đặc thù OWNIVERSE | Trạng thái đúng mốc thời gian; khách xem được lịch; đề xuất từ F29 chỉ cập nhật lịch công khai sau khi Admin duyệt; không checkout sản phẩm chưa mở bán/đã đóng hoặc hết tồn. Chưa bao gồm đặt cọc, bán trước ngày mở, hạn mức theo tài khoản/chống bot. |
| F20 | Quản lý đơn hàng và thanh toán | Admin tra cứu đơn, kiểm tra trạng thái thanh toán và cập nhật các bước xử lý/giao hàng. | Admin | Bắt buộc | Xem/lọc đơn được; chuyển trạng thái theo quy tắc; không tự đổi giao dịch thất bại thành đã thanh toán; lịch sử trạng thái được ghi nhận ở mức cơ bản. |
| F21 | Quản lý tài khoản và phân quyền | Quản lý Guest/Customer/Admin/Đối tác nghệ sĩ; Admin tạo/kích hoạt/khóa tài khoản đối tác, gán/thu hồi phạm vi theo nghệ sĩ/bộ sưu tập. | Admin | Bắt buộc | Tài khoản Collaborator đăng nhập được đúng cổng; chỉ Admin gán/thu hồi quyền; đổi quyền có hiệu lực ở backend/API; Collaborator không xem/sửa nghệ sĩ khác hoặc truy cập chức năng Admin; Customer không đọc/sửa đơn người khác; chỉ Admin phê duyệt xác minh nguồn gốc. |
| F22 | Quản lý voucher/khuyến mãi | Tạo, sửa, vô hiệu voucher với thời gian, mức giảm, số lượt và điều kiện đơn hàng. | Admin | Bắt buộc | Cấu hình được lưu đúng; mã hết hạn/vượt lượt/không đủ điều kiện bị từ chối tại checkout; tránh áp dụng trùng ngoài chính sách. |
| F23 | Dashboard quản trị cơ bản | Thống kê doanh thu ghi nhận từ các đơn đã được Admin xác nhận (kể cả đơn COD chưa thu tiền), số đơn, sản phẩm bán chạy, đơn chờ giao và lượng khách trên toàn website; có thể đối chiếu theo nghệ sĩ với F27. | Admin | Bắt buộc | Chỉ số đối chiếu được với bộ đơn thử nghiệm; đơn chờ xác nhận và đơn hủy không được tính vào doanh thu; doanh thu được ghi nhận tại thời điểm đơn chuyển sang trạng thái "Đã xác nhận", không chờ trạng thái thanh toán; tiền sandbox được mô tả là dữ liệu demo, không phải doanh thu thật; số liệu F27 chỉ là phần dữ liệu được phân quyền của toàn hệ thống. |

### 4.4. Cổng Đối tác nghệ sĩ

| Mã | Tên chức năng | Mô tả | Người sử dụng | Mức độ ưu tiên | Tiêu chí nghiệm thu |
|---|---|---|---|---|---|
| F27 | Dashboard Đối tác nghệ sĩ theo phân quyền | Đối tác xem số đơn, số lượng bán, doanh thu thử nghiệm và sản phẩm bán chạy theo nghệ sĩ/bộ sưu tập được Admin gán; có lọc khoảng thời gian và so sánh theo ngày/tuần ở mức cơ bản. Dữ liệu tổng hợp theo dòng sản phẩm được gán, không cộng toàn bộ giá trị đơn chứa hàng của nghệ sĩ khác. | Đối tác nghệ sĩ | Bắt buộc - MVP | Đăng nhập tài khoản A chỉ xem số liệu nghệ sĩ A; không xem qua giao diện/API khi đổi ID sang nghệ sĩ B. Có bộ dữ liệu demo gồm đơn mua sản phẩm của hai nghệ sĩ để đối chiếu số liệu; bộ lọc thời gian cho kết quả đúng. Chỉ tính giá trị hàng của các dòng thuộc đơn đã được xác nhận (từ trạng thái "Đã xác nhận" trở đi) và chưa hủy, bất kể phương thức thanh toán (gồm COD); loại các đơn có thanh toán thất bại, hết hạn hoặc đã hoàn tiền; không gộp phí giao, không tự coi là doanh thu thực nhận/hoa hồng, hiển thị cách tính và phân biệt doanh thu ghi nhận (đã xác nhận) với số tiền đã thu thực tế (thanh toán thành công). |
| F28 | Theo dõi, cập nhật tồn kho của Collaborator | Xem và chỉnh số lượng tồn khả dụng theo từng biến thể được giao; hệ thống lưu người sửa, thời điểm, lý do và tồn trước/sau để Admin đối soát. | Đối tác nghệ sĩ; Admin (giám sát) | Bắt buộc - MVP | Đối tác chỉ sửa biến thể thuộc nghệ sĩ/bộ sưu tập đã gán; từ chối số âm, ngoài phạm vi và thay đổi xung đột; Admin xem được nhật ký trước/sau/lý do; tồn kho được cập nhật đồng bộ với F18 và kiểm tra lại khi checkout. |
| F29 | Đề xuất thay đổi thông tin/lịch mở bán | Collaborator gửi đề xuất cập nhật thông tin đợt phát hành, ngày mở/đóng bán hoặc thông báo tiến độ mở bán của nghệ sĩ được gán; Admin duyệt hoặc từ chối trước khi công bố (không bao gồm tiến độ sản xuất pre-order). | Đối tác nghệ sĩ, Admin | Bắt buộc - MVP | Tạo đề xuất cho đúng nghệ sĩ/bộ sưu tập; có trạng thái chờ duyệt/đã duyệt/từ chối, nội dung cũ/mới, người và thời gian xử lý; đề xuất chưa duyệt không làm thay đổi trang công khai; thử truy cập chéo nghệ sĩ bị từ chối. |

### 4.5. Các chức năng phát triển sau

| Mã | Tên chức năng | Mô tả | Người sử dụng | Mức độ ưu tiên | Tiêu chí nghiệm thu khi triển khai |
|---|---|---|---|---|---|
| F24 | Liên kết chiến dịch livestream | Tổ chức trang chiến dịch, gắn nội dung livestream bên ngoài và liên kết mua hàng. | Admin, Guest, Customer | Giai đoạn sau | Trang chiến dịch chuyển đến đúng đợt/sản phẩm; không bắt buộc phát video trực tiếp. |
| F25 | Tích điểm cho người hâm mộ | Tích lũy/đổi điểm theo đơn hợp lệ và quy tắc thành viên. | Customer, Admin | Giai đoạn sau | Không cộng hai lần cho một giao dịch; không đổi vượt số dư hoặc ngoài điều kiện. |
| F26 | Bốc thăm quà có chữ ký | Đăng ký dự thưởng, kiểm tra điều kiện và lưu kết quả theo thể lệ. | Customer, Admin | Giai đoạn sau | Có thể kiểm tra danh sách, điều kiện và kết quả theo quy tắc đã duyệt. |

### 4.6. Quy tắc nghiệp vụ chung và cách kiểm thử trọng tâm

1. Mua hàng: Xem sản phẩm → chọn biến thể → kiểm tra tồn/trạng thái mở bán → giỏ hàng → checkout (voucher + phí giao) → thanh toán sandbox → tạo/cập nhật trạng thái đơn → Admin xử lý → Customer tra cứu.
2. Nguồn gốc: Admin tạo hồ sơ sản phẩm và nguồn phát hành → nhập căn cứ → xét duyệt/từ chối → công bố đúng trạng thái trên website. Hồ sơ dữ liệu mẫu không trở thành bằng chứng cấp quyền thật.
3. Tồn kho: Không bán vượt tồn khả dụng; dữ liệu số lượng do backend kiểm tra/cập nhật nhất quán, không dựa chỉ trên giá trị hiện ở trình duyệt.
4. Đơn hàng: Mỗi đơn có mã duy nhất; lưu đơn giá, số lượng, voucher và phí giao tại thời điểm xác nhận. Giá sản phẩm thay đổi sau đó không sửa đơn đã tạo.
5. Thanh toán: Chỉ ghi nhận thành công khi kết quả hợp lệ được xác thực từ phương thức/cổng thanh toán; kết quả lỗi/hủy không bị tính là đã thu tiền. Giữ tách biệt trạng thái đơn, giao hàng và thanh toán.
6. Mở bán: Mốc thời gian dùng một múi giờ thống nhất; hàng "Sắp mở bán" chỉ được xem, chưa được mua trong MVP; hàng "Đang mở bán" phải còn khả dụng mới checkout được.
7. Quyền truy cập: Guest/Customer/Admin/Đối tác nghệ sĩ dùng quyền đúng phạm vi; mọi truy cập API không hợp lệ bị từ chối, kể cả khi người dùng tự sửa URL/ID. Admin gán và thu hồi quyền nghệ sĩ/bộ sưu tập; Collaborator không được vượt phạm vi hoặc đọc thông tin cá nhân người mua.
8. Voucher: Điều kiện sử dụng (thời gian, số lần, giá trị đơn...) được kiểm tra lại khi checkout, không chỉ khi người dùng nhập mã.
9. Cộng tác theo nghệ sĩ: Dashboard Collaborator tổng hợp theo các dòng sản phẩm thuộc phạm vi được gán, không cộng cả đơn có sản phẩm của nghệ sĩ khác. Cập nhật tồn kho của đối tác và đơn hàng dùng chung dữ liệu F18; mọi điều chỉnh thủ công có lịch sử.
10. Đề xuất nội dung mở bán: Chỉ Admin mới được duyệt/từ chối đề xuất F29; F19 cập nhật ngày mở bán công khai sau khi đề xuất được duyệt. Không mở rộng F29 thành quản lý sản xuất pre-order khi F13-F15 chưa nằm trong MVP.

## 5. Yêu cầu phi chức năng

Các chỉ tiêu sau là mục tiêu thiết kế/kiểm thử, không phải kết quả mà nhóm đã đo được.

| Mã | Nhóm yêu cầu | Yêu cầu / tiêu chí đánh giá dự kiến |
|---|---|---|
| NFR01 | Dễ sử dụng | Khách mới có thể tìm merchandise và đi hết quy trình mua/đặt hàng thử nghiệm; có thông báo phù hợp khi rỗng, lỗi hoặc không hợp lệ. |
| NFR02 | Responsive | Các màn hình chính (home, danh mục, chi tiết, giỏ, checkout, tài khoản, Admin và cổng Collaborator) được kiểm tra trên ít nhất 02 kích thước desktop và mobile, không che các thao tác chính. |
| NFR03 | Hiệu năng | Mục tiêu phản hồi thông thường dưới 3 giây trong môi trường kiểm thử được mô tả; ghi nhận kết quả đo thay vì tự khẳng định đã đạt. |
| NFR04 | Bảo mật tài khoản | Mật khẩu được băm an toàn; phiên đăng nhập có thời hạn; chức năng Admin/Collaborator phải xác thực và phân quyền tại server. |
| NFR05 | An toàn ứng dụng | Kiểm tra đầu vào và giảm rủi ro XSS, SQL Injection, CSRF, IDOR; không lộ secret/API key; có tình huống kiểm thử từ chối truy cập trái quyền và thử truy cập chéo nghệ sĩ/đối tác. |
| NFR06 | Dữ liệu cá nhân | Chỉ thu thập tên, liên hệ, địa chỉ và thông tin cần cho giao dịch; không dùng dữ liệu thật khi chưa được phép; không đưa dữ liệu khách lên repository công khai. |
| NFR07 | Nhất quán giao dịch | Giá tại lúc đặt, tổng tiền, voucher, phí giao và số lượng tồn nhất quán; kiểm tra lỗi cập nhật đồng thời, gồm cập nhật tồn từ Collaborator (F28), và phản hồi thanh toán trùng. |
| NFR08 | Tính ổn định / kiểm thử | Có test case thành công, thất bại và dữ liệu biên cho product, cart, checkout, payment, shipping, voucher, quyền Admin/Customer/Collaborator, F27-F29 và hồ sơ xác thực. |
| NFR09 | Dễ bảo trì / Git | Frontend, backend, CSDL/API được tổ chức rõ; có quy ước code, hướng dẫn chạy, lịch sử commit và đóng góp của từng thành viên. |
| NFR10 | Sao lưu / phục hồi | Có cách sao lưu bộ dữ liệu thử nghiệm và hướng dẫn khôi phục ở môi trường demo; có seed data/tài khoản thử nghiệm phù hợp. |
| NFR11 | Khả năng mở rộng và truy cập | Có thể thêm nghệ sĩ/bộ sưu tập/sản phẩm không phải thiết kế lại toàn bộ CSDL; biểu mẫu có nhãn, dùng được bằng bàn phím ở mức cơ bản. |
| NFR12 | UX và tương tác | Giao diện thống nhất; triển khai tối thiểu 03 hiệu ứng tương tác có mục đích UX, ví dụ phản hồi thêm giỏ, trạng thái bộ lọc, xác nhận thao tác. |
| NFR13 | Tích hợp bên ngoài | Nêu cổng thanh toán sandbox, request/response/callback và xử lý lỗi; phương pháp tính phí giao được cấu hình và giải thích rõ. |
| NFR14 | Nguồn gốc và quyền sử dụng | Hồ sơ xác minh có trạng thái và người phê duyệt; Collaborator không tự đánh dấu hàng là chính hãng; chỉ dùng tài sản sáng tạo có quyền phù hợp hoặc dữ liệu demo được đánh dấu rõ. |
| NFR15 | Phân quyền và kiểm toán hoạt động đối tác | Cấp quyền theo nghệ sĩ/bộ sưu tập; bảo vệ quyền ở backend/API; thử nghiệm tối thiểu 02 tài khoản đối tác khác phạm vi; lưu lịch sử cập nhật tồn kho và duyệt đề xuất, không lộ dữ liệu cá nhân của khách. |

## 6. Giới hạn và giả định

### 6.1. Giới hạn nguồn lực

- Thời gian: Dự kiến 8 tuần
- Nhân sự: Nhóm dự kiến ban đầu 7 sinh viên; thực tế Minh Nguyệt rời nhóm từ giai đoạn 2 nên nhóm còn 6 thành viên, phần UI/UX được chuyển cho Vy Huỳnh. Lead nhóm là Ánh Hằng ở giai đoạn 1–2 và chuyển cho Vy Huỳnh từ giai đoạn 3. Phân công theo BA/điều phối, UI/UX-Frontend, Backend-Database, QA/tích hợp/triển khai (chi tiết ở `PROJECT_PLAN.md` mục 1–2).
- Công nghệ: Đã chốt stack cho bản cuối — frontend HTML/CSS/JavaScript thuần, backend ASP.NET Core Minimal API (.NET 10) dùng Dapper + Npgsql trên PostgreSQL (Neon khi deploy), frontend deploy Vercel và backend deploy Render bằng Docker. (Mục này cập nhật từ giả định "chưa chốt stack" ở bản đặc tả ban đầu.)
- Nguồn lực dịch vụ: Ưu tiên 01 cổng thanh toán sandbox và bảng phí vận chuyển cấu hình; không tự cam kết tích hợp đầy đủ nhiều cổng, đồng bộ vận chuyển hay dịch vụ email.

### 6.2. Giả định nghiệp vụ đã lựa chọn để thiết kế MVP

- Website do một đơn vị vận hành tập trung; nghệ sĩ/đơn vị đại diện là đối tượng gắn với sản phẩm, không tự mở gian hàng trong MVP.
- Guest, Customer, Admin và Đối tác nghệ sĩ đều là vai trò phải triển khai ngay trong MVP. Admin gán quyền Collaborator theo nghệ sĩ/bộ sưu tập; không tự mở gian hàng, không truy cập danh sách khách hàng đầy đủ, không duyệt hồ sơ xác minh. Khi chưa có đối tác thật, dùng ít nhất hai tài khoản demo thuộc hai nghệ sĩ để kiểm thử phân quyền.
- Sản phẩm có thể chứa nhiều biến thể; biến thể và số lượng khả dụng được lưu tách bạch. "Sắp mở bán" khác "đặt trước"; không có checkout trước giờ mở trong MVP mặc định.
- Trong MVP, sản phẩm được bán theo quy trình có hàng/tồn kho; nếu muốn nhận pre-order thực sự, phải cập nhật trạng thái đơn, chính sách thanh toán, hủy/hoàn và `REQUIREMENTS.md` trước khi lập trình.
- Phí giao theo quy tắc cấu hình phải được hiển thị trước khi khách xác nhận; kết quả thanh toán sandbox là giao dịch thử nghiệm.
- Doanh thu ở dashboard Admin/Collaborator là chỉ số từ giao dịch/đơn hàng mẫu theo quy tắc công bố, không phải doanh thu kinh doanh thật. Với F27, doanh thu sản phẩm thử nghiệm cộng các dòng hàng thuộc nghệ sĩ/bộ sưu tập được gán của đơn đã được xác nhận (ghi nhận ngay khi xác nhận đơn, kể cả đơn COD chưa thu tiền), chưa hủy, không có thanh toán thất bại/hết hạn/hoàn tiền, không cộng phí giao và không dùng để đối soát hoa hồng; trường hợp voucher áp dụng toàn đơn cần được ghi rõ là chưa phân bổ vào số liệu F27 trong MVP.
- Thông tin xác thực phải gắn với hồ sơ và người kiểm tra. Với hồ sơ demo, giao diện phải giải thích đó là quy trình mô phỏng, không khẳng định có giấy phép/thỏa thuận thật.
- Chính sách hoàn tiền/hủy đơn và đổi trả ở môi trường kinh doanh thật chưa được xác định; demo phải ghi rõ quy tắc xử lý các trạng thái lỗi/hủy của thanh toán thử nghiệm và tác động đến đơn/tồn kho.

### 6.3. Kế hoạch 8 tuần tham khảo

| Giai đoạn | Công việc trọng tâm | Kết quả cần đạt |
|---|---|---|
| Tuần 1 | Khảo sát và thống nhất scope, chức năng, đối tượng người dùng | `REQUIREMENTS.md` được rà soát; backlog và GitHub Issues ban đầu. |
| Tuần 2 | Thiết kế giao diện, cấu trúc dữ liệu, luồng nghiệp vụ và kiến trúc | Wireframe, sơ đồ dữ liệu có gán nghệ sĩ/bộ sưu tập-Collaborator, phân quyền/API, nguyên tắc tính doanh thu, phân công module. |
| Tuần 3-4 | Phát triển chức năng công khai, đăng nhập và quản trị nội dung | Danh mục nghệ sĩ/sản phẩm, tìm kiếm/lọc, CRUD và đăng nhập/gán phạm vi quyền Collaborator (F21) chạy được. |
| Tuần 5-6 | Giỏ hàng, đặt hàng, tồn kho, Payment sandbox, Shipping, Voucher, xác minh nguồn gốc và cổng F27-F29 | Demo luồng mua và cập nhật đơn; dashboard theo nghệ sĩ, tồn kho có lịch sử, đề xuất lịch mở bán được Admin duyệt/từ chối. |
| Tuần 7 | Tích hợp, kiểm thử nghiệp vụ/bảo mật, responsive, sửa lỗi | Bộ test case gồm truy cập chéo Collaborator, cập nhật tồn/đặt hàng đồng thời và duyệt F29, nhật ký lỗi và bản tích hợp ổn định. |
| Tuần 8 | Hoàn thiện dữ liệu demo, triển khai, báo cáo và diễn tập bảo vệ | Website truy cập được, hướng dẫn chạy, 02 tài khoản Collaborator demo khác nghệ sĩ, minh chứng phân quyền, Git và tài liệu. |

## 7. Trạng thái triển khai cuối cùng (đối chiếu với mã nguồn)

Mục này ghi nhận mức độ hoàn thành thực tế của bản cuối, đối chiếu với code (backend `Program.cs`, frontend và schema PostgreSQL). Ký hiệu: **Đã có** = chạy được như đặc tả; **Một phần** = có chức năng nhưng lệch phạm vi/kỳ vọng; **Chưa có** = không nằm trong bản cuối.

| Mã | Trạng thái cuối | Ghi chú đối chiếu |
|---|---|---|
| F01 | Đã có | Trang chủ có carousel/banner, khối nghệ sĩ/sản phẩm và liên kết điều hướng; sản phẩm ẩn không lên API công khai |
| F02 | Đã có | `products.html` (27 sản phẩm mẫu), `artist.html`, `artist-detail.html` theo slug/id |
| F03 | Một phần | Chi tiết sản phẩm theo `id` có ảnh, biến thể, giá/tồn kiểm tra từ backend (`/api/products/catalog/{id}`), sản phẩm liên quan; thông tin phát hành hiển thị cơ bản qua nghệ sĩ/danh mục chứ **chưa có hồ sơ xác minh nguồn gốc riêng** để Admin xét duyệt |
| F04 | Một phần | Có tìm kiếm (kể cả không dấu), lọc theo nghệ sĩ + danh mục (kèm danh mục con) + khoảng giá, sắp xếp giá/tên; **chưa đủ 05 nhóm thuộc tính lọc** như đặc tả (màu/size/chất liệu/tình trạng chưa thành bộ lọc riêng ở trang sản phẩm) |
| F05 | Đã có (mở rộng) | Đăng ký bắt buộc xác thực OTP qua email, đăng nhập/đăng xuất, quên/đặt lại mật khẩu, đổi mật khẩu, cập nhật hồ sơ; mật khẩu băm bằng `PasswordHasher`, phiên hết hạn 90 phút |
| F06 | Một phần | Giỏ hàng trên giao diện dùng `localStorage` (kể cả khách chưa đăng nhập); checkout bắt đầu mới đồng bộ và backend kiểm tra lại giá/tồn. Backend cũng có API giỏ hàng `/api/cart` cho customer nhưng trang giỏ hàng chưa dùng API này làm nguồn chính |
| F07 | Đã có | Checkout có người nhận, địa chỉ (tuỳ chọn tỉnh/phường GHN), ghi chú, mã giảm giá; đơn lưu giá tại thời điểm đặt, chống tạo trùng bằng `checkoutRequestId` khi dùng GHN |
| F08 | Đã có (mô phỏng) | COD và chuyển khoản SePay VietQR: backend tạo mã thanh toán, webhook HMAC xác thực rồi đánh dấu Paid, frontend polling 3 giây; không đánh dấu thành công từ thao tác client. Chưa phải luồng thu tiền thật để vận hành thương mại |
| F09 | Một phần | Đã tích hợp GHN (tỉnh/phường, báo giá, vận đơn, tracking, webhook) nhưng **tắt mặc định** trong `appsettings.json`; bật bằng biến môi trường khi deploy. Hoá đơn PDF và tra cứu hành trình đã có |
| F10 | Đã có | `POST /api/coupons/validate` kiểm tra mã ở server; khuyến mãi theo sản phẩm (`productpromotions`: KAIRO 10%, RHEA 15%, MIRA 20% cho album) do backend áp dụng vào giá |
| F11 | Đã có | Lịch sử/chi tiết đơn ở tài khoản, trạng thái đơn, huỷ đơn, theo dõi vận chuyển |
| F12 | Một phần | Mục đánh giá ở trang chi tiết dùng **dữ liệu mẫu + đánh giá lưu `localStorage`** phía trình duyệt; chưa có API đánh giá và chưa ràng buộc "đã mua/đã giao mới được đánh giá" dù bảng `productreviews` đã có trong schema |
| F13–F15 | Chưa có | Không có pre-order, đặt cọc/thanh toán phần còn lại, theo dõi tiến độ sản xuất — đúng như dự kiến ngoài MVP |
| F16 | Chưa có | Không có đăng ký nhận email mở bán (email hiện dùng cho OTP, khôi phục mật khẩu, mail đơn hàng và xác nhận hỗ trợ) |
| F17 | Đã có | Admin CRUD/ẩn sản phẩm theo trạng thái `active`/`hidden`, biến thể, danh mục, nghệ sĩ, tin tức; sản phẩm ẩn không xuất hiện ở API công khai |
| F18 | Một phần | Tồn kho theo biến thể được backend kiểm tra/chặn bán vượt và trừ khi tạo đơn; **chưa có lịch sử điều chỉnh tồn** (người sửa/thời điểm/trước-sau/lý do) |
| F19 | Chưa có | Sản phẩm chỉ có trạng thái `active`/`hidden`, chưa có mốc sắp mở/đang mở/đã kết thúc và chặn mua theo thời gian mở bán |
| F20 | Đã có | Admin xem/lọc đơn, cập nhật trạng thái theo vòng `Pending → Confirmed → Processing → Shipping → Delivered/Cancelled`, tạo vận đơn khi bật GHN; đơn `Pending` quá hạn tự huỷ/hoàn tồn sau `AutoCancelPendingHours` (mặc định 24h) |
| F21 | Một phần | Có 3 vai trò `customer`/`artist`/`admin` và phân quyền ở server; **chưa có vai trò Staff và Collaborator** được Admin gán phạm vi theo nghệ sĩ/bộ sưu tập |
| F22 | Đã có | Admin quản lý khuyến mãi/mã giảm giá (`/api/admin/promotions`), khách áp dụng tại checkout |
| F23 | Đã có | Dashboard thống kê 7/30/90 ngày: doanh thu tính từ đơn `Confirmed` trở đi (tổng `unitprice × quantity`, không gồm phí ship), Top 5 sản phẩm bán chạy, biểu đồ đơn/danh mục/nghệ sĩ/người dùng/khuyến mãi/tin tức |
| F24–F26 | Chưa có | Không có livestream/chiến dịch, tích điểm, bốc thăm chữ ký — thuộc hướng phát triển sau |
| F27 | Chưa có | Artist Panel có tổng quan hồ sơ/cộng đồng/sự kiện/thông báo nhưng **chưa có dashboard doanh thu/số đơn theo phạm vi được gán** cho đối tác nghệ sĩ |
| F28 | Chưa có | Artist chưa cập nhật được tồn kho bán hàng trong Panel (chỉ Admin sửa tồn ở trang quản trị) |
| F29 | Chưa có | Chưa có luồng đề xuất thay đổi thông tin/lịch mở bán và Admin duyệt đề xuất |

**Chức năng có trong bản cuối nhưng ngoài danh sách F01–F29 ban đầu:** cộng đồng người hâm mộ đầy đủ (đăng bài Fan/Artist, thích, bình luận, chia sẻ/repost, bảng xếp hạng tuần), thông báo hệ thống, tin tức với CRUD cho Admin, danh sách yêu thích, API theo dõi nghệ sĩ (chưa có nút bấm trên giao diện), gửi yêu cầu hỗ trợ qua form liên hệ kèm hàng đợi gửi mail, tải ảnh cộng đồng, hoá đơn PDF, các trang chính sách (FAQ, vận chuyển/đổi trả, bảo mật, điều khoản) và nền tảng triển khai Vercel (frontend) + Render/Docker (backend) + Neon (PostgreSQL).

## 8. Phụ lục yêu cầu chức năng và yêu cầu phi chức năng đầy đủ của website Owniverse

> Đây là danh mục yêu cầu đầy đủ do nhóm xây dựng/tổng hợp, dùng làm phụ lục đối chiếu cho báo cáo. Mức độ đã triển khai trong bản cuối được ghi nhận riêng ở mục 7 ở trên: một số yêu cầu trong phụ lục này chưa được triển khai đầy đủ trong bản cuối (ví dụ FR17–FR24 về đánh giá phía backend, FR102–FR103 về xem yêu cầu hỗ trợ trong trang quản trị), vì vậy không nên hiểu mọi dòng "Must have" dưới đây là đã hoàn thành.

## 1. Yêu cầu chức năng

**Bảng. Yêu cầu chức năng cho website Owniverse**

### Quản lý tài khoản

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR01 | Đăng ký | Cho phép khách tạo tài khoản cá nhân trên hệ thống nếu chưa có tài khoản | Khách chưa có tài khoản | Must have |
| FR02 | Gửi mã OTP đăng ký | Hệ thống tiếp nhận yêu cầu tạo tài khoản và gửi mã OTP về email của khách hàng thông qua Gmail. | Hệ thống, Gmail | Must have |
| FR03 | Xác thực mã OTP | Cho phép khách nhập mã OTP nhận được qua email để xác thực và hoàn tất việc tạo tài khoản. | Khách chưa có tài khoản | Must have |
| FR04 | Đăng nhập tài khoản | Cho phép người dùng đăng nhập vào hệ thống với tài khoản đã phân quyền tương ứng | Khách hàng đã có tài khoản, Quản trị viên, Nghệ sĩ | Must have |
| FR05 | Xem thông tin tài khoản | Cho phép xem thông tin cá nhân của tài khoản. | Khách hàng đã có tài khoản, Quản trị viên, Nghệ sĩ | Must have |
| FR06 | Cập nhật thông tin tài khoản | Cho phép chỉnh sửa thông tin cá nhân. | Khách hàng đã có tài khoản, Quản trị viên, Nghệ sĩ | Must have |
| FR07 | Đăng xuất tài khoản | Cho phép kết thúc phiên làm việc trên hệ thống. | Khách hàng đã có tài khoản, Quản trị viên, Nghệ sĩ | Must have |
| FR08 | Đổi mật khẩu | Cho phép thay đổi mật khẩu tài khoản nhằm đảm bảo an toàn trong quá trình sử dụng website. | Khách hàng đã có tài khoản, Quản trị viên, Nghệ sĩ | Must have |
| FR09 | Xem danh sách cộng đồng đã tham gia | Xem danh sách cộng đồng nghệ sĩ mà mình đã tham gia. | Khách hàng đã có tài khoản | Must have |

### Quản lý sản phẩm

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR10 | Thêm sản phẩm | Cho phép tạo sản phẩm mới kèm biến thể (kích thước, màu sắc), giá và nguồn gốc phát hành. | Quản trị viên | Must have |
| FR11 | Kiểm tra tình trạng sản phẩm | Cho phép khách hàng kiểm tra tình trạng còn hàng hoặc hết hàng của sản phẩm trước khi thực hiện thao tác mua sắm. | Khách hàng chung | Must have |
| FR12 | Xem trang chủ | Hiển thị sản phẩm nổi bật, bộ sưu tập và chương trình khuyến mãi. | Khách hàng chung | Must have |
| FR13 | Xem danh sách sản phẩm | Hiển thị danh sách sản phẩm theo nghệ sĩ, danh mục và bộ sưu tập. | Khách hàng chung; Quản trị viên | Must have |
| FR14 | Xem chi tiết sản phẩm | Hiển thị giá, biến thể, nguồn gốc phát hành và sản phẩm liên quan. | Khách hàng chung | Must have |
| FR15 | Cập nhật thông tin sản phẩm | Cho phép chỉnh sửa thông tin, giá và biến thể sản phẩm. | Quản trị viên | Must have |
| FR16 | Xóa/ẩn sản phẩm | Cho phép xóa hoặc ẩn sản phẩm khỏi hệ thống. | Quản trị viên | Must have |

### Quản lý đánh giá sản phẩm

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR17 | Xem đánh giá sản phẩm | Hiển thị đánh giá và nhận xét của khách hàng trên trang chi tiết sản phẩm. | Khách hàng chung | Must have |
| FR18 | Đánh giá sản phẩm bằng 5 sao | Khách hàng lựa chọn mức đánh giá từ 1 đến 5 sao để thể hiện mức độ hài lòng đối với sản phẩm. | Khách hàng đã có tài khoản | Must have |
| FR19 | Viết nhận xét sản phẩm | Khách hàng nhập nội dung nhận xét về chất lượng, thiết kế và trải nghiệm sử dụng sản phẩm. | Khách hàng đã có tài khoản | Must have |
| FR20 | Đính kèm hình ảnh | Cho phép khách hàng tải hình ảnh thực tế của sản phẩm đã mua lên phần đánh giá. | Khách hàng đã có tài khoản | Must have |
| FR21 | Chỉnh sửa đánh giá | Khách hàng có thể chỉnh sửa số sao, nội dung nhận xét và hình ảnh đã đăng. | Khách hàng đã có tài khoản | Must have |
| FR22 | Xóa đánh giá | Khách hàng có thể xóa đánh giá của chính mình | Khách hàng đã có tài khoản | Must have |
| FR23 | Thống kê điểm đánh giá | Tự động tính điểm trung bình theo thang 5 sao và hiển thị tổng số lượt đánh giá. | Hệ thống | Must have |
| FR24 | Phản hồi đánh giá sản phẩm | Cho phép phản hồi về các đánh giá của khách hàng | Quản trị viên | Must have |

### Chức năng tìm kiếm, lọc và sắp xếp sản phẩm

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR25 | Tìm kiếm sản phẩm | Cho phép tìm kiếm sản phẩm theo từ khóa. | Khách hàng chung | Must have |
| FR26 | Lọc và sắp xếp sản phẩm | Cho phép lọc và sắp xếp danh sách sản phẩm theo các tiêu chí phù hợp. | Khách hàng chung | Must have |
| FR27 | Tìm kiếm theo nghệ sĩ | Cho phép khách hàng tìm kiếm và hiển thị các sản phẩm thuộc nghệ sĩ mà mình yêu thích như Kairo, Mira hoặc Rhea. | Khách hàng chung | Must have |
| FR28 | Kết hợp tìm kiếm và bộ lọc | Cho phép khách hàng sử dụng đồng thời nhiều điều kiện như từ khóa, nghệ sĩ, danh mục và khoảng giá để tìm kiếm sản phẩm chính xác hơn. | Khách hàng chung | Must have |

### Quản lý sản phẩm yêu thích

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR29 | Thêm sản phẩm vào danh sách yêu thích | Cho phép khách hàng đánh dấu những sản phẩm merchandise mà mình quan tâm bằng cách nhấn yêu thích. Nếu chưa đăng nhập, hệ thống yêu cầu đăng nhập trước khi thêm sản phẩm vào danh sách yêu thích | Khách hàng đã có tài khoản | Must have |
| FR30 | Hiển thị danh sách sản phẩm yêu thích | Cho phép khách hàng xem lại toàn bộ những sản phẩm đã đánh dấu yêu thích | Khách hàng đã có tài khoản | Must have |
| FR31 | Xóa sản phẩm khỏi danh sách yêu thích | Cho phép khách hàng bỏ đánh dấu hoặc loại bỏ những sản phẩm không còn quan tâm khỏi danh sách yêu thích. | Khách hàng đã có tài khoản | Must have |
| FR32 | Lưu trữ danh sách yêu thích | Giúp lưu lại danh sách sản phẩm yêu thích để khách hàng có thể truy cập và xem lại trong những lần sử dụng website tiếp theo. | Khách hàng đã có tài khoản | Must have |

### Quản lý giỏ hàng

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR33 | Thêm sản phẩm vào giỏ hàng | Cho phép thêm sản phẩm (theo biến thể) vào giỏ hàng. Nếu chưa đăng nhập, hệ thống yêu cầu đăng nhập trước khi thêm sản phẩm vào giỏ | Khách hàng đã có tài khoản | Must have |
| FR34 | Xem giỏ hàng | Hiển thị các sản phẩm, số lượng và tạm tính trong giỏ hàng. | Khách hàng đã có tài khoản | Must have |
| FR35 | Cập nhật số lượng sản phẩm | Cho phép thay đổi số lượng sản phẩm trong giỏ hàng. | Khách hàng đã có tài khoản | Must have |
| FR36 | Xóa sản phẩm khỏi giỏ hàng | Cho phép xóa sản phẩm khỏi giỏ hàng. | Khách hàng đã có tài khoản | Must have |
| FR37 | Tính tổng tiền giỏ hàng | Tự động tính tổng giá trị các sản phẩm dựa trên giá bán và số lượng đã chọn, giúp khách hàng kiểm tra chi phí trước khi tiến hành thanh toán. | Hệ thống | Must have |
| FR38 | Lưu trữ giỏ hàng | Lưu lại các sản phẩm đã thêm vào giỏ hàng để khách hàng có thể tiếp tục mua sắm khi tải lại hoặc quay lại website. | Hệ thống | Must have |

### Quản lý đặt hàng và thanh toán

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR39 | Nhập thông tin nhận hàng | Cho phép khách hàng nhập thông tin người nhận, số điện thoại và địa chỉ giao hàng để phục vụ quá trình vận chuyển sản phẩm. | Khách hàng đã có tài khoản | Must have |
| FR40 | Áp dụng mã giảm giá | Cho phép nhập voucher và hệ thống cập nhật lại tổng tiền đơn hàng. | Khách hàng đã có tài khoản | Must have |
| FR41 | Xác nhận đơn hàng | Cho phép khách hàng kiểm tra lại danh sách sản phẩm, số lượng, thông tin giao hàng và tổng chi phí trước khi hoàn tất quá trình đặt hàng. | Khách hàng đã có tài khoản | Must have |
| FR42 | Tính phí vận chuyển | Hệ thống tự động tính phí vận chuyển thông qua GHN ngay khi khách hàng nhập địa chỉ giao hàng. | Hệ thống, GHN | Must have |
| FR43 | Lựa chọn phương thức thanh toán | Cho phép khách hàng lựa chọn phương thức thanh toán phù hợp trong các hình thức được Owniverse hỗ trợ. | Khách hàng đã có tài khoản | Must have |
| FR44 | Tạo mã chuyển khoản thanh toán | Hệ thống tạo mã chuyển khoản qua SePay gồm đầy đủ thông tin (số tiền, nội dung chuyển khoản gắn với đơn hàng) để khách hàng chỉ cần thực hiện chuyển khoản. | Hệ thống, SePay | Must have |
| FR45 | Thanh toán trực tuyến | Cho phép khách hàng thanh toán bằng chuyển khoản theo mã do SePay tạo. | Khách hàng đã có tài khoản | Must have |
| FR46 | Xác nhận thanh toán | Hệ thống tiếp nhận thông tin giao dịch từ SePay và xác nhận thanh toán tương ứng với đơn hàng. | Hệ thống, SePay | Must have |
| FR47 | Thông báo kết quả thanh toán | Hiển thị thông báo cho khách hàng về kết quả giao dịch, bao gồm thanh toán thành công hoặc thất bại. | Hệ thống | Must have |
| FR48 | Tạo đơn hàng | Tiếp nhận thông tin từ khách hàng và tạo đơn hàng sau khi khách hàng xác nhận đặt mua sản phẩm. | Hệ thống | Must have |
| FR49 | Xem lịch sử mua hàng | Hiển thị danh sách các đơn hàng đã đặt. | Khách hàng đã có tài khoản | Must have |
| FR50 | Xem chi tiết đơn hàng | Hiển thị chi tiết sản phẩm, thanh toán và trạng thái của từng đơn hàng. | Khách hàng đã có tài khoản | Must have |
| FR51 | Theo dõi trạng thái giao hàng | Cho phép xem thông tin và trạng thái giao hàng của đơn hàng, được cập nhật theo thời gian thực. | Khách hàng đã có tài khoản | Must have |
| FR52 | Hủy đơn hàng | Cho phép khách hàng gửi yêu cầu hủy đơn hàng khi đơn hàng vẫn đáp ứng các điều kiện được phép hủy của website. | Khách hàng đã có tài khoản | Must have |

### Quản lý đơn hàng

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR53 | Xem danh sách đơn hàng | Cho phép quản trị viên xem danh sách các đơn hàng được hệ thống tiếp nhận | Quản trị viên | Must have |
| FR54 | Kiểm tra chi tiết đơn hàng | Cho phép quản trị viên xem chi tiết 1 đơn hàng | Quản trị viên | Must have |
| FR55 | Cập nhật trạng thái xử lý đơn hàng | Cho phép quản trị viên cập nhật trạng thái các đơn hàng | Quản trị viên | Must have |
| FR56 | Tạo mã vận đơn | Hệ thống tạo mã vận đơn trên GHN cho đơn hàng đã được xác nhận xử lý. | Hệ thống, GHN | Must have |
| FR57 | Cập nhật trạng thái giao hàng theo thời gian thực | Hệ thống nhận trạng thái vận chuyển từ GHN và cập nhật ngay vào đơn hàng để khách hàng theo dõi theo thời gian thực. | Hệ thống, GHN | Must have |

### Quản lý cộng đồng

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR58 | Quản lý cộng đồng cá nhân | Cập nhật thông tin giới thiệu, ảnh đại diện và ảnh bìa cộng đồng. | Nghệ sĩ | Must have |
| FR59 | Đăng bài viết | Cho phép nghệ sĩ đăng tải bài viết, hình ảnh hoặc video để chia sẻ thông tin, hoạt động cá nhân và giao lưu với người hâm mộ trong cộng đồng riêng. | Nghệ sĩ, Khách hàng đã có tài khoản | Must have |
| FR60 | Chỉnh sửa bài viết | Cho phép người dùng chỉnh sửa nội dung, hình ảnh hoặc video của những bài viết do mình đăng tải | Nghệ sĩ, Khách hàng đã có tài khoản | Should have |
| FR61 | Xóa bài viết | Cho phép người dùng xóa những bài viết do mình đăng tải khi không còn nhu cầu chia sẻ. | Nghệ sĩ, Khách hàng đã có tài khoản | Should have |
| FR62 | Thích bài viết | Cho phép người dùng thể hiện sự yêu thích đối với bài viết của người hâm mộ thông qua biểu tượng cảm xúc. | Nghệ sĩ, Khách hàng đã có tài khoản | Must have |
| FR63 | Bình luận và phản hồi | Cho phép người dùng bình luận dưới bài viết của người hâm mộ và phản hồi các bình luận để tăng cường tương tác. | Nghệ sĩ, Khách hàng đã có tài khoản | Must have |
| FR64 | Quản lý bình luận | Cho phép người dùng xóa những bình luận không phù hợp xuất hiện dưới các bài viết của mình. | Nghệ sĩ, Khách hàng đã có tài khoản | Must have |
| FR65 | Khám phá cộng đồng | Cho phép xem danh sách các cộng đồng nghệ sĩ hiện có trên Owniverse, bao gồm Kairo, Mira và Rhea. | Khách hàng chung | Must have |
| FR66 | Tham gia cộng đồng | Cho phép người hâm mộ lựa chọn và tham gia cộng đồng của nghệ sĩ mà mình yêu thích để theo dõi nội dung và giao lưu với các thành viên. Nếu chưa đăng nhập, hệ thống yêu cầu đăng nhập trước khi tham gia cộng đồng. | Khách hàng đã có tài khoản | Must have |
| FR67 | Rời khỏi cộng đồng | Cho phép người hâm mộ rời khỏi cộng đồng đã tham gia khi không còn nhu cầu theo dõi hoặc tương tác. | Khách hàng đã có tài khoản | Must have |
| FR68 | Nhận thông báo | Cho phép người hâm mộ nhận thông báo khi có lượt thích, bình luận hoặc phản hồi mới liên quan đến bài viết của mình. | Khách hàng đã có tài khoản, Nghệ sĩ | Should have |
| FR69 | Theo dõi bài viết mới | Cho phép người hâm mộ xem các bài viết mới nhất trong những cộng đồng mà mình đã tham gia. | Khách hàng đã có tài khoản | Must have |

### Quản lý nghệ sĩ

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR70 | Thêm nghệ sĩ | Cho phép tạo mới thông tin nghệ sĩ. | Quản trị viên | Must have |
| FR71 | Xem danh sách nghệ sĩ | Hiển thị danh sách nghệ sĩ và trạng thái hiển thị. | Quản trị viên; Khách hàng chung | Must have |
| FR72 | Theo dõi nghệ sĩ | Cho phép theo dõi nghệ sĩ và nhận thông báo mở bán. | Khách hàng đã có tài khoản | Giai đoạn sau |
| FR73 | Cập nhật thông tin nghệ sĩ | Cho phép chỉnh sửa thông tin nghệ sĩ. | Quản trị viên | Must have |
| FR74 | Xóa/ẩn nghệ sĩ | Cho phép xóa hoặc ẩn nghệ sĩ khỏi hệ thống. | Quản trị viên | Must have |

### Quản lý danh mục

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR75 | Thêm danh mục | Cho phép tạo mới danh mục sản phẩm. | Quản trị viên | Must have |
| FR76 | Xem danh sách danh mục | Hiển thị danh sách danh mục và trạng thái hiển thị. | Quản trị viên | Must have |
| FR77 | Cập nhật danh mục | Cho phép chỉnh sửa thông tin danh mục. | Quản trị viên | Must have |
| FR78 | Xóa/ẩn danh mục | Cho phép xóa hoặc ẩn danh mục khỏi hệ thống. | Quản trị viên | Must have |

### Quản lý bộ sưu tập

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR79 | Thêm bộ sưu tập | Cho phép tạo mới bộ sưu tập gắn với nghệ sĩ. | Quản trị viên | Must have |
| FR80 | Xem danh sách bộ sưu tập | Hiển thị danh sách bộ sưu tập và trạng thái hiển thị. | Quản trị viên; Khách hàng | Must have |
| FR81 | Cập nhật bộ sưu tập | Cho phép chỉnh sửa thông tin bộ sưu tập. | Quản trị viên | Must have |
| FR82 | Xóa/ẩn bộ sưu tập | Cho phép xóa hoặc ẩn bộ sưu tập khỏi hệ thống. | Quản trị viên | Must have |

### Quản lý tồn kho

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR83 | Xem tồn kho theo biến thể | Hiển thị số lượng tồn kho của từng biến thể sản phẩm. | Quản trị viên; Khách hàng | Must have |
| FR84 | Cập nhật tồn kho theo biến thể | Cho phép điều chỉnh số lượng tồn kho của từng biến thể. | Quản trị viên | Must have |

### Quản lý tài khoản và phân quyền

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR85 | Tạo tài khoản người dùng | Cho phép tạo tài khoản và gán vai trò cho người dùng. | Quản trị viên | Must have |
| FR86 | Xem danh sách tài khoản | Hiển thị danh sách tài khoản và vai trò. | Quản trị viên | Must have |
| FR87 | Cập nhật tài khoản và phân quyền | Cho phép chỉnh sửa thông tin và thay đổi quyền của tài khoản. | Quản trị viên | Must have |
| FR88 | Khóa/xóa tài khoản | Cho phép khóa hoặc xóa tài khoản khỏi hệ thống. | Quản trị viên | Must have |
| FR89 | Xem dashboard thống kê | Hiển thị doanh thu, đơn hàng, sản phẩm bán chạy và khách hàng. | Quản trị viên | Must have |

### Quản lý mã giảm giá và khuyến mãi

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR90 | Tạo mã giảm giá/ khuyến mãi | Cho phép tạo voucher hoặc chương trình khuyến mãi mới. | Quản trị viên | Must have |
| FR91 | Xem danh sách mã giảm giá/khuyến mãi | Hiển thị danh sách voucher, khuyến mãi và trạng thái. | Quản trị viên, Khách hàng chung | Must have |
| FR92 | Cập nhật mã giảm giá/khuyến mãi | Cho phép chỉnh sửa điều kiện, thời hạn và giá trị giảm. | Quản trị viên | Must have |
| FR93 | Xóa/vô hiệu hóa mã giảm giá/ khuyến mãi | Cho phép xóa hoặc vô hiệu hóa voucher, khuyến mãi. | Quản trị viên | Must have |

### Quản lý thông báo

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR94 | Xem danh sách thông báo | Hiển thị danh sách các thông báo mà người dùng nhận được. | Khách hàng đã có tài khoản, Nghệ sĩ, Quản trị viên | Should have |

### Quản lý tin tức

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR95 | Thêm tin tức | Cho phép tạo mới bài tin tức. | Quản trị viên | Should have |
| FR96 | Xem danh sách tin tức | Hiển thị danh sách tin tức và trạng thái hiển thị. | Quản trị viên; Khách hàng chung | Should have |
| FR97 | Xem chi tiết tin tức | Hiển thị nội dung chi tiết của một bài tin tức. | Khách hàng chung | Should have |
| FR98 | Cập nhật tin tức | Cho phép chỉnh sửa nội dung bài tin tức. | Quản trị viên | Should have |
| FR99 | Xóa/ẩn tin tức | Cho phép xóa hoặc ẩn bài tin tức khỏi hệ thống. | Quản trị viên | Should have |

### Quản lý yêu cầu hỗ trợ

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| FR100 | Gửi yêu cầu hỗ trợ | Cho phép khách hàng nhập nội dung cần hỗ trợ và gửi cho quản trị viên. | Khách hàng đã có tài khoản | Must have |
| FR101 | Chuyển yêu cầu hỗ trợ đến quản trị viên | Hệ thống gửi nội dung yêu cầu hỗ trợ của khách hàng đến quản trị viên thông qua Gmail. | Hệ thống, Gmail | Must have |
| FR102 | Xem danh sách yêu cầu hỗ trợ | Hiển thị danh sách các yêu cầu hỗ trợ do khách hàng gửi đến. | Quản trị viên | Must have |
| FR103 | Xem chi tiết yêu cầu hỗ trợ | Hiển thị nội dung chi tiết của một yêu cầu hỗ trợ. | Quản trị viên | Must have |

*Nguồn: Nhóm tác giả tự xây dựng*

## 2. Yêu cầu phi chức năng

**Bảng. Yêu cầu phi chức năng cho website Owniverse**

### Hiệu năng

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR01 | Thời gian tải trang | Các trang chính (trang chủ, danh sách sản phẩm, chi tiết sản phẩm, cộng đồng) hiển thị nội dung chính trong tối đa 3 giây với kết nối mạng thông thường. | Khách hàng, Nghệ sĩ | Must have |
| NFR02 | Thời gian phản hồi thao tác | Các thao tác thường xuyên như thêm vào giỏ hàng, thích và bình luận phản hồi trong tối đa 2 giây ở điều kiện tải bình thường. | Khách hàng, Nghệ sĩ | Must have |
| NFR03 | Hiệu năng tìm kiếm và lọc | Kết quả tìm kiếm, lọc và sắp xếp (kể cả khi kết hợp nhiều điều kiện) hiển thị trong tối đa 2 giây khi danh mục có hàng nghìn sản phẩm. | Khách hàng | Must have |
| NFR04 | Khả năng chịu tải | Hệ thống vận hành ổn định khi lượng truy cập tăng đột biến trong các đợt mở bán, pre-order hoặc sự kiện của nghệ sĩ, đáp ứng tối thiểu 500 người dùng truy cập đồng thời. | Hệ thống | Must have |
| NFR05 | Tối ưu hình ảnh và video | Hình ảnh, video được nén và tải theo nhu cầu (lazy loading); giới hạn dung lượng và định dạng tệp tải lên ở phần đánh giá và bài viết cộng đồng. | Hệ thống | Should have |
| NFR06 | Thông báo kịp thời | Thông báo về lượt thích, bình luận và phản hồi mới được gửi đến người dùng trong tối đa 5 giây kể từ khi phát sinh tương tác. | Khách hàng, Nghệ sĩ | Should have |
| NFR07 | Thời gian gửi mã OTP | Mã OTP được gửi đến email của khách hàng trong tối đa 30 giây kể từ khi khách gửi yêu cầu đăng ký. | Khách hàng | Must have |
| NFR08 | Thời gian tính phí vận chuyển | Phí vận chuyển được tính và hiển thị trong tối đa 3 giây sau khi khách hàng nhập đầy đủ địa chỉ giao hàng. | Khách hàng | Must have |
| NFR09 | Cập nhật trạng thái giao hàng theo thời gian thực | Trạng thái giao hàng mới từ GHN được hiển thị cho khách hàng trong tối đa 5 giây kể từ khi hệ thống nhận được. | Khách hàng | Must have |

### Bảo mật

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR10 | Xác thực và phân quyền | Phân quyền theo vai trò (Khách hàng, Nghệ sĩ, Quản trị viên); mỗi vai trò chỉ truy cập các chức năng và dữ liệu được cấp quyền, các chức năng quản trị chỉ dành cho Quản trị viên. | Hệ thống | Must have |
| NFR11 | Bảo mật mật khẩu và phiên đăng nhập | Mật khẩu được mã hóa một chiều khi lưu trữ và phải đạt độ mạnh tối thiểu; phiên đăng nhập tự động hết hạn sau một thời gian không hoạt động. | Hệ thống | Must have |
| NFR12 | Chống dò mật khẩu và lạm dụng | Giới hạn số lần đăng nhập sai liên tiếp (tạm khóa hoặc yêu cầu xác minh) và giới hạn tần suất yêu cầu gửi lên hệ thống để ngăn chặn tấn công dò mật khẩu và spam. | Hệ thống | Must have |
| NFR13 | Mã hóa đường truyền | Toàn bộ dữ liệu giữa trình duyệt và máy chủ được truyền qua giao thức HTTPS. | Hệ thống | Must have |
| NFR14 | Bảo vệ dữ liệu lưu trữ | Dữ liệu nhạy cảm trong cơ sở dữ liệu (thông tin tài khoản, thông tin nhận hàng) được mã hóa hoặc bảo vệ bằng kiểm soát truy cập chặt chẽ, chỉ tài khoản được cấp quyền mới truy cập được. | Hệ thống | Should have |
| NFR15 | Bảo mật thanh toán | Hệ thống không lưu trữ thông tin thẻ thanh toán; giao dịch được xử lý qua cổng thanh toán uy tín và kết quả giao dịch được xác thực ở phía máy chủ. | Hệ thống | Must have |
| NFR16 | Phòng chống tấn công phổ biến | Kiểm tra và làm sạch dữ liệu đầu vào (biểu mẫu, bình luận, bài viết, tệp tải lên) nhằm ngăn chặn các lỗ hổng như SQL Injection, XSS và CSRF. | Hệ thống | Must have |
| NFR17 | Nhật ký hoạt động | Ghi lại các thao tác quan trọng của Quản trị viên (cập nhật giá, tồn kho, trạng thái đơn hàng, phân quyền, khóa tài khoản) để phục vụ truy vết. | Quản trị viên | Should have |
| NFR18 | Bảo mật mã OTP | Mã OTP chỉ có hiệu lực trong 5 phút, chỉ dùng được một lần và giới hạn số lần nhập sai liên tiếp. | Hệ thống | Must have |
| NFR19 | Bảo mật khóa tích hợp | Khóa API và thông tin xác thực của GHN, SePay, Gmail không lưu ở phía trình duyệt; dữ liệu SePay và GHN gửi về hệ thống phải được xác thực nguồn gửi trước khi xử lý. | Hệ thống | Must have |

### Độ tin cậy và tính sẵn sàng

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR20 | Tính sẵn sàng | Website hoạt động tối thiểu 99% thời gian trong tháng, không tính thời gian bảo trì đã được thông báo trước. | Hệ thống | Should have |
| NFR21 | Sao lưu và phục hồi | Dữ liệu được sao lưu tự động định kỳ hằng ngày và có thể phục hồi khi xảy ra sự cố. | Hệ thống | Must have |
| NFR22 | Toàn vẹn dữ liệu giao dịch | Dữ liệu giỏ hàng, tồn kho, đơn hàng và thanh toán luôn nhất quán: không bán vượt số lượng tồn kho khi nhiều khách đặt cùng lúc, không tạo đơn hàng trùng lặp và xử lý đúng khi giao dịch bị lỗi hoặc gián đoạn. | Hệ thống | Must have |
| NFR23 | Tính chính xác của tính toán | Giá bán, tổng tiền giỏ hàng, phí vận chuyển và mức giảm của mã giảm giá được tính chính xác và thống nhất giữa giỏ hàng, đơn hàng và thanh toán. | Hệ thống | Must have |
| NFR24 | Xử lý lỗi và thông báo lỗi | Khi xảy ra lỗi, hệ thống hiển thị thông báo dễ hiểu bằng tiếng Việt, không để lộ thông tin kỹ thuật và ghi lại lỗi để khắc phục. | Hệ thống | Should have |
| NFR25 | Tính duy nhất của mã chuyển khoản | Mỗi đơn hàng có một mã chuyển khoản duy nhất, số tiền và nội dung khớp với đơn hàng; một giao dịch chỉ được ghi nhận cho một đơn hàng. | Hệ thống | Must have |
| NFR26 | Xử lý lỗi dịch vụ bên thứ ba | Khi GHN, SePay hoặc Gmail không phản hồi, hệ thống hiển thị thông báo dễ hiểu, cho phép thử lại và không làm mất hoặc trùng đơn hàng. | Hệ thống | Should have |
| NFR27 | Không thất lạc yêu cầu hỗ trợ | Yêu cầu hỗ trợ của khách hàng luôn được lưu trong hệ thống kể cả khi gửi email đến quản trị viên không thành công. | Hệ thống | Should have |
| NFR28 | Nhật ký giao dịch tích hợp | Ghi lại các giao dịch SePay, vận đơn GHN và email đã gửi để phục vụ đối soát và truy vết. | Hệ thống, Quản trị viên | Should have |

### Khả năng sử dụng và tương thích

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR29 | Giao diện dễ sử dụng | Giao diện trực quan, nhất quán để người dùng mới có thể tìm sản phẩm, đặt hàng và tham gia cộng đồng mà không cần hướng dẫn. | Khách hàng, Nghệ sĩ, Quản trị viên | Must have |
| NFR30 | Thiết kế đáp ứng | Giao diện hiển thị đầy đủ chức năng trên máy tính, máy tính bảng và điện thoại, ưu tiên trải nghiệm trên thiết bị di động. | Khách hàng, Nghệ sĩ | Must have |
| NFR31 | Ngôn ngữ và định dạng hiển thị | Giao diện bằng tiếng Việt, hỗ trợ Unicode; giá hiển thị bằng VNĐ, ngày giờ theo định dạng Việt Nam. | Khách hàng | Must have |
| NFR32 | Tương thích trình duyệt | Hoạt động ổn định trên các trình duyệt phổ biến (Chrome, Firefox, Edge, Safari) ở phiên bản mới. | Khách hàng, Nghệ sĩ, Quản trị viên | Must have |
| NFR33 | Tối ưu công cụ tìm kiếm (SEO) | Trang sản phẩm, bộ sưu tập và cộng đồng có tiêu đề, mô tả và đường dẫn thân thiện để dễ được tìm thấy trên công cụ tìm kiếm. | Khách hàng | Could have |

### Khả năng mở rộng và bảo trì

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR34 | Khả năng mở rộng | Kiến trúc cho phép bổ sung nghệ sĩ, cộng đồng, sản phẩm và nâng cấp tài nguyên khi số người dùng tăng mà không phải thiết kế lại hệ thống. | Hệ thống | Should have |
| NFR35 | Khả năng bảo trì | Mã nguồn được tổ chức theo kiến trúc phân lớp, tuân thủ quy ước thống nhất và có tài liệu, giúp sửa lỗi, cập nhật chức năng thuận lợi. | Hệ thống | Should have |
| NFR36 | Khả năng tích hợp | Cổng thanh toán, đơn vị vận chuyển và dịch vụ thông báo kết nối qua API chuẩn, có thể thay thế mà ít ảnh hưởng đến hệ thống. | Hệ thống | Should have |

### Tuân thủ và an toàn nội dung

| ID | Tên yêu cầu | Mô tả | Đối tượng | Mức độ ưu tiên |
|---|---|---|---|---|
| NFR37 | Bảo vệ dữ liệu cá nhân | Thông tin cá nhân (họ tên, số điện thoại, địa chỉ) được thu thập, lưu trữ và sử dụng đúng mục đích đã thông báo, theo quy định pháp luật Việt Nam về bảo vệ dữ liệu cá nhân. | Hệ thống | Must have |
| NFR38 | Quyền sở hữu trí tuệ | Hình ảnh, nội dung của nghệ sĩ và sản phẩm chỉ được đăng tải khi có quyền sử dụng hợp pháp; nội dung người dùng tải lên không được vi phạm bản quyền. | Nghệ sĩ, Quản trị viên | Should have |
| NFR39 | Kiểm soát nội dung cộng đồng | Hỗ trợ phát hiện, ẩn hoặc xóa nội dung vi phạm (spam, ngôn từ không phù hợp) trong bài viết, bình luận và đánh giá để duy trì môi trường cộng đồng an toàn. | Nghệ sĩ, Quản trị viên | Should have |

*Nguồn: Nhóm tác giả tự tổng hợp*
