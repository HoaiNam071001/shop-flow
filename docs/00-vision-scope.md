# Tầm nhìn và phạm vi

## 1. Mục tiêu

ShopFlow là nền tảng **bán hàng và quản lý cho cửa hàng bất kỳ**, một chủ nhiều chi nhánh. Cùng một hệ thống phục vụ quán cà phê, tiệm bán lẻ, cửa hàng dịch vụ... bằng cách **cấu hình** thay vì viết lại code.

Dự án có hai mục đích song song:

1. **Sản phẩm dùng được thật** cho cửa hàng nhỏ và chuỗi nhỏ.
2. **Dự án học tập toàn diện** về kỹ thuật FE và BE (xem [09-learning-map.md](09-learning-map.md)).

## 2. Nguyên tắc thiết kế

| Nguyên tắc                      | Ý nghĩa                                                                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Lõi chung, ngành là cấu hình    | Bán hàng, kho, khuyến mãi, loyalty, báo cáo, phân quyền dùng chung. Bàn/bếp, mã vạch, lô/hạn dùng... là module bật tắt theo ngành |
| Dữ liệu động có schema          | Loại mặt hàng, thuộc tính, khuyến mãi, cấu hình, theme là dữ liệu có định nghĩa và được kiểm tra, không viết cứng trong code      |
| Sổ cái cho mọi thứ có số dư     | Tồn kho, điểm thưởng, ví đều là sổ cái bất biến, số dư là tổng các dòng                                                           |
| Chụp lại tại thời điểm bán      | Giá, khuyến mãi, thuế được snapshot vào đơn, sửa cấu hình sau không đổi hóa đơn cũ                                                |
| Chi nhánh là công dân hạng nhất | `branch_id` có mặt từ đầu, phân quyền theo phạm vi chi nhánh                                                                      |
| Đơn giản trước, tách khi đau    | Modular monolith, chưa microservices (xem [ADR-0002](adr/0002-modular-monolith.md))                                               |

## 3. Đối tượng sử dụng

Chủ cửa hàng/chuỗi, quản lý, thu ngân, nhân viên kho, nhân viên chế biến (bếp/pha chế), khách hàng cuối (gọi món QR, thành viên). Chi tiết role: [01-roles-permissions.md](01-roles-permissions.md).

## 4. Phạm vi

### Trong phạm vi

- Bán hàng tại quầy (POS) và tự phục vụ qua QR.
- Catalog động: nhiều loại mặt hàng, biến thể, kích thước, tùy chọn, nguyên liệu, định mức.
- Kho theo chi nhánh, nhập xuất, kiểm kê, chuyển kho giữa chi nhánh.
- Khuyến mãi theo sản phẩm, danh mục, đợt, thời gian, voucher.
- Khách hàng thân thiết: hạng, điểm, ví.
- Phân quyền theo role và phạm vi chi nhánh.
- Cấu hình và theme động do quản lý thay đổi.
- Báo cáo doanh thu, lãi gộp, hao hụt, so sánh chi nhánh.
- Realtime (màn hình bếp, thông báo), PWA có chế độ offline.
- App mobile native cho chủ/quản lý: dashboard, duyệt yêu cầu, cảnh báo push ([10-owner-app.md](10-owner-app.md)).

### Ngoài phạm vi (non-goals)

- Microservices, microfrontend.
- GraphQL ở MVP.
- Multi-tenant nhiều chủ độc lập (chỉ một tổ chức nhiều chi nhánh). Vẫn giữ `organization_id` để mở rộng sau.
- Kế toán đầy đủ (sổ sách, thuế phức tạp). Chỉ xuất dữ liệu cho phần mềm kế toán.
- Ứng dụng native cho khách và nhân viên bán hàng (dùng PWA). Chỉ có app native cho chủ/quản lý ([10-owner-app.md](10-owner-app.md)).
- Tích hợp phần cứng chuyên dụng ở MVP (máy in nhiệt tiêu chuẩn thì có, cân điện tử, máy quét thẻ thì sau).

## 5. Tên dự án

**ShopFlow**: dòng chảy từ bán hàng, kho đến báo cáo. Tên trung tính, không gắn ngành.

## 6. Tiêu chí thành công

| Tiêu chí            | Chỉ số                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Dùng được thật      | Một cửa hàng chạy thử trọn một tuần không phải quay lại giấy bút                                                         |
| Thao tác nhanh      | Một đơn tại quầy hoàn tất dưới 30 giây với menu 100 món                                                                  |
| Đúng tiền, đúng kho | Cuối ca số liệu doanh thu và tồn kho khớp thực tế, có sổ cái truy vết                                                    |
| Chất lượng code     | Đạt Definition of Done ([08-engineering-standards.md](08-engineering-standards.md)), CI xanh, test các luồng tiền và kho |
| Học được            | Mỗi giai đoạn có ghi chép kỹ thuật đã học và ADR cho quyết định quan trọng                                               |

## 7. Rủi ro chính

| Rủi ro                               | Giảm thiểu                                                                                                                  |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Quá "động" làm code khó hiểu và chậm | Lai cột cố định + JSONB có schema, cột báo cáo là cột thật ([ADR-0004](adr/0004-hybrid-dynamic-catalog.md))                 |
| Phạm vi quá rộng                     | Chia MVP, V2, V3 rõ ràng ([02-features-roadmap.md](02-features-roadmap.md)), làm xong từng giai đoạn mới sang giai đoạn sau |
| Sai tiền, sai kho                    | Số nguyên cho tiền, sổ cái, test bắt buộc cho luồng tiền và kho                                                             |
| Engine khuyến mãi phức tạp           | Module thuần, unit test dày, thứ tự áp dụng và cộng dồn rõ ràng                                                             |
| Lộ dữ liệu giữa chi nhánh            | Lọc theo phạm vi ở tầng service, kiểm tra IDOR, cân nhắc Row Level Security ([ADR-0006](adr/0006-multi-branch-scoping.md))  |
| Dữ liệu cá nhân khách hàng           | Thu thập có đồng ý, tuân thủ Nghị định 13/2023, cho phép xóa/ẩn danh                                                        |
