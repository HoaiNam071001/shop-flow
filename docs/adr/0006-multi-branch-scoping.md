# 0006. Đa chi nhánh bằng `branch_id`, RBAC theo permission có phạm vi

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Một chủ có nhiều chi nhánh. Menu và khuyến mãi chủ yếu dùng chung, kho/đơn/ca riêng từng chi nhánh, nhân viên thuộc một hoặc nhiều chi nhánh. Cần ngăn rò dữ liệu giữa chi nhánh nhưng vẫn cho chủ xem toàn chuỗi. Sau này có thể mở rộng nhiều chủ.

## Các lựa chọn đã cân nhắc

1. **Một database mỗi chi nhánh**: cô lập mạnh, nhưng báo cáo toàn chuỗi và vận hành phức tạp.
2. **Một database, cột `branch_id` (và `organization_id`)**: đơn giản, báo cáo dễ, cần kỷ luật lọc.
3. **Schema riêng mỗi tenant**: trung gian, chi phí migration cao.

## Quyết định

Chọn **một database, `organization_id` và `branch_id` trên bảng nghiệp vụ**. Phân quyền **RBAC theo permission** (`<resource>.<action>`) với `user_roles(user_id, role_id, branch_id nullable)`. Ngữ cảnh người dùng lấy từ token vào `AsyncLocalStorage`, repository bắt buộc nhận phạm vi. Giai đoạn V2 thêm **Row Level Security** của PostgreSQL làm lớp bảo vệ thứ hai.

## Hệ quả

- **Tích cực**: báo cáo toàn chuỗi dễ, role cấu hình được không cần sửa code, mở rộng nhiều chủ bằng `organization_id`.
- **Tiêu cực / đánh đổi**: quên lọc theo phạm vi gây rò dữ liệu, cần test truy cập chéo chi nhánh và RLS.
- **Việc cần làm tiếp**: test bắt buộc IDOR/chéo chi nhánh trong CI, viết helper repository ép phạm vi.
