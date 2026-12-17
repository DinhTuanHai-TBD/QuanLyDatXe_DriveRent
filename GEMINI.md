# Quy tắc làm việc dự án QuanLyDatXe_DriveRent

## 1. Phân chia ranh giới Backend (BE) và Frontend (FE) — BẮT BUỘC
- **Phạm vi trực tiếp chỉnh sửa**: Chỉ trực tiếp chỉnh sửa mã nguồn trong `backend/`, cấu trúc/dữ liệu **Database (Supabase PostgreSQL)** và **Supabase Storage**.
- **Không tự ý chỉnh sửa Frontend (`frontend/`)**: Tuyệt đối **không tự ý sửa, tạo hoặc xóa file giao diện trong `frontend/`** (component, view, CSS, layout, vị trí/kích thước ảnh trên UI...) trừ khi người dùng yêu cầu trực tiếp bằng lời cho phép sửa code FE.
- **Cách xử lý khi yêu cầu liên quan tới FE**:
  1. Hoàn thiện toàn bộ phần Backend / API / Database / Storage liên quan (nếu có) và kiểm thử xong.
  2. Chỉ **đọc** file trong `frontend/` khi cần kiểm tra hợp đồng API, kiểu dữ liệu hoặc tên file hiện có.
  3. **Viết một Prompt rõ ràng, đầy đủ** (nêu chính xác endpoint, method, JSON request/response, tên file/component liên quan và yêu cầu UI/UX cụ thể) để người dùng chuyển sang bên Frontend thực hiện.

## 2. Quy ước kỹ thuật Backend & Lưu trữ của dự án
- **Chú thích tiếng Việt**: Mọi class, phương thức và khối logic mới hoặc chỉnh sửa trong `backend/` phải có ghi chú rõ chức năng bằng tiếng Việt.
- **Lưu trữ file ảnh trên Supabase Storage**: Ảnh xe và ảnh người dùng tải lên lưu tại **Supabase Storage** (các bucket `vehicles`, `handover`, `general`); Database chỉ lưu Public URL, không lưu Base64 vào DB và không lưu ảnh lâu dài trên ổ đĩa cục bộ của Backend.
- **Dữ liệu thật 100%**: Không chèn dữ liệu ảo (mock data) thay cho dữ liệu thật từ Database.

## 3. Tự động cập nhật lên GitHub sau mỗi lần chỉnh sửa — BẮT BUỘC
- **Đồng bộ GitHub ngay sau khi hoàn tất thay đổi**: Mỗi khi có chỉnh sửa, thêm mới hoặc xóa tệp trong dự án (sau khi đã kiểm tra build/test ổn định nếu có sửa mã nguồn), phải luôn thực hiện cập nhật lên GitHub trước khi kết thúc tác vụ:
  1. Kiểm tra `git status` để chắc chắn chỉ đưa lên các thay đổi hợp lệ (không đưa nhầm tệp tạm hoặc tệp vượt giới hạn 100 MB của GitHub).
  2. `git add` và `git commit` với thông điệp (commit message) rõ ràng, mô tả đúng nội dung thay đổi.
  3. `git push origin main` (hoặc nhánh hiện tại). Nếu phát sinh xung đột với remote, báo rõ cho người dùng biết thay vì tự ý ghi đè.
