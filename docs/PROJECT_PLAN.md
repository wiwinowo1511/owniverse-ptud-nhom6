# Project Plan

## 1. Thành viên và vai trò
Nhóm ban đầu gồm 7 thành viên ở giai đoạn 1. **Minh Nguyệt (UI/UX Designer) đã rời nhóm từ giai đoạn 2**, nên từ giai đoạn 2 nhóm còn 6 thành viên:
- **Ánh Hằng** – Trưởng nhóm giai đoạn 1–2 / BA (Quản lý tiến độ, yêu cầu, GitHub Issues và điều phối nhóm trong giai đoạn 1–2).
- **Vy Huỳnh** – Lead nhóm từ giai đoạn 3; Frontend Developer (FE Lead - Logic & API). Từ giai đoạn 2, Vy Huỳnh tiếp nhận thêm phần thiết kế/kiểm tra UI-UX vốn do Minh Nguyệt phụ trách.
- **Mỹ Dung** – Frontend Developer (FE UI/CSS & Responsive).
- **Muội Nhiên** – Backend Developer (BE - API & Database).
- **Bảo Ngọc** – Backend Developer (BE - Auth & Order Logic).
- **Phạm Huy** – Kiểm thử & Quản lý Tài liệu (QA/Tester & Technical Writer).

## 2. Ma trận phân công trách nhiệm (RASCI)
*(R: Thực hiện, A: Chịu trách nhiệm chính, S: Hỗ trợ, C: Tham vấn, I: Nhận thông tin)*

> **Thay đổi nhân sự:** Minh Nguyệt rời nhóm từ giai đoạn 2 nên không còn trong ma trận từ giai đoạn 2. Phần UI/UX ở đầu việc 6 được chuyển cho Vy Huỳnh (FE Lead) tiếp nhận từ giai đoạn 2. Vai trò lead nhóm được bàn giao từ Ánh Hằng (giai đoạn 1–2) sang Vy Huỳnh từ giai đoạn 3, thể hiện ở đầu việc 1.

| Đầu việc | Ánh Hằng (Lead GĐ1–2 / BA) | Vy Huỳnh (Lead từ GĐ3, FE Lead Logic) | Mỹ Dung FE Dev (UI/CSS) | Muội Nhiên BE Dev (Data/API) | Bảo Ngọc BE Dev (Auth/Order) | Phạm Huy QA / Tech Writer |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. Lên ý tưởng chính, quản lý tiến độ làm việc, phân công việc, xác định yêu cầu nghiệp vụ và điều phối nhóm | **R/A** (GĐ1–2) | C (GĐ1–2); **R/A** điều phối (từ GĐ3) | C | C | C | C |
| 2. Thiết kế Cơ sở dữ liệu và viết API quản lý sản phẩm, danh mục | C | I | I | **R/A** | S | I |
| 3. Xây dựng API Đăng ký/Đăng nhập, phân quyền và xử lý luồng đặt hàng backend. | C | I | I | S | **R/A** | I |
| 4. Dựng khung HTML/JS, xử lý logic giỏ hàng, bộ lọc sản phẩm và tinh chỉnh lại code theo góp ý UI. | S/C | **R/A** | S | I | I | I |
| 5. Code CSS giao diện nhanh, tối ưu Responsive (Mobile/Tablet) và điều chỉnh styling sau khi chạy demo. | S/C | S | **R/A** | I | I | I |
| 6. Dùng Figma để kiểm tra/vẽ lại giao diện dựa trên bản code chạy thử, đề xuất chỉnh sửa UI/UX. | C | **R/A** (tiếp nhận từ GĐ2) | C | I | I | S |
| 7. Chạy thử nghiệm hệ thống, lập test case và tổng hợp các file tài liệu GitHub. | C | S | S | C | C | **R/A** |

## 3. Các giai đoạn thực hiện 
- **Giai đoạn 1 (Tuần 1-2):** Khảo sát, xác định yêu cầu, phân tích đối thủ và chạy Prompt AI.
- **Giai đoạn 2 (Tuần 3):** Xây dựng Frontend (Giao diện, giỏ hàng, bộ lọc).
- **Giai đoạn 3 (Tuần 4-5):** Thiết kế Cơ sở dữ liệu (Database) và Wireframe giao diện (UI/UX), tích hợp Google Analytics
- **Giai đoạn 4 (Tuần 6-7):** Phát triển Backend và tích hợp thanh toán.
- **Giai đoạn 5 (Tuần 8):** Kiểm thử, sửa lỗi và hoàn thiện báo cáo.

## 4. Rủi ro và phương án giảm thiểu
- **Rủi ro 1:** Logic Pre-order (đặt cọc, theo dõi trạng thái) phức tạp, dễ gây lỗi tính toán hoặc lỗi giỏ hàng. 
  -> *Giải pháp:* Bảo Ngọc (BE Auth/Order) và Muội Nhiên (BE Data) cần thống nhất kỹ CSDL trước khi code. Vy Huỳnh (FE) test kỹ luồng giỏ hàng.
- **Rủi ro 2:** Thành viên trễ deadline ảnh hưởng tiến độ chung.
  -> *Giải pháp:* Lead nhóm quản lý tiến độ qua GitHub Issues, nhắc nhở chéo trong nhóm chat (Ánh Hằng ở giai đoạn 1–2; Vy Huỳnh từ giai đoạn 3).
- **Rủi ro 3:** Rủi ro pháp lý về hình ảnh nghệ sĩ và bản quyền merch.
  -> *Giải pháp:* Sử dụng hình ảnh nghệ sĩ giả định (ảnh AI tạo) trong suốt quá trình làm đồ án để tránh vi phạm bản quyền.
- **Rủi ro 4:** Lỗi bảo mật trong quá trình làm.
  -> *Giải pháp:* Tham khảo ý kiến AI, thực hiện validate dữ liệu đầu vào và phân quyền chặt chẽ.

## 5. Kết quả cuối cùng (cập nhật sau triển khai)

Phần trên là kế hoạch lập lúc bắt đầu dự án. Kết quả thực tế đối chiếu đến bản cuối:

- **Phân công:** Từ giai đoạn 2 nhóm còn 6 thành viên (Ánh Hằng, Mỹ Dung, Muội Nhiên, Bảo Ngọc, Vy Huỳnh và Quang Huy/Phạm Huy) sau khi Minh Nguyệt rời nhóm — cô chỉ tham gia giai đoạn 1, trong đó có khảo sát đối thủ (`docs/competitor-analysis.md`); phần UI/UX được Vy Huỳnh tiếp nhận từ giai đoạn 2. Lead nhóm chuyển từ Ánh Hằng (giai đoạn 1–2) sang Vy Huỳnh từ giai đoạn 3. Ma trận RASCI ở mục 2 đã được sửa theo thay đổi nhân sự này.
- **Giai đoạn 1–2:** Đã hoàn thành khảo sát, `REQUIREMENTS.md`, phân tích đối thủ và quy chuẩn giao diện (`docs/chuan-giao-dien.md`, `docs/ui-design.md`).
- **Giai đoạn 3:** Frontend hoàn thành với 35 trang HTML; Google Tag Manager (`GTM-TRLFPG5W`) được gắn trên một số trang chính thay cho mã Google Analytics dự kiến ban đầu (xem ghi chú cập nhật trong `docs/AI_USAGE_LOG.md`).
- **Giai đoạn 4:** Backend ASP.NET Core (.NET 10) + PostgreSQL hoàn thành và tích hợp frontend; thanh toán COD + SePay và vận chuyển GHN đã tích hợp ở mức code (GHN bật/tắt bằng cấu hình). Pre-order/đặt cọc không đưa vào bản cuối.
- **Giai đoạn 5:** Đã kiểm thử tích hợp, triển khai frontend lên Vercel, backend lên Render bằng Docker và database Neon; các chức năng phát sinh ngoài kế hoạch ban đầu gồm cộng đồng/thông báo, quản lý tin tức, yêu thích, hoá đơn PDF và hỗ trợ qua form liên hệ.
- **Chưa hoàn thành so với kế hoạch/đặc tả:** vai trò Staff và cổng Collaborator theo phạm vi (F21/F27–F29), lịch mở bán (F19), bộ lọc đủ 05 nhóm thuộc tính (F04) và API đánh giá sản phẩm (F12) — chi tiết ở mục 7 của `docs/REQUIREMENTS.md`.
