# 0005. Tồn kho, điểm, ví dùng sổ cái bất biến

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Tồn kho, điểm thưởng và ví đều là số dư thay đổi liên tục, bị tác động bởi nhiều luồng đồng thời (bán, hủy, hoàn, nhập, kiểm kê, điều chỉnh). Cần truy vết, đối soát và không mất dữ liệu khi lỗi.

## Các lựa chọn đã cân nhắc

1. **Một cột số dư, cập nhật trực tiếp**: đơn giản, nhưng khó truy vết, dễ sai khi đồng thời.
2. **Sổ cái bất biến, số dư là tổng**: truy vết đầy đủ, sửa sai bằng dòng điều chỉnh, truy vấn tổng chậm hơn.
3. **Event sourcing đầy đủ**: mạnh nhưng phức tạp hơn nhiều so với nhu cầu.

## Quyết định

Chọn **sổ cái bất biến** (`stock_movements`, `points_ledger`, `wallet_transactions`). Số dư là tổng các dòng; có bảng tóm tắt (`stock_balances`) do worker cập nhật và được kiểm tra lại với sổ cái. Dòng sổ cái không sửa hay xóa. Mọi dòng có lý do, tham chiếu đơn/phiếu, chi nhánh.

## Hệ quả

- **Tích cực**: truy vết, đối soát, hoàn tác bằng dòng đảo, dễ audit.
- **Tiêu cực / đánh đổi**: cần bảng tóm tắt để đọc nhanh, cần xử lý đồng thời (khóa dòng/ràng buộc) khi trừ.
- **Việc cần làm tiếp**: job đối soát định kỳ giữa tóm tắt và sổ cái, test đồng thời cho trừ kho.
