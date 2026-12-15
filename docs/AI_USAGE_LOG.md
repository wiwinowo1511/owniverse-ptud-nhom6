# AI Usage Log – BTLMS1

## Thay đổi hiện tại
- GitHub Copilot hỗ trợ chuyển quy tắc doanh thu Admin sang doanh thu ghi nhận khi xác nhận đơn (kể cả COD), bổ sung endpoint thống kê và biểu đồ Admin bằng dữ liệu PostgreSQL.

## Lần sử dụng 1: Phân tích yêu cầu dự án

### Công cụ
Tên công cụ AI: ChatGPT.

### Mục đích
Phân tích yêu cầu nghiệp vụ cho dự án website thương mại điện tử Owniverse, chuyên kinh doanh merchandise chính hãng gắn với hình ảnh và thương hiệu cá nhân của nghệ sĩ, người có sức ảnh hưởng (KOL) và nhà sáng tạo nội dung Việt Nam.

### Prompt
Bạn là chuyên gia phân tích nghiệp vụ cho dự án thương mại điện tử.
Thông tin dự án:
- Tên dự án: Xây dựng website TMĐT  tên Owniverse bán merchandise chính hãng của người nổi tiếng Việt Nam
- Sản phẩm hoặc dịch vụ: Dự án tập trung xây dựng website thương mại điện tử chuyên kinh doanh các sản phẩm lưu niệm chính hãng gắn liền với hình ảnh và thương hiệu cá nhân của nghệ sĩ, người có sức ảnh hưởng (KOL) và nhà sáng tạo nội dung, bao gồm cả những người hoạt động trong lĩnh vực streamer. Các sản phẩm được định hướng phát hành và phân phối thông qua đơn vị quản lý nghệ sĩ hoặc các đối tác được cấp quyền kinh doanh hợp pháp, bảo đảm nguồn gốc và tính xác thực.
Danh mục sản phẩm dự kiến bao gồm các mặt hàng thời trang và phụ kiện như áo thun, áo hoodie, mũ, túi tote, sách ảnh (photobook) cùng những sản phẩm lưu niệm được thiết kế theo chủ đề riêng của từng nghệ sĩ. Ngoài các sản phẩm thông thường, website còn cung cấp những bộ sưu tập giới hạn, phiên bản đặc biệt hoặc sản phẩm có chữ ký nhằm đáp ứng nhu cầu sưu tầm của người hâm mộ.
- Khách hàng mục tiêu: Đối tượng khách hàng mục tiêu của dự án là những người có nhu cầu mua sắm và sưu tầm sản phẩm lưu niệm chính hãng của nghệ sĩ, người có sức ảnh hưởng và nhà sáng tạo nội dung tại Việt Nam. Trong đó, nhóm khách hàng trọng tâm được xác định là người tiêu dùng thuộc thế hệ Gen Z, đặc biệt là những cá nhân thường xuyên theo dõi, tương tác và tham gia các hoạt động của cộng đồng người hâm mộ trên nền tảng số. Đây là nhóm khách hàng có mức độ quan tâm và gắn bó tương đối cao với nghệ sĩ hoặc nhà sáng tạo nội dung. Họ thường chủ động theo dõi lịch phát hành sản phẩm, tham gia các hoạt động ủng hộ và có nhu cầu sở hữu những bộ sưu tập đặc biệt hoặc sản phẩm giới hạn.
Bên cạnh nhóm khách hàng chính, dự án còn hướng đến nhóm khách hàng tiềm năng khác là nhóm khách hàng mua sản phẩm làm quà tặng. Nhóm này bao gồm những cá nhân có nhu cầu lựa chọn sản phẩm liên quan đến nghệ sĩ hoặc nhà sáng tạo nội dung mà người nhận yêu thích.
- Vấn đề kinh doanh: Mặc dù nhu cầu sở hữu các sản phẩm lưu niệm của nghệ sĩ và nhà sáng tạo nội dung có tiềm năng phát triển, quá trình tìm kiếm và mua hàng vẫn có thể gặp nhiều khó khăn do đặc thù của thị trường và phương thức phân phối sản phẩm.
Thứ nhất, khó khăn trong việc xác minh nguồn gốc và tính chính hãng của sản phẩm. Trên các nền tảng thương mại điện tử và mạng xã hội, người tiêu dùng có thể bắt gặp nhiều sản phẩm sử dụng hình ảnh hoặc thiết kế liên quan đến nghệ sĩ nhưng không có thông tin rõ ràng về đơn vị phát hành. Điều này khiến khách hàng khó phân biệt giữa sản phẩm chính hãng và sản phẩm không được cấp phép, từ đó làm gia tăng nguy cơ mua phải hàng giả, hàng nhái hoặc sản phẩm không đáp ứng kỳ vọng về chất lượng.
Thứ hai, thiếu minh bạch trong hoạt động đặt hàng trước. Đối với các sản phẩm chưa được phát hành chính thức hoặc có số lượng giới hạn, người hâm mộ đôi khi phải đặt mua thông qua các cá nhân hoặc nhóm trung gian trên mạng xã hội. Hình thức gom đơn này có thể phát sinh những rủi ro liên quan đến việc thanh toán, xác nhận đơn hàng và cập nhật tiến độ. Trong một số trường hợp, khách hàng không có đủ thông tin để xác định thời điểm nhận hàng hoặc giải quyết vấn đề khi đơn hàng bị chậm trễ, thậm chí có nguy cơ bị lừa đảo.
Thứ ba, thông tin mở bán không thống nhất. Lịch phát hành sản phẩm thường được thông báo thông qua nhiều kênh khác nhau như trang cá nhân của nghệ sĩ, fanpage, nhóm cộng đồng hoặc các buổi phát trực tiếp. Thông tin bị phân tán khiến khách hàng phải chủ động theo dõi nhiều nguồn, dễ bỏ lỡ thời điểm mở bán hoặc không kịp tiếp cận các sản phẩm có số lượng giới hạn.
Thứ tư, hạn chế về các kênh phân phối chính thức và thuận tiện. Không phải nghệ sĩ hoặc nhà sáng tạo nội dung nào cũng có website bán hàng riêng. Điều này khiến người hâm mộ phải tìm kiếm sản phẩm trên nhiều nền tảng hoặc thông qua bên trung gian. 
Những vấn đề trên chính là cơ sở để nhóm xác định các chức năng và giá trị cốt lõi mà website cần cung cấp.
- Website tham khảo: 1. https://shop.weverse.io/en/home 2. https://www.ktown4u.com/ 3. https://www.makestar.com/  
- Thời gian thực hiện: 8 tuần
- Quy mô nhóm: 7 thành viên
Hãy đề xuất:
1. Mục tiêu và phạm vi dự án.
2. Các nhóm người dùng và quyền hạn.
3. Danh sách chức năng cần có.
4. Quy trình nghiệp vụ chính.
5. Yêu cầu phi chức năng.
6. Các chức năng nên hoàn thành ở phiên bản đầu tiên.
7. Các chức năng nâng cao có thể bổ sung.
8. Rủi ro khi triển khai và cách giảm thiểu.
Phân biệt rõ:
- Yêu cầu bắt buộc.
- Yêu cầu có thể phát triển sau.
- Đề xuất cần nhóm xác minh thêm.
Không giả định nhóm có đủ thời gian hoặc năng lực để triển khai tất cả chức năng. Hãy giải thích cơ sở của từng đề xuất.

### Kết quả đề xuất
ChatGPT đề xuất các nhóm chức năng chính cho website Owniverse, bao gồm:
- Trang chủ, danh mục nghệ sĩ và sản phẩm.
- Trang chi tiết sản phẩm.
- Tìm kiếm và lọc sản phẩm.
- Đăng ký, đăng nhập và quản lý thông tin tài khoản.
- Giỏ hàng, đặt hàng và theo dõi trạng thái đơn hàng.
- Quản trị sản phẩm, tồn kho và đơn hàng.
- Hiển thị thông tin xác minh tính chính hãng.
- Quản lý lịch mở bán sản phẩm.
- Các chức năng mở rộng như đặt trước sản phẩm, chương trình thành viên, livestream, đấu giá, cá nhân hóa bằng AI và cổng quản lý riêng cho nghệ sĩ hoặc đối tác.

### Phản biện
Kết quả phân tích được chuyển sang một công cụ AI khác để đánh giá độc lập, phát hiện các yêu cầu chưa rõ ràng, còn thiếu, trùng lặp hoặc vượt phạm vi dự án.

### Quyết định của nhóm
Kết quả phân tích của ChatGPT được sử dụng làm cơ sở ban đầu để xây dựng danh sách yêu cầu. Các yêu cầu chính thức sẽ được rà soát và thống nhất sau khi xem xét kết quả phản biện của công cụ AI thứ hai.

### Người kiểm tra
Huỳnh Ngọc Phương Vy.

---

## Lần sử dụng 2: Phản biện yêu cầu dự án

### Công cụ
Claude.ai – Sonnet 5.5, mức effort High.

### Mục đích
Đánh giá độc lập kết quả phân tích yêu cầu do ChatGPT đề xuất, xác định những điểm hợp lý, yêu cầu còn thiếu, nội dung chưa rõ ràng, rủi ro về dữ liệu và bảo mật, cũng như các chức năng có nguy cơ vượt quá phạm vi dự án.

### Prompt
Bạn là người phản biện độc lập cho một dự án website thương mại điện tử
do nhóm sinh viên thực hiện trong một học phần.
Tôi sẽ cung cấp:
1. Mô tả đề tài:
- Tên dự án: Xây dựng website TMĐT  tên Owniverse bán merchandise chính hãng của người nổi tiếng Việt Nam
- Sản phẩm hoặc dịch vụ: Dự án tập trung xây dựng website thương mại điện tử chuyên kinh doanh các sản phẩm lưu niệm chính hãng gắn liền với hình ảnh và thương hiệu cá nhân của nghệ sĩ, người có sức ảnh hưởng (KOL) và nhà sáng tạo nội dung, bao gồm cả những người hoạt động trong lĩnh vực streamer. Các sản phẩm được định hướng phát hành và phân phối thông qua đơn vị quản lý nghệ sĩ hoặc các đối tác được cấp quyền kinh doanh hợp pháp, bảo đảm nguồn gốc và tính xác thực.
Danh mục sản phẩm dự kiến bao gồm các mặt hàng thời trang và phụ kiện như áo thun, áo hoodie, mũ, túi tote, sách ảnh (photobook) cùng những sản phẩm lưu niệm được thiết kế theo chủ đề riêng của từng nghệ sĩ. Ngoài các sản phẩm thông thường, website còn cung cấp những bộ sưu tập giới hạn, phiên bản đặc biệt hoặc sản phẩm có chữ ký nhằm đáp ứng nhu cầu sưu tầm của người hâm mộ.
2. Vấn đề kinh doanh và khách hàng mục tiêu:
- Khách hàng mục tiêu: Đối tượng khách hàng mục tiêu của dự án là những người có nhu cầu mua sắm và sưu tầm sản phẩm lưu niệm chính hãng của nghệ sĩ, người có sức ảnh hưởng và nhà sáng tạo nội dung tại Việt Nam. Trong đó, nhóm khách hàng trọng tâm được xác định là người tiêu dùng thuộc thế hệ Gen Z, đặc biệt là những cá nhân thường xuyên theo dõi, tương tác và tham gia các hoạt động của cộng đồng người hâm mộ trên nền tảng số. Đây là nhóm khách hàng có mức độ quan tâm và gắn bó tương đối cao với nghệ sĩ hoặc nhà sáng tạo nội dung. Họ thường chủ động theo dõi lịch phát hành sản phẩm, tham gia các hoạt động ủng hộ và có nhu cầu sở hữu những bộ sưu tập đặc biệt hoặc sản phẩm giới hạn.
Bên cạnh nhóm khách hàng chính, dự án còn hướng đến nhóm khách hàng tiềm năng khác là nhóm khách hàng mua sản phẩm làm quà tặng. Nhóm này bao gồm những cá nhân có nhu cầu lựa chọn sản phẩm liên quan đến nghệ sĩ hoặc nhà sáng tạo nội dung mà người nhận yêu thích.
- Vấn đề kinh doanh: Mặc dù nhu cầu sở hữu các sản phẩm lưu niệm của nghệ sĩ và nhà sáng tạo nội dung có tiềm năng phát triển, quá trình tìm kiếm và mua hàng vẫn có thể gặp nhiều khó khăn do đặc thù của thị trường và phương thức phân phối sản phẩm.
Thứ nhất, khó khăn trong việc xác minh nguồn gốc và tính chính hãng của sản phẩm. Trên các nền tảng thương mại điện tử và mạng xã hội, người tiêu dùng có thể bắt gặp nhiều sản phẩm sử dụng hình ảnh hoặc thiết kế liên quan đến nghệ sĩ nhưng không có thông tin rõ ràng về đơn vị phát hành. Điều này khiến khách hàng khó phân biệt giữa sản phẩm chính hãng và sản phẩm không được cấp phép, từ đó làm gia tăng nguy cơ mua phải hàng giả, hàng nhái hoặc sản phẩm không đáp ứng kỳ vọng về chất lượng.
Thứ hai, thiếu minh bạch trong hoạt động đặt hàng trước. Đối với các sản phẩm chưa được phát hành chính thức hoặc có số lượng giới hạn, người hâm mộ đôi khi phải đặt mua thông qua các cá nhân hoặc nhóm trung gian trên mạng xã hội. Hình thức gom đơn này có thể phát sinh những rủi ro liên quan đến việc thanh toán, xác nhận đơn hàng và cập nhật tiến độ. Trong một số trường hợp, khách hàng không có đủ thông tin để xác định thời điểm nhận hàng hoặc giải quyết vấn đề khi đơn hàng bị chậm trễ, thậm chí có nguy cơ bị lừa đảo.
Thứ ba, thông tin mở bán không thống nhất. Lịch phát hành sản phẩm thường được thông báo thông qua nhiều kênh khác nhau như trang cá nhân của nghệ sĩ, fanpage, nhóm cộng đồng hoặc các buổi phát trực tiếp. Thông tin bị phân tán khiến khách hàng phải chủ động theo dõi nhiều nguồn, dễ bỏ lỡ thời điểm mở bán hoặc không kịp tiếp cận các sản phẩm có số lượng giới hạn.
Thứ tư, hạn chế về các kênh phân phối chính thức và thuận tiện. Không phải nghệ sĩ hoặc nhà sáng tạo nội dung nào cũng có website bán hàng riêng. Điều này khiến người hâm mộ phải tìm kiếm sản phẩm trên nhiều nền tảng hoặc thông qua bên trung gian. 
Những vấn đề trên chính là cơ sở để nhóm xác định các chức năng và giá trị cốt lõi mà website cần cung cấp.
3. Kết quả khảo sát ba website:
1. https://shop.weverse.io/en/home 2. https://www.ktown4u.com/ 3. https://www.makestar.com/  
4. Danh sách yêu cầu do một công cụ AI khác đề xuất:
https://chatgpt.com/s/t_6ad5c6a1fd5c81918ffb8df44f2f328a 
Hãy phản biện các yêu cầu theo những khía cạnh:
- Có thực sự giải quyết vấn đề kinh doanh không?
- Có yêu cầu nào trùng lặp hoặc không cần thiết không?
- Có chức năng nào vượt quá phạm vi của nhóm không?
- Có thiếu chức năng cơ bản hoặc quy trình nghiệp vụ nào không?
- Có rủi ro về dữ liệu, bảo mật hoặc quyền riêng tư không?
- Có yêu cầu nào chưa đủ rõ để lập trình và kiểm thử không?
Với mỗi vấn đề, hãy nêu lý do và đề xuất điều chỉnh.
Không mặc định rằng phương án của công cụ AI trước là đúng.
Không tự ý thay đổi toàn bộ đề tài.

### Kết quả đề xuất
Claude đề xuất làm rõ và bổ sung một số yêu cầu, bao gồm:
- Bổ sung biến thể sản phẩm, tồn kho theo biến thể, giới hạn số lượng mua và nhãn trạng thái sản phẩm.
- Làm rõ chức năng tìm kiếm, hỗ trợ tiếng Việt không dấu và các bộ lọc.
- Bổ sung các trường hợp quên mật khẩu, đổi mật khẩu, quản lý địa chỉ và các biện pháp bảo vệ tài khoản.
- Làm rõ việc kiểm tra tồn kho, xử lý đơn chưa thanh toán và gửi email xác nhận.
- Bổ sung trạng thái hủy đơn, trạng thái thanh toán và các trường hợp giao hàng thất bại.
- Làm rõ thông tin, bằng chứng và quy trình xác minh tính chính hãng.
- Xác định vòng đời sản phẩm và cách quản lý trạng thái mở bán.
- Bổ sung các yêu cầu về bảo mật, quyền riêng tư và xử lý dữ liệu cá nhân.
- Làm rõ quy trình hủy đơn, khiếu nại và hỗ trợ khách hàng.

Claude đồng thời khuyến nghị cân nhắc hoãn các chức năng phức tạp như đặt trước sản phẩm, livestream, đấu giá, cá nhân hóa bằng AI và cổng quản lý riêng cho nghệ sĩ hoặc đối tác.

### Phản biện
Nhóm đối chiếu kết quả của Claude với đề xuất ban đầu của ChatGPT, xem xét tính cần thiết và khả năng triển khai của từng yêu cầu trong phạm vi dự án. Các nhận xét được tổng hợp trong bảng phản biện yêu cầu dự án.

### Quyết định của nhóm
Dựa trên bảng tổng hợp phản biện, nhóm thống nhất:
- Bổ sung và làm rõ biến thể sản phẩm, tồn kho theo biến thể, giới hạn số lượng mua và thông tin chính sách đổi trả.
- Bổ sung tìm kiếm tiếng Việt không dấu và làm rõ các thông tin, chức năng quản lý tài khoản.
- Làm rõ quy trình đặt hàng, kiểm tra tồn kho, xác nhận đơn và trạng thái đơn hàng, thanh toán.
- Bổ sung vòng đời sản phẩm gồm: Nháp, Sắp mở bán, Đang bán, Hết hàng và Ngừng sản xuất.
- Làm rõ cách hiển thị thông tin xác minh tính chính hãng.
- Tạm hoãn chức năng đặt trước sản phẩm do độ phức tạp của chính sách đặt cọc, giới hạn số lượng và xử lý chậm tiến độ.
- Loại bỏ livestream và đấu giá khỏi phạm vi hiện tại.
- Hoãn cổng quản lý riêng cho nghệ sĩ hoặc đối tác.
- Cân nhắc bổ sung chức năng gửi khiếu nại hoặc liên hệ hỗ trợ khách hàng.
- Xem xét các yêu cầu về dữ liệu cá nhân, bảo mật và quyền riêng tư khi xác định phạm vi triển khai.

Các yêu cầu liên quan đến thanh toán, bảo mật và chương trình thành viên sẽ tiếp tục được rà soát để xác định phạm vi thực hiện phù hợp với nguồn lực dự án.

### Người kiểm tra
Phạm Lê Bảo Ngọc.


# AI Usage Log – BTLMS2

## 1. Công cụ AI đã dùng

| Công cụ | Dùng cho |
|---|---|
| ChatGPT | Lập kế hoạch triển khai (Bước 1); kiểm tra và sửa lỗi responsive (Bước 7) |
| Claude | Kiểm tra cấu trúc dự án (Bước 2); Đặc tả giao diện (Bước 3); header, footer, banner, trang chủ (Bước 4); Trang danh sách sản phẩm (Bước 5); Trang chi tiết sản phẩm, trang giới thiệu và trang nghệ sĩ (Bước 6.1, 6.2), 6.3; Kiểm tra responsive trên nhiều thiết bị (Bước 7); Rà soát hover/focus (Bước 8); Báo cáo kiểm thử (Bước 9) |
| Gemini | Giao diện trang danh sách nghệ sĩ (Bước 6.3) |
| GitHub Copilot (VS Code) | Sửa lỗi carousel ở Hero banner trang chủ |

## 2. AI hỗ trợ từng bước

| Bước | Nội dung | Công cụ | Kết quả nhóm sử dụng |
|---|---|---|---|
| 1 | Kế hoạch triển khai giao diện | ChatGPT | Dựa vào gợi ý và thế mạnh thành viên để lập bảng kế hoạch, bảng phân công |
| 2 | Kiểm tra cấu trúc repository, quy ước đặt tên file/class, đường dẫn tương đối, lỗi khi tích hợp | Claude | Điều chỉnh cấu trúc thư mục, thêm thư mục `docs`, thống nhất quy ước đặt tên |
| 3 | Đặc tả giao diện 5 trang: thành phần dùng chung, bảng màu, kiểu chữ, điều hướng (chưa viết mã) | Claude | Dùng làm bộ quy chuẩn giao diện chung |
| 4 | Header, footer, banner, trang chủ | Claude | Nhóm yêu cầu chỉnh lại theo quy ước đặt tên và giữ nguyên `chuanHeader.css` |
| 5 | Trang danh sách sản phẩm (page header, bộ lọc, lưới sản phẩm, banner) | Claude | Dùng và chỉnh theo bố cục của nhóm |
| 6.1 | Trang chi tiết sản phẩm | AI (chưa ghi rõ công cụ) | Dùng, kèm gallery ảnh bằng CSS thuần |
| 6.2 | Trang giới thiệu (hero, câu chuyện, giá trị, nghệ sĩ, kết nối) | Claude | Dùng và chỉnh theo bộ nhận diện |
| 6.3 | Trang danh sách nghệ sĩ, ô tìm kiếm | Gemini | Dùng, chỉnh ảnh nghệ sĩ bằng `object-fit` và `object-position` |
| 7 | Phát hiện và sửa lỗi responsive (header, hero, lưới, footer, ảnh) | ChatGPT | Áp dụng bằng media queries, Grid, Flexbox |
| 8 | Rà soát hiệu ứng hover/focus trong các file CSS | Claude | Lập bảng liệt kê hiệu ứng theo từng thành phần |
| 9 | Báo cáo kiểm thử | Claude | Lập bảng liệt kê theo từng thành phần |
## 3. Đánh giá nội dung AI tạo ra (theo thành viên)

| Thành viên | Đề xuất của AI | Cách kiểm tra | Kết quả và bài học |
|---|---|---|---|
| Ánh Hằng | Claude đề xuất carousel Hero banner bằng CSS thuần (dải 500%, `@keyframes`, chấm chỉ báo trang trí) | Chép vào `index.html`, `home.css`, chạy Live Preview, rê chuột và bấm chấm chỉ báo | Chạy sai: `<h1>` và nút trượt theo ảnh, chấm chỉ báo không khớp. Dùng Copilot sửa nhiều lần cho đến khi chạy ổn. Bài học: AI nghe hợp lý vẫn phải kiểm thử, cách phức tạp chưa chắc tốt, nên đối chiếu bằng công cụ thứ hai |
| Phương Vy | `object-fit: cover` kết hợp `object-position` cho ảnh nghệ sĩ bị lệch khung | Live Preview, thử đổi kích thước cửa sổ | Ảnh vừa khung, giữ tỉ lệ, các thẻ đồng nhất. Bài học: cần thử với nhiều ảnh khác tỉ lệ, kiểm tra trên trình duyệt trước khi áp dụng |
| Bảo Ngọc | Gallery ảnh sản phẩm bằng radio + `:checked` + `nth-of-type`, không dùng JavaScript | Live Preview, bấm các ảnh nhỏ | Đổi ảnh đúng như kỳ vọng. Bài học: AI là công cụ hỗ trợ, người làm phải tự kiểm tra và chỉnh theo bài của nhóm |
| Muội Nhiên | Đoạn CSS responsive cho trang Artist trên tablet | Đối chiếu với HTML thực tế, mô phỏng tablet bằng Chrome DevTools | Không dùng nguyên văn, chỉnh lại theo cấu trúc trang. Bài học: không dùng hoàn toàn mã AI, cần đánh giá và thử nghiệm |

## 4. Nguyên tắc nhóm áp dụng khi dùng AI

- Luôn đặt ràng buộc trong prompt: không tạo lại toàn bộ dự án, không dùng JavaScript hoặc framework CSS, giữ đúng quy ước và bộ nhận diện.
- Không dán nguyên văn: đọc hiểu, chỉnh theo cấu trúc HTML/CSS thực tế của nhóm.
- Kiểm tra bằng Live Preview, Chrome DevTools và các kích thước màn hình cụ thể.
- Đối chiếu giữa nhiều công cụ AI, ghi lại và giải thích các phần đã thay đổi.
- Nhóm trưởng kiểm tra tính thống nhất giao diện trước khi merge (Ánh Hằng ở giai đoạn 1–2; Vy Huỳnh từ giai đoạn 3). Lưu ý: Minh Nguyệt rời nhóm từ giai đoạn 2 nên quy mô "7 thành viên" ở mục 1 chỉ đúng với giai đoạn đầu, từ giai đoạn 2 nhóm còn 6 thành viên.

## 5. Liên kết cuộc trò chuyện với AI

- Kế hoạch triển khai (ChatGPT): https://chatgpt.com/share/6ae6fbc7-ff44-83ec-bcd7-2b8dce06a5f7
- Trang danh sách sản phẩm (Claude): https://claude.ai/share/34249857-75a0-4449-a234-22be1f8af9f8
- Trang giới thiệu (Claude): https://claude.ai/share/265119a0-036e-437a-ba30-b4577a922c88
- Carousel Hero banner (Claude): https://claude.ai/share/8f63063e-1e64-456a-8732-27c94160ae5e
- Kiểm tra responsive (ChatGPT): https://chatgpt.com/share/6ae7428f-246c-83ec-b949-04ce6c6cead5
- Nhật ký sửa carousel với Copilot: liên kết cũ tới `js/chat.json` đã bị xoá khỏi repository nên không còn truy cập được; nội dung nhật ký của các lần sử dụng vẫn được tổng hợp ở mục 3 bên trên.

---
# AI Usage Log - BTLMS3

## 1. Công cụ AI đã sử dụng

| Công cụ | Dùng cho |
|---|---|
| Claude | Hỗ trợ lập kế hoạch, chuẩn hóa dữ liệu sản phẩm, xây dựng chức năng tìm kiếm - lọc - sắp xếp, tích hợp trang chi tiết sản phẩm và giỏ hàng. |
| ChatGPT | Hỗ trợ tạo hình ảnh merchandise, xây dựng và tích hợp trang chi tiết nghệ sĩ, thiết lập plugin Website Testcase Toolkit, lập kế hoạch kiểm thử và soạn README.md. |
| Website Testcase Toolkit | Plugin được thiết lập thông qua ChatGPT nhằm hỗ trợ xây dựng và tổ chức bộ test case kiểm thử website. |

## 2. AI hỗ trợ từng bước

| Bước | Công việc | Công cụ AI | Nội dung hỗ trợ |
|---|---|---|---|
| Bước 1 | Lập kế hoạch và phân công | Claude | Hỗ trợ xây dựng kế hoạch triển khai, xác định các công việc và phân chia nhiệm vụ. |
| Bước 2 | Chuẩn hóa dữ liệu và hiển thị danh sách sản phẩm | Claude | Hỗ trợ tổ chức dữ liệu sản phẩm tập trung, xây dựng cấu trúc dữ liệu và cách hiển thị danh sách sản phẩm. |
| Bước 3 - Mục 3.2 | Tìm kiếm, lọc và sắp xếp sản phẩm | Claude | Hỗ trợ xây dựng logic tìm kiếm, lọc theo nghệ sĩ, danh mục, khoảng giá và sắp xếp sản phẩm. |
| Bước 4 - Mục 4.1 | Tích hợp trang chi tiết sản phẩm | Claude | Hỗ trợ xác định sản phẩm theo ID trên URL và tích hợp dữ liệu vào giao diện chi tiết sản phẩm. |
| Bước 4 - Mục 4.2 | Tạo hình ảnh merchandise cho Kairo, Rhea và Mira | ChatGPT | Hỗ trợ xây dựng hình ảnh merchandise cho ba nghệ sĩ, với 11 loại sản phẩm mỗi nghệ sĩ. |
| Bước 5 | Xây dựng giỏ hàng | Claude | Hỗ trợ xây dựng chức năng thêm, cập nhật, xóa sản phẩm, tính tổng tiền và lưu trữ giỏ hàng bằng localStorage. |
| Bước 5 | Hoàn thiện chức năng giỏ hàng | Claude | Hỗ trợ kiểm tra, điều chỉnh và hoàn thiện các chức năng liên quan đến giỏ hàng. |
| Bước 6 | Xây dựng trang chi tiết nghệ sĩ | ChatGPT | Hỗ trợ xây dựng nội dung và giao diện trang chi tiết nghệ sĩ. |
| Bước 6 | Tích hợp trang chi tiết nghệ sĩ | ChatGPT | Hỗ trợ tích hợp dữ liệu, điều hướng và các thành phần chức năng của trang chi tiết nghệ sĩ. |
| Bước 7 | Cài đặt plugin Website Testcase Toolkit | ChatGPT | Hỗ trợ thiết lập plugin phục vụ quá trình xây dựng và kiểm thử website. |
| Bước 7 | Xây dựng kế hoạch và bộ test case | ChatGPT và Website Testcase Toolkit | Hỗ trợ phân tích yêu cầu, xây dựng kế hoạch kiểm thử và đề xuất các trường hợp kiểm thử chức năng. |
| Bước 8 - Mục 8.1 | Soạn README.md | ChatGPT | Hỗ trợ soạn thảo tài liệu README.md, trình bày thông tin và hướng dẫn sử dụng dự án. |

## 3. Đánh giá nội dung AI tạo ra 

| Thành viên | Cách kiểm tra và xác nhận code do AI đề xuất |
|---|---|
| Phương Vy | Đọc và đối chiếu mã AI với cấu trúc HTML/CSS hiện tại để kiểm tra tính tương thích. Sau đó, chạy thử bằng Live Preview hoặc trình duyệt, quan sát kết quả ở nhiều trường hợp và điều chỉnh mã trước khi sử dụng. |
| Bảo Ngọc | Kiểm tra mã AI có phù hợp với cấu trúc HTML/CSS hiện có hay không. Tiếp theo, chạy thử bằng Live Preview hoặc trình duyệt, quan sát kết quả thực tế và điều chỉnh những phần chưa phù hợp trước khi tích hợp. |
| Mỹ Dung | Không sử dụng ngay toàn bộ mã AI đề xuất mà kiểm tra tính phù hợp với cấu trúc website trước. Sau đó, chạy thử trên trình duyệt, kiểm tra nhiều trường hợp và sử dụng Console trong Developer Tools để phát hiện lỗi. Mã nguồn được điều chỉnh và kiểm tra lại trước khi tích hợp vào dự án chung. |
| Muội Nhiên | Kiểm tra mã theo yêu cầu chức năng và cấu trúc HTML, CSS, JavaScript hiện có; chú ý tránh trùng lặp hàm. Sau khi tích hợp, chạy website bằng Live Server trên Visual Studio Code, kiểm thử cả trường hợp bình thường và ngoại lệ. Đồng thời sử dụng Developer Tools để kiểm tra Console, Local Storage và giao diện, sau đó sửa lỗi và chạy thử lại. |
| Huy | Đọc hiểu và đối chiếu mã AI với yêu cầu trước khi đưa vào website. Đối với phần việc phụ trách, xây dựng 24 test case, thực hiện Manual Testing và sử dụng Chrome DevTools để kiểm tra lỗi JavaScript, tài nguyên và localStorage. Qua kiểm thử TC21, phát hiện lỗi CSS 404 và khai báo trùng CART_STORAGE_KEY. |
| Ánh Hằng | Đọc kỹ mã AI và kiểm tra tính tương thích với cấu trúc website hiện tại, đồng thời xem xét phần giải thích về những thay đổi được đề xuất. Sau đó, chạy thử từng phần trên Live Preview, kiểm tra chức năng ở nhiều trường hợp và sử dụng Console trong Developer Tools để phát hiện, điều chỉnh lỗi kịp thời. |

**Đánh giá chung:** Nhóm không sử dụng trực tiếp toàn bộ mã nguồn do AI đề xuất mà chủ động đọc hiểu, đối chiếu với cấu trúc dự án và chạy thử trên website thực tế. Các thành viên sử dụng Live Preview, Live Server, trình duyệt và Developer Tools để quan sát giao diện, kiểm tra chức năng, Console và Local Storage. Đặc biệt, nhóm có thực hiện kiểm thử thủ công bằng test case để phát hiện lỗi và điều chỉnh trước khi tích hợp mã vào dự án chung. Vì vậy, AI đóng vai trò công cụ hỗ trợ, còn việc xác nhận tính chính xác và quyết định sử dụng mã thuộc trách nhiệm của các thành viên.

## 4. Nguyên tắc nhóm áp dụng khi dùng AI

- Sử dụng AI như công cụ hỗ trợ tham khảo, không phụ thuộc hoàn toàn vào kết quả do AI tạo ra.
- Đối chiếu mã nguồn được đề xuất với cấu trúc HTML, CSS, JavaScript và dữ liệu hiện có của dự án.
- Không tự ý thay đổi các thành phần dùng chung hoặc cấu trúc mã nguồn khi chưa đánh giá ảnh hưởng đến những trang khác.
- Chủ động chạy thử, kiểm tra chức năng và xử lý lỗi trước khi tích hợp vào mã nguồn chung.
- Kiểm tra lại các chức năng liên quan sau khi chỉnh sửa để hạn chế phát sinh lỗi mới.
- Các thành viên chịu trách nhiệm về nội dung, mã nguồn và kết quả cuối cùng được đưa vào sản phẩm.

## 5. Liên kết cuộc trò chuyện với AI

| STT | Bước | Nội dung | Công cụ | Liên kết |
|---:|---|---|---|---|
| 1 | Bước 1 | Lập kế hoạch và phân công | Claude | https://claude.ai/share/9013b2ea-f4dd-4e7b-a5e4-c29704ffc801 |
| 2 | Bước 2 | Chuẩn hóa dữ liệu và hiển thị danh sách sản phẩm | Claude | https://claude.ai/share/fc9b8729-034b-4c99-b6d2-f6c0076b0dd9 |
| 3 | Bước 3 - Mục 3.2 | Tìm kiếm, lọc và sắp xếp sản phẩm | Claude | https://claude.ai/share/bbf3e385-45d9-4fed-8f83-47ecac408da3 |
| 4 | Bước 4 - Mục 4.1 | Tích hợp trang chi tiết sản phẩm | Claude | https://claude.ai/share/472bb051-0b0a-48ed-bfc4-2d71df4af37d |
| 5 | Bước 4 - Mục 4.2 | Tạo hình ảnh merchandise cho Kairo, Rhea và Mira | ChatGPT | https://chatgpt.com/s/t_6af17e14227081918fa686b12646b85d |
| 6 | Bước 5 | Xây dựng giỏ hàng | Claude | https://claude.ai/share/beb3972e-d7a3-4688-8c24-e3c0b75b3288 |
| 7 | Bước 5 | Trao đổi bổ sung về chức năng giỏ hàng | Claude | https://claude.ai/share/70565b51-58b5-44c5-acad-9b1bdfdfa821 |
| 8 | Bước 6 | Xây dựng trang chi tiết nghệ sĩ | ChatGPT | https://chatgpt.com/share/6af04187-f8bc-83ec-b007-485c06ed92cb |
| 9 | Bước 6 | Tích hợp trang chi tiết nghệ sĩ | ChatGPT | https://chatgpt.com/s/t_6af17fe6ebb48191855e773910cf5fd3 |
| 10 | Bước 7 | Cài đặt plugin Website Testcase Toolkit | ChatGPT | https://chatgpt.com/share/e/6af19fe4-d2ec-83ec-9a1b-6e3b22a906d2 |
| 11 | Bước 7 | Xây dựng kế hoạch và bộ test case | ChatGPT và Website Testcase Toolkit | https://chatgpt.com/share/6af1a3ae-e3e4-83ec-9e19-cb132f49d4b6 |
| 12 | Bước 8 - Mục 8.1 | Soạn README.md | ChatGPT | https://chatgpt.com/share/6af23bd8-59bc-83ec-81d9-f3bd9040e902 |

## 6. Thông tin website và Google Analytics

- **Link website (bản cuối):** https://owniverse.vercel.app (frontend deploy Vercel; backend API tại https://owniverse-api.onrender.com). Địa chỉ GitHub Pages ở bản cũ không còn là kênh deploy chính.
- **Google Tag Manager gắn trong mã nguồn:** `GTM-TRLFPG5W` (đoạn `gtm.js` ở đầu các trang chính như `index.html`, `about.html`, `products.html`...). Mã Google Analytics `G-LKBR0QNT2E` và mã luồng dữ liệu `16305179184` ghi ở bản cũ không còn xuất hiện trực tiếp trong mã nguồn hiện tại.
### Người kiểm tra
Nguyễn Thị Ánh Hằng

---

## 7. Ghi nhận bổ sung giai đoạn hoàn thiện (sau BTLMS1–BTLMS3)

Các nhật ký 1–3 ở trên chủ yếu bao phủ giai đoạn phân tích, giao diện và tích hợp frontend ban đầu. Ở giai đoạn hoàn thiện (backend PostgreSQL, xác thực OTP, thanh toán SePay, vận chuyển GHN, cộng đồng/thông báo, quản lý tin tức, dashboard Admin và triển khai Vercel/Render), nhóm tiếp tục dùng AI (GitHub Copilot trong VS Code và các công cụ ChatGPT/Claude nêu ở các mục trước) để hỗ trợ tra cứu lỗi, rà soát code và đối chiếu tài liệu với mã nguồn.

- **Mục đích:** hỗ trợ tích hợp các luồng backend ở trên, xử lý lỗi khi kiểm thử và cập nhật tài liệu dự án theo kết quả cuối cùng.
- **Cách kiểm tra:** mọi đề xuất đều được đọc lại, đối chiếu với cấu trúc thật (`Program.cs`, `js/auth/auth.js`, file SQL) và chạy thử trên trình duyệt/database kiểm thử trước khi tích hợp; nội dung số liệu trong tài liệu (route, bảng, trạng thái chức năng) được kiểm chứng lại bằng tìm kiếm trong mã nguồn thay vì chép nguyên văn từ AI.
- **Quyết định của nhóm:** AI chỉ đóng vai trò hỗ trợ; thành viên phụ trách từng phần tự chịu trách nhiệm kiểm thử và nghiệm thu, các chức năng chưa triển khai (pre-order, dashboard đối tác nghệ sĩ F27–F29, API đánh giá...) được ghi rõ là giới hạn thay vì mô tả như đã hoàn thành.
- **Thay đổi nhân sự:** Minh Nguyệt rời nhóm từ giai đoạn 2 (nhóm còn 6 thành viên; phần UI/UX do Vy Huỳnh tiếp nhận). Lead nhóm chuyển từ Ánh Hằng (giai đoạn 1–2) sang Vy Huỳnh từ giai đoạn 3 — người kiểm tra ở giai đoạn hoàn thiện này là lead mới.
- **Người kiểm tra:** Huỳnh Ngọc Phương Vy.
