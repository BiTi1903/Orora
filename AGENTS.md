# Yêu cầu giao diện của chủ website

## Nhật ký bắt buộc cho mỗi lần sửa

- Nhật ký `CHANGELOG.md` chỉ giữ ngoài git: file nằm trong `.gitignore`, không commit, không đưa lên GitHub. Chủ website giữ bản chính.
- Trước khi sửa, đọc `CHANGELOG.md` nếu có trên máy (chủ website có thể gửi kèm) để nắm lịch sử liên quan.
- Mỗi lần sửa code, cấu hình hoặc tài liệu đều ghi một mục mới lên đầu `CHANGELOG.md` trên máy và giữ nguyên các mục cũ. Nếu chưa có file thì tạo mới. Không tạo một file log riêng cho mỗi lần.
- Ghi ngày theo giờ Việt Nam, lý do, thay đổi chính, file/khu vực liên quan, kiểm tra đã chạy (và kết quả hoặc giới hạn), ảnh hưởng đến database. Chỉ ghi điều đã xác minh; không đưa thông tin bí mật hoặc dữ liệu khách hàng vào log.
- Xong việc thì gửi file `CHANGELOG.md` (hoặc mục mới) cho chủ website. Sửa nhiều bước trong cùng một yêu cầu thì cập nhật mục tương ứng để phản ánh kết quả cuối.

## Chỉnh sửa giao diện

Khi thêm hoặc sửa phần giao diện theo yêu cầu, đồng thời cung cấp khả năng chỉnh nội dung và kiểu hiển thị trong admin. Tận dụng bộ chỉnh có sẵn; cho sửa chữ, font, cỡ chữ máy tính/điện thoại, màu, độ đậm, căn chữ và các thuộc tính khung phù hợp. Có xem trước và lưu vào cấu hình; trang thật phải đọc cấu hình đó. Không cố định nội dung người quản trị cần thay đổi.
