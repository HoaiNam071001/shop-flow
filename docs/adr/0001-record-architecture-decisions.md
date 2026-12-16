# 0001. Ghi lại quyết định kiến trúc bằng ADR

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

ShopFlow vừa là sản phẩm vừa là dự án học tập, có nhiều quyết định kỹ thuật (kiến trúc, dữ liệu, bảo mật). Nếu không ghi lại, vài tháng sau sẽ khó nhớ vì sao chọn như vậy, và AI trợ lý cũng không có ngữ cảnh.

## Các lựa chọn đã cân nhắc

1. **Không ghi chép**: nhanh, nhưng mất ngữ cảnh.
2. **Ghi trong wiki/Notion**: dễ sửa, tách khỏi code, dễ lệch.
3. **ADR trong repo**: gắn với code, có lịch sử git, đi theo PR.

## Quyết định

Dùng ADR trong `docs/adr/`, theo mẫu của engineering-standards. Mỗi quyết định kiến trúc quan trọng một file, đánh số tăng dần.

## Hệ quả

- **Tích cực**: có lịch sử lý do, AI và người mới đọc nhanh, PR đổi kiến trúc phải kèm ADR.
- **Tiêu cực / đánh đổi**: tốn thêm một ít thời gian viết.
- **Việc cần làm tiếp**: nhắc ADR trong PR template và Definition of Done.
