# Yêu cầu giao diện của chủ website

## Nhật ký bắt buộc cho mỗi lần sửa

- Trước khi sửa, đọc `CHANGELOG.md` để nắm lịch sử liên quan.
- Mỗi lần sửa code, cấu hình hoặc tài liệu đều phải cập nhật cùng file `CHANGELOG.md` trong repo, đưa mục mới lên đầu và giữ nguyên các mục lịch sử. Không tạo một file log mới cho mỗi lần.
- Ghi ngày theo giờ Việt Nam, lý do, thay đổi chính, file/khu vực liên quan, kiểm tra đã chạy (và kết quả hoặc giới hạn), ảnh hưởng đến database. Chỉ ghi điều đã xác minh; không đưa thông tin bí mật hoặc dữ liệu khách hàng vào log.
- Cập nhật log trong cùng commit với thay đổi. Sửa nhiều bước trong cùng một yêu cầu thì cập nhật mục tương ứng để phản ánh kết quả cuối.

## Chỉnh sửa giao diện

Khi thêm hoặc sửa phần giao diện theo yêu cầu, đồng thời cung cấp khả năng chỉnh nội dung và kiểu hiển thị trong admin. Tận dụng bộ chỉnh có sẵn; cho sửa chữ, font, cỡ chữ máy tính/điện thoại, màu, độ đậm, căn chữ và các thuộc tính khung phù hợp. Có xem trước và lưu vào cấu hình; trang thật phải đọc cấu hình đó. Không cố định nội dung người quản trị cần thay đổi.

## Lệnh nhận việc `$agy`

Khi chủ website nhắn `$agy <nội dung việc>` trong khung chat:

- Thực hiện thẳng trọn gói không cần hỏi duyệt kế hoạch trước (chỉ hỏi lại nếu yêu cầu quá mơ hồ hoặc có rủi ro phá hủy dữ liệu không thể suy luận).
- Đọc `CHANGELOG.md` để nắm lịch sử liên quan, tạo nhánh Git mới, sửa code/tài liệu (nếu sửa giao diện thì đảm bảo chỉnh được trong admin theo mục trên), chạy các kiểm tra phù hợp và cập nhật `CHANGELOG.md` trong cùng commit.
- Sau khi kiểm tra đạt, commit trên nhánh mới, push lên GitHub và mở Pull Request kèm tóm tắt thay đổi và kết quả kiểm tra.

