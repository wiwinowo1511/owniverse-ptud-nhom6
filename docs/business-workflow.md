**7. Nhiệm vụ 6 - Xác định quy trình nghiệp vụ**

Ở giai đoạn đầu, nhóm xác định 8 quy trình nghiệp vụ chính dành cho website kinh doanh merchandise chính hãng của nghệ sĩ, KOL và streamer, bao gồm: 

> **Cập nhật bản cuối:** 7.2.4 (pre-order) và một phần 7.2.8 (F27–F29 cho đối tác nghệ sĩ) **chưa được triển khai** trong bản cuối — xem ghi chú trong từng mục và mục 7 của [`REQUIREMENTS.md`](REQUIREMENTS.md). Các luồng còn lại đã chạy được với backend thật; checkout có thêm OTP ở bước đăng ký, COD/SePay và GHN ở bước thanh toán/vận chuyển, Admin có thêm quản lý tin tức.

**7.2.1. Quy trình đăng ký, đăng nhập và quản lý tài khoản**

          Bước 1: Người dùng truy cập website và lựa chọn chức năng đăng ký hoặc đăng nhập.
          
          Bước 2: Đối với đăng ký, người dùng nhập thông tin cá nhân, email và mật khẩu.
          
          Bước 3: Hệ thống kiểm tra tính hợp lệ và tình trạng sử dụng của email.

          Bước 3a (bản cuối): Tài khoản mới ở trạng thái chờ xác thực; hệ thống gửi mã OTP qua email, người dùng nhập mã ở `verify-email.html` (`POST /api/auth/verify-email`, gửi lại mã bằng `/api/auth/resend-otp`) mới kích hoạt được tài khoản.
          
          Bước 4: Nếu hợp lệ, hệ thống tạo tài khoản khách hàng.
          
          Bước 5: Người dùng nhập thông tin đăng nhập.
          
          Bước 6: Hệ thống xác thực tài khoản và xác định quyền truy cập.
          
          Bước 7: Người dùng được chuyển đến giao diện phù hợp với vai trò.
          
          Bước 8: Khách hàng có thể xem và cập nhật thông tin cá nhân.

**7.2.2. Quy trình tìm kiếm và xem thông tin sản phẩm**

          Bước 1: Người dùng truy cập trang chủ website.
          
          Bước 2: Hệ thống hiển thị sản phẩm nổi bật, bộ sưu tập và chương trình khuyến mãi.
          
          Bước 3: Người dùng lựa chọn danh mục, nghệ sĩ hoặc bộ sưu tập muốn tìm hiểu.
          
          Bước 4: Hệ thống hiển thị danh sách sản phẩm tương ứng.
          
          Bước 5: Người dùng có thể tìm kiếm, lọc hoặc sắp xếp sản phẩm theo giá, loại sản phẩm và các tiêu chí phù hợp.
          
          Bước 6: Người dùng lựa chọn một sản phẩm để xem chi tiết.
          
          Bước 7: Hệ thống hiển thị hình ảnh, mô tả, giá bán, biến thể, nguồn gốc phát hành, tình trạng hàng hóa và đánh giá của khách hàng.
          
          Bước 8: Người dùng có thể xem những sản phẩm liên quan hoặc chuyển sang bước mua hàng.

**7.2.3.  Quy trình mua hàng có sẵn và thanh toán**

          Bước 1: Khách hàng đăng nhập và lựa chọn sản phẩm có sẵn muốn mua.
          
          Bước 2: Khách hàng chọn loại, số lượng và thêm sản phẩm vào giỏ hàng.
          
          Bước 3: Hệ thống kiểm tra số lượng sản phẩm khả dụng.
          
          Bước 4: Khách hàng truy cập giỏ hàng để kiểm tra, điều chỉnh số lượng hoặc xóa sản phẩm.
          
          Bước 5: Khách hàng tiến hành đặt hàng và nhập thông tin người nhận, địa chỉ giao hàng.
          
          Bước 6: Hệ thống tính phí vận chuyển dựa trên thông tin giao hàng và phương thức vận chuyển được áp dụng.
          
          Bước 7: Khách hàng nhập mã giảm giá nếu có.
          
          Bước 8: Hệ thống kiểm tra điều kiện áp dụng mã và cập nhật tổng giá trị đơn hàng.
          
          Bước 9: Khách hàng thực hiện thanh toán qua phương thức được hỗ trợ.
          
          Bước 10: Hệ thống kiểm tra kết quả thanh toán và ghi nhận đơn hàng hợp lệ.
          
          Bước 11: Hệ thống cập nhật số lượng hàng khả dụng và hiển thị thông báo đặt hàng thành công.
          
          Bước 12: Khách hàng có thể truy cập lịch sử mua hàng để theo dõi đơn hàng.

**7.2.4. Quy trình đặt hàng trước và thanh toán**

> **Trạng thái bản cuối: CHƯA TRIỂN KHAI.** Sản phẩm chỉ có trạng thái `active`/`hidden`, chưa có đợt pre-order, đặt cọc hay theo dõi tiến độ sản xuất (F13–F15 trong `REQUIREMENTS.md` được giữ ở bước xác minh/giai đoạn sau). Quy trình dưới đây là đặc tả dự kiến, không phải luồng đang chạy.

          Bước 1: Quản trị viên thiết lập đợt mở bán pre-order, bao gồm thời gian nhận đơn, số lượng sản phẩm và giới hạn mua theo tài khoản.
          
          Bước 2: Hệ thống hiển thị sản phẩm đặt trước cùng các thông tin về thời gian mở bán, giá bán, mức đặt cọc và thời gian giao hàng dự kiến.
          
          Bước 3: Khách hàng đăng nhập và lựa chọn sản phẩm pre-order.
          
          Bước 4: Khách hàng chọn loại sản phẩm và số lượng muốn đặt.
          
          Bước 5: Hệ thống kiểm tra thời gian mở bán, số lượng còn khả dụng và giới hạn mua của tài khoản.
          
          Bước 6: Nếu đáp ứng điều kiện, sản phẩm sẽ được thêm vào giỏ hàng và tiến hành đặt trước.
          
          Bước 7: Khách hàng nhập thông tin giao hàng và xác nhận đơn.
          
          Bước 8: Hệ thống hiển thị tổng giá trị đơn hàng.
          
          Bước 9: Khách hàng thực hiện thanh toán qua phương thức được hỗ trợ.
          
          Bước 10: Hệ thống xác nhận giao dịch thành công và ghi nhận đơn pre-order.
          
          Bước 11: Quản trị viên theo dõi số lượng đặt trước và tiến độ thực hiện đợt mở bán.
          
          Bước 12: Khi sản phẩm sẵn sàng, hệ thống hoặc quản trị viên thông báo tới khách hàng.
          
          Bước 13: Đơn hàng được chuyển sang quy trình chuẩn bị và giao hàng.

**7.2.5. Quy trình quản lý, xử lý và theo dõi đơn hàng**

          Bước 1: Hệ thống ghi nhận đơn hàng sau khi khách hàng hoàn tất quy trình đặt hàng hợp lệ.
          
          Bước 2: Quản trị viên truy cập danh sách đơn hàng.
          
          Bước 3: Quản trị viên kiểm tra thông tin khách hàng, sản phẩm, số lượng và trạng thái thanh toán.
          
          Bước 4: Quản trị viên xác nhận tiếp nhận xử lý đơn hàng.
          
          Bước 5: Đối với hàng có sẵn, quản trị viên tiến hành chuẩn bị và đóng gói sản phẩm.
          
          Bước 6: Đối với hàng pre-order, quản trị viên cập nhật trạng thái theo tiến độ sản xuất và thời gian hàng sẵn sàng.
          
          Bước 7: Khi đủ điều kiện giao hàng, quản trị viên bàn giao sản phẩm cho đơn vị vận chuyển.
          
          Bước 8: Hệ thống ghi nhận thông tin vận chuyển và cập nhật trạng thái đơn hàng.
          
          Bước 9: Khách hàng truy cập lịch sử mua hàng để xem chi tiết và tiến độ xử lý.
          
          Bước 10: Khi đơn hàng được giao thành công, hệ thống cập nhật trạng thái hoàn tất.
          
          Bước 11: Trường hợp phát sinh đơn hàng bị hủy, giao không thành công hoặc yêu cầu hoàn tiền, quản trị viên xử lý và cập nhật trạng thái tương ứng.

**7.2.6. Quy trình quản lý sản phẩm, bộ sưu tập và tồn kho**

          Bước 1: Quản trị viên đăng nhập vào hệ thống quản trị.
          
          Bước 2: Quản trị viên truy cập chức năng quản lý sản phẩm.
          
          Bước 3: Quản trị viên lựa chọn thêm mới, chỉnh sửa, ẩn hoặc xóa sản phẩm theo quyền được cấp.
          
          Bước 4: Quản trị viên nhập tên sản phẩm, nghệ sĩ, danh mục và bộ sưu tập.
          
          Bước 5: Quản trị viên cập nhật giá bán, mô tả, hình ảnh và nguồn gốc phát hành.
          
          Bước 6: Quản trị viên thiết lập các biến thể như kích thước và màu sắc.
          
          Bước 7: Quản trị viên cập nhật số lượng tồn kho tương ứng với từng loại sản phẩm.
          
          Bước 8: Hệ thống kiểm tra tính hợp lệ và lưu thông tin sản phẩm.
          
          Bước 9: Hệ thống hiển thị sản phẩm theo trạng thái được thiết lập.
          
          Bước 10: Khi phát sinh giao dịch hoặc điều chỉnh tồn kho hợp lệ, hệ thống cập nhật số lượng khả dụng.
          
          Bước 11: Quản trị viên theo dõi và điều chỉnh tồn kho khi cần thiết.

**7.2.7. Quy trình quản lý chương trình khuyến mãi**

          Bước 1: Quản trị viên đăng nhập vào hệ thống quản trị.
          
          Bước 2: Quản trị viên truy cập chức năng quản lý khuyến mãi.
          
          Bước 3: Quản trị viên tạo mã giảm giá hoặc chương trình ưu đãi mới.
          
          Bước 4: Quản trị viên thiết lập giá trị giảm, thời gian hiệu lực, điều kiện áp dụng và giới hạn sử dụng.
          
          Bước 5: Hệ thống kiểm tra và lưu thông tin chương trình.
          
          Bước 6: Khách hàng lựa chọn sản phẩm và tiến hành đặt hàng.
          
          Bước 7: Khách hàng nhập mã giảm giá tại bước thanh toán.
          
          Bước 8: Hệ thống kiểm tra hiệu lực và điều kiện áp dụng của mã.
          
          Bước 9: Nếu mã hợp lệ, hệ thống tính toán lại tổng giá trị đơn hàng.
          
          Bước 10: Khách hàng xác nhận số tiền cần thanh toán và tiếp tục hoàn tất giao dịch.
          
          Bước 11: Hệ thống ghi nhận việc sử dụng mã giảm giá theo đơn hàng hợp lệ.
          
          Bước 12: Quản trị viên theo dõi và điều chỉnh chương trình khi cần thiết.

**7.2.8. Quy trình quản lý hoạt động kinh doanh và đối tác nghệ sĩ**

> **Trạng thái bản cuối: LÀM MỘT PHẦN.** Admin tạo tài khoản `artist` và gắn với hồ sơ nghệ sĩ; Artist Panel (`artist-panel/`) cho nghệ sĩ xem hồ sơ/sự kiện của mình, quản lý cộng đồng của mình (đăng bài Artist, repost bài Fan, xem thành viên) và nhận thông báo. **Chưa có:** dashboard doanh thu/số đơn theo phạm vi được gán (F27), artist tự cập nhật tồn kho bán hàng có lịch sử (F28), gửi đề xuất thay đổi lịch mở bán để Admin duyệt (F29), và vai trò Staff/Collaborator riêng.

          Bước 1: Quản trị viên đăng nhập vào hệ thống.
          
          Bước 2: Quản trị viên tạo hoặc quản lý tài khoản đối tác nghệ sĩ và thiết lập phạm vi quyền truy cập.
          
          Bước 3: Hệ thống liên kết tài khoản với đối tác nghệ sĩ, sản phẩm hoặc bộ sưu tập được phân quyền.
          
          Bước 4: Quản trị viên truy cập bảng điều khiển để xem thống kê doanh thu, đơn hàng, sản phẩm bán chạy và thông tin khách hàng theo phạm vi quản trị.
          
          Bước 5: Đối tác nghệ sĩ đăng nhập vào hệ thống bằng tài khoản được cấp quyền.
          
          Bước 6: Hệ thống xác thực và hiển thị bảng điều khiển tương ứng với phạm vi dữ liệu được phép truy cập.
          
          Bước 7: Đối tác nghệ sĩ xem doanh thu, số lượng đơn hàng và sản phẩm bán chạy thuộc nghệ sĩ hoặc bộ sưu tập được phân quyền.
          
          Bước 8: Đối tác nghệ sĩ truy cập chức năng quản lý tồn kho của các sản phẩm được phân quyền.
          
          Bước 9: Đối tác nghệ sĩ theo dõi số lượng tồn kho theo từng biến thể và thực hiện cập nhật theo quyền được cấp.
          
          Bước 10: Hệ thống kiểm tra quyền truy cập, tính hợp lệ của dữ liệu và ghi nhận thay đổi tồn kho.
          
          Bước 11: Quản trị viên theo dõi các thông tin và thay đổi liên quan đến hoạt động kinh doanh.
          
          Bước 12: Trong giai đoạn mở rộng, đối tác nghệ sĩ có thể theo dõi tiến độ pre-order, cập nhật tình trạng sản xuất và gửi đề xuất điều chỉnh thông tin đợt mở bán.
          
          Bước 13: Quản trị viên xem xét các đề xuất và thực hiện điều chỉnh khi phù hợp.

**7.2.9. Các quy trình bổ sung trong bản cuối (ngoài 8 quy trình ban đầu)**

- **Cộng đồng và thông báo:** Customer tham gia cộng đồng của nghệ sĩ → đăng bài Fan/thích/bình luận → Artist sở hữu cộng đồng đăng lại bài Fan vào mục Artist → hệ thống tạo thông báo cho thành viên/tác giả, hiển thị ở chuông header, `noti.html` và Artist Panel. Bảng xếp hạng tuần tính 10 điểm/bài Fan + 2 điểm/bình luận.
- **Tin tức:** Admin tạo/sửa bài ở `/api/admin/news` → bài chỉ xuất hiện công khai khi ở trạng thái đã xuất bản qua view `v_news_published` → khách xem danh sách theo danh mục, chi tiết và bài liên quan.
- **Hỗ trợ khách hàng:** Khách gửi biểu mẫu ở `contact.html` → `POST /api/contact` lưu yêu cầu và hàng đợi gửi mail → backend gửi xác nhận bằng Gmail khi cấu hình đầy đủ.
- **Thanh toán/vận chuyển ở 7.2.3 (chi tiết bản cuối):** khách chọn COD hoặc chuyển khoản SePay; phí GHN chỉ báo giá khi tính năng được bật bằng cấu hình; đơn `Pending` quá hạn được dịch vụ nền tự huỷ và hoàn tồn (mặc định 24 giờ). Chi tiết kỹ thuật xem [`thanh-toan.md`](thanh-toan.md) và [`backend-api.md`](backend-api.md).

