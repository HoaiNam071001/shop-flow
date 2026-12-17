# 0008. Phiên đăng nhập: access JWT ngắn hạn, refresh token xoay vòng lưu băm

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-17
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Nhân viên dùng POS/KDS trên tablet cả ca, cần ở lại đăng nhập qua nhiều lần tải lại trang. Khi mất thiết bị hoặc đổi role phải có hiệu lực ngay. Token bị đánh cắp phải phát hiện được. Chi tiết triển khai: [14-auth.md](../14-auth.md).

## Các lựa chọn đã cân nhắc

1. **Session phía server (Redis), cookie session**: thu hồi tức thì, nhưng mọi request đều đọc Redis và khó dùng chung cho app mobile.
2. **JWT dài hạn một token**: đơn giản, nhưng không thu hồi được và đánh cắp là mất cả hạn.
3. **Access JWT ngắn hạn + refresh token xoay vòng, lưu băm trong PostgreSQL**: thu hồi được, phát hiện dùng lại token, dùng chung cho web và mobile.

## Quyết định

Chọn **(3)**.

- Access token JWT HS256, 15 phút, **không chứa quyền**. Quyền đọc lại từ DB mỗi request, nên đổi role hoặc khóa tài khoản có hiệu lực ngay mà không cần Redis.
- Refresh token ngẫu nhiên, DB chỉ lưu SHA-256. Mỗi lần dùng là xoay vòng trong cùng `family_id`. Dùng lại token đã thu hồi thu hồi cả chuỗi và ghi audit.
- Web: access token trong bộ nhớ, refresh token trong `localStorage`.

## Hệ quả

- **Tích cực**: thu hồi và đổi quyền tức thì; lộ DB không lộ token dùng được; phát hiện đánh cắp; cùng một API cho web và mobile.
- **Tiêu cực / đánh đổi**:
  - Mỗi request tốn một truy vấn nạp quyền. Chấp nhận ở quy mô một chủ nhiều chi nhánh; nếu thành điểm nghẽn thì thêm cache Redis có hủy khi đổi role (đúng ý [03-architecture.md](../03-architecture.md)).
  - **Lệch so với kế hoạch ban đầu** ("cookie `httpOnly` cho refresh"): web hiện lưu refresh token ở `localStorage`, nên mã XSS trên trang đọc được token. Giảm nhẹ: không render HTML không tin cậy, access token ngắn hạn, phát hiện dùng lại.
  - Token dùng một lần nên hai tab dùng chung một phiên có thể giẫm lên nhau. Đã giảm bằng Web Locks phía web và cửa sổ ân hạn 30 giây phía API (xem [14-auth.md](../14-auth.md)); còn lại: trong cửa sổ đó chuỗi có thể có hai token còn dùng được.
- **Việc cần làm tiếp**:
  - Chuyển refresh token sang cookie `httpOnly; Secure; SameSite` (cần đổi API: đặt/đọc cookie, CSRF cho `/auth/refresh`) trước khi triển khai production.
  - Giới hạn đăng nhập sai theo email và IP.
  - Thêm Content-Security-Policy.
