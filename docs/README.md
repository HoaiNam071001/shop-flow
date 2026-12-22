# ShopFlow: tài liệu kế hoạch

Nền tảng bán hàng và quản lý cho cửa hàng bất kỳ, một chủ nhiều chi nhánh. Tài liệu này là nguồn sự thật cho kế hoạch, cập nhật cùng PR khi hành vi thay đổi.

| #   | Tài liệu                                                     | Nội dung                                                                                      |
| --- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 00  | [Tầm nhìn và phạm vi](00-vision-scope.md)                    | Mục tiêu, nguyên tắc, phạm vi, rủi ro                                                         |
| 01  | [Role, quyền và use case](01-roles-permissions.md)           | Role, chức năng từng role, ma trận permission, sơ đồ use case                                 |
| 02  | [Tính năng và lộ trình](02-features-roadmap.md)              | Module, MVP/V2/V3, kế hoạch 8 tuần                                                            |
| 03  | [Kiến trúc](03-architecture.md)                              | Stack, monorepo, module backend, đa chi nhánh, realtime, bảo mật                              |
| 04  | [Mô hình dữ liệu](04-data-model.md)                          | Catalog động, giá, kho, đơn, sơ đồ ER, state machine                                          |
| 05  | [Khuyến mãi và loyalty](05-promotions-loyalty.md)            | Rule engine, hạng, điểm, ví                                                                   |
| 06  | [Cấu hình, theme, feature flag](06-config-theme.md)          | Cấu hình động, kế thừa phạm vi, theme tokens                                                  |
| 07  | [Module theo ngành](07-industry-modules.md)                  | Preset ngành, bật tắt module                                                                  |
| 08  | [Áp dụng engineering-standards](08-engineering-standards.md) | Chuẩn code, git, CI/CD, test, DoD, AI                                                         |
| 09  | [Bản đồ học tập](09-learning-map.md)                         | Kỹ thuật FE/BE sẽ học, tham khảo hệ thống khác                                                |
| 10  | [App cho chủ](10-owner-app.md)                               | App mobile native: chức năng, backend cần thêm, kỹ thuật, bảo mật                             |
| 11  | [Chi tiết chức năng theo role](11-role-features-detail.md)   | Từng role làm được gì, quy tắc, permission, luồng duyệt, quyết định phạm vi MVP               |
| 12  | [Danh sách màn hình](12-screens.md)                          | Màn hình theo ứng dụng và role, giai đoạn, ưu tiên wireframe                                  |
| 13  | [Hướng thiết kế](13-design-direction.md)                     | Phong cách gọn theo ghosthand, design tokens sáng/tối, kế hoạch thiết kế                      |
| 14  | [Đăng nhập, phân quyền, audit](14-auth.md)                   | Luồng token, guard, role mặc định, audit log, seed, phía web, việc chưa làm                   |
| 15  | [Catalog động](15-catalog.md)                                | Loại mặt hàng, thuộc tính, danh mục, sản phẩm, biến thể: bảng, API, khác biệt so với kế hoạch |
| 16  | [Bán hàng: bàn và đơn](16-pos.md)                            | Bàn, đơn, vòng đời đơn, VAT theo chi nhánh, khóa lạc quan, API và màn POS                     |
| 17  | [Chi nhánh](17-branches.md)                                  | A50: cột mới, API quản lý chi nhánh, phân quyền, lỗi xung đột, quyết định còn mở              |
| 18  | [Nhân viên và role](18-staff-roles.md)                       | A40, A41: API nhân viên và role, quyền toàn chuỗi, khóa, đặt lại mật khẩu, lỗi xung đột       |
|     | [ADR](adr/README.md)                                         | Các quyết định kiến trúc                                                                      |

## Trạng thái

Trang chỉ đọc [Trạng thái migration](http://localhost:3000/api/v1/dev/migrations) chỉ có ở môi trường `development`. Cổng lấy từ `API_PORT` (mặc định `3000`).

Màn quản trị web A10 **Loại mặt hàng và thuộc tính** đã có tại `#/product-types`.
API, A10 và form sản phẩm A13 hỗ trợ [10 kiểu thuộc tính](15-catalog.md#kiểu-dữ-liệu-thuộc-tính).
API sản phẩm và POS hỗ trợ [phạm vi bán theo chi nhánh](15-catalog.md#phạm-vi-bán-theo-chi-nhánh). Giao diện A12/A13 đã dựng lại theo mock và nối API này.

Form A50 cho phép bật hoặc tắt bước bếp, bước phục vụ và cấu hình quản lý tiền theo ca. Màn Chờ bưng dùng luồng đơn của chi nhánh để xác định đơn có thể phục vụ.

Theo dõi trực quan (mở bằng trình duyệt): [design/plan/index.html](design/plan/index.html).

Đang làm **tuần 1** của [lộ trình](02-features-roadmap.md#3-lộ-trình-8-tuần-cho-mvp). Đã có: monorepo và CI, đăng nhập (JWT + refresh xoay vòng), phân quyền theo permission, audit log chỉ-thêm, seed role mặc định, màn đăng nhập web ([14-auth.md](14-auth.md)). Còn lại của tuần 1: test tích hợp với DB thật trong CI. Tuần 2 (catalog động) gần xong: loại mặt hàng, thuộc tính, danh mục, sản phẩm, biến thể, nhóm tùy chọn, nhóm món thêm, bảng giá theo chi nhánh, lọc theo thuộc tính (GIN), các màn quản trị web và dữ liệu demo có ảnh (`pnpm db:seed:demo`) ([15-catalog.md](15-catalog.md)); còn upload ảnh thật và giao diện phạm vi bán theo chi nhánh. Tuần 3 (POS) xong: bàn, đơn tại chỗ/mang về, gửi bếp theo đợt, vòng đời đơn, VAT theo chi nhánh, chuyển bàn, gộp đơn, tách bill, màn thu ngân web, màn phục vụ "Chờ bưng" và giao diện điện thoại ([16-pos.md](16-pos.md)). Theo [kế hoạch màn hình](design/screen-plan.md): bước 1 (đăng nhập, chọn chi nhánh, khung quản trị) bước 2 (A50 Chi nhánh, [17-branches.md](17-branches.md)) và bước 3 (A41 Role và permission, A40 Nhân viên, [18-staff-roles.md](18-staff-roles.md)) xong; bước 4 (A10) và bước 5 (A11 Danh mục, có kéo thả) xong; bước 6 (A14) đã có nhóm món thêm, trục biến thể còn giao diện cũ; bước 7 (A12, A13), bước 8 (A15 Bảng giá), bước 9 (A51 sơ đồ bàn và in QR) và bước 10 (A52 Trạm chế biến và máy in, [19-kitchen-stations.md](19-kitchen-stations.md)) xong. Bước 11 đã có A53 Cấu hình thanh toán (phương thức theo chi nhánh, tài khoản nhận tiền và VietQR, làm tròn, [20-payment-setup.md](20-payment-setup.md)); tiếp theo là A54 Mẫu hóa đơn.
