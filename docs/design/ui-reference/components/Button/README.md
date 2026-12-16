# Button

Nút thực hiện hành động. Mỗi màn hình chỉ có **một** nút `primary` cho việc chính (Thanh toán, Lưu).

- `variant`: `primary` (màu nhấn), `secondary` (mặc định, viền), `tinted` (nền chàm nhạt, hành động phụ nổi bật), `warning` (gửi bếp, việc cần chú ý), `danger` (xóa, hủy), `ghost` (trong thanh công cụ, bảng).
- `size`: `sm` 26px (bảng dày), `md` 32px (quản trị), `lg` 40px (form trên tablet), `xl` 52px (nút chính POS, KDS, trang QR).
- `icon`, `iconRight`: tên biểu tượng trong `Icon`. `loading` khóa nút và hiện vòng quay. `block` giãn hết chiều ngang.
- Nhãn bắt đầu bằng động từ, viết hoa chữ đầu: "Thêm món", "Gửi bếp".
- Hành động không hoàn tác được (hủy món, hoàn tiền) dùng `danger` và luôn qua `Modal` xác nhận.
