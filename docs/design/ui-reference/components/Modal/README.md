# Modal

Hộp thoại giữa màn hình cho việc cần tập trung hoặc xác nhận: hủy món, hoàn tiền, chọn tùy chọn món, duyệt bằng PIN.

- Tiêu đề là câu hỏi hoặc hành động ("Hủy món đã gửi bếp?"). `description` cho ngữ cảnh ngắn.
- `footer`: nút phụ bên trái, nút chính bên phải; hành động phá hủy dùng `danger`.
- Đóng bằng Esc, nút X hoặc bấm ra nền. Focus chuyển vào hộp thoại khi mở.
- `size="lg"` (640px) cho chọn món chi tiết. Nội dung dài thì dùng `Sheet`.
