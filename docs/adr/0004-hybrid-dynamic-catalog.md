# 0004. Catalog động theo mô hình lai (cột + JSONB có schema)

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Hệ thống phải lưu nhiều loại mặt hàng với thuộc tính khác nhau (đồ uống có size/đường, thời trang có màu/cỡ, thuốc có hạn dùng...). Quản lý cần thêm loại và thuộc tính mà không cần deploy. Báo cáo vẫn phải nhanh.

## Các lựa chọn đã cân nhắc

1. **Cột cố định cho mọi thuộc tính**: nhanh và chặt, nhưng phải sửa schema mỗi khi thêm thuộc tính.
2. **EAV thuần (mỗi thuộc tính một dòng)**: linh hoạt tối đa, nhưng truy vấn và báo cáo chậm, khó ràng buộc.
3. **Lai: cột lõi + `attributes jsonb` có định nghĩa và JSON Schema**: linh hoạt vừa đủ, báo cáo trên cột thật.

## Quyết định

Chọn **mô hình lai**. Trường lõi là cột. Thuộc tính mở rộng nằm trong `attributes jsonb`, được khai báo ở `attribute_definitions` và kiểm tra bằng JSON Schema (Ajv) ở BE. Trường cần thống kê thường xuyên được đưa ra cột hoặc bảng tóm tắt. FE sinh form từ định nghĩa.

## Hệ quả

- **Tích cực**: thêm loại mặt hàng và thuộc tính bằng dữ liệu, không đổi schema.
- **Tiêu cực / đánh đổi**: JSONB khó tối ưu cho báo cáo, cần kỷ luật validate, cần xử lý dữ liệu cũ khi đổi định nghĩa.
- **Việc cần làm tiếp**: GIN index khi cần lọc, quy trình `deprecated` thay vì xóa, test cho validate schema.
