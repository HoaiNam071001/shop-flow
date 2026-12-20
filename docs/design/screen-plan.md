# Kế hoạch màn hình: mock và code

Quy tắc: **chỉ code một màn khi đã có mock HTML trong [mockups/](mockups/index.html) ở trạng thái "Đã duyệt".** Màn chưa có mock thì làm mock trước, duyệt xong mới code. Danh sách màn lấy từ [12-screens.md](../12-screens.md).

Cập nhật: 2026-12-20. Bản xem dạng cây có mock và màn thật: [plan/index.html](plan/index.html) (đổi trạng thái ở đây thì đổi cả `plan/data.js`).

## Chú thích

| Cột  | Giá trị                                                                                                                          |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| Mock | **Đã duyệt** (tên file) · **Chờ duyệt** (đã có mock, bạn chưa xác nhận) · **Một phần** (mock chỉ phủ một phần màn) · **Chưa có** |
| Code | **Có** (đã chạy, giao diện cũ chưa theo `@shopflow/ui`) · **Một phần** · **PR mở** · **Chưa**                                    |
| Bước | **Dựng lại theo mock** · **Làm mock** · **Chờ** (thuộc V2 trở đi, chưa làm)                                                      |

## Tóm tắt

- Mock đã duyệt: C01, C02, C05, A00 (khung quản trị), A10, A12, A13, A14, A15, A40, A41, A50, K01–K04, P01, P02, P02b, P03, P04, P05, P06, P07, P12, P14, P16.
- A12, A13 và A15 đã dựng lại theo mock đã duyệt (A12, A13 ở bước 7, A15 ở bước 8). PR #10 đã đóng: khung quản trị được dựng lại theo `a00` ở bước 1.

## Lộ trình theo thứ tự vận hành

Làm lần lượt theo đúng thứ tự một cửa hàng dùng hệ thống: **thiết lập** trước khi bán được, rồi **một ca bán hàng** từ mở ca tới chốt ca, cuối cùng là **quản lý sau ca**. Mỗi bước: màn nào chưa có mock thì làm mock, duyệt, rồi mới code; màn đã có mock duyệt thì code (hoặc dựng lại) theo mock. Chỉ sang bước sau khi bước trước đã xong. Các màn V2 trở đi không nằm trong lộ trình này.

### Giai đoạn 1: Thiết lập cửa hàng (trước khi bán được)

| Bước | Màn                                                                                        | Vì sao đứng ở đây                                                                 | Mock                                                                                         | Việc                                                  |
| ---- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1    | C01 Đăng nhập · C02 Chọn chi nhánh · C05 Trang lỗi · **khung quản trị** (sidebar, toolbar) | Cửa vào của mọi người dùng; mọi màn quản trị nằm trong khung                      | Đã duyệt (`c01-login.html`, `c02-workspace.html`, `c05-errors.html`, `a00-admin-shell.html`) | Đã code (trừ đăng nhập SĐT và PIN nhanh, xem bước 1b) |
| 1b   | C01 đăng nhập bằng SĐT · PIN nhanh trên thiết bị đã đăng ký                                | Mock C01 có hai cách này; cần cột SĐT, PIN, bảng thiết bị và màn đăng ký thiết bị | Đã duyệt (`c01-login.html`); màn đăng ký thiết bị chưa có                                    | Làm mock đăng ký thiết bị → API → code                |
| 2    | A50 Chi nhánh                                                                              | Mọi dữ liệu nghiệp vụ gắn `branch_id`                                             | Đã duyệt (`a50-branches.html`)                                                               | Đã code ([17-branches.md](../17-branches.md))         |
| 3    | A41 Role và permission · A40 Nhân viên                                                     | Cần có người và quyền trước khi giao việc                                         | Đã duyệt (`a41-roles.html`, `a40-staff.html`)                                                | Đã code ([18-staff-roles.md](../18-staff-roles.md))   |
| 4    | A10 Loại mặt hàng và thuộc tính                                                            | Sản phẩm phải thuộc một loại; thuộc tính quyết định form sản phẩm                 | Đã duyệt (`a10-product-types.html`)                                                          | Đã code màn web với đủ 10 kiểu thuộc tính             |
| 5    | A11 Danh mục                                                                               | Sản phẩm xếp vào danh mục; POS lọc theo danh mục                                  | Đã duyệt (`a11-categories.html`)                                                             | Đã code màn web theo mock, có kéo thả                 |
| 6    | A14 Nhóm tùy chọn và topping                                                               | Sản phẩm gắn nhóm tùy chọn (size, đường, đá, topping)                             | Đã duyệt (`a14-option-groups.html`)                                                          | Đã code nhóm món thêm; trục biến thể còn giao diện cũ |
| 7    | A12 Danh sách sản phẩm · A13 Chi tiết sản phẩm                                             | Tạo món để bán; cần loại, danh mục, nhóm tùy chọn ở bước 4–6                      | Đã duyệt (`a12-products.html`, `a13-product-detail.html`, `a13-*.html`)                      | Đã code A12, A13 theo mock (tab module chờ kho/bếp)   |
| 8    | A15 Bảng giá                                                                               | Giá theo chi nhánh và thời gian, cần sản phẩm có sẵn                              | Đã duyệt (`a15-price-books.html`)                                                            | Đã code A15 theo mock                                 |
| 9    | A51 Thiết kế sơ đồ bàn và in QR                                                            | Bàn phải có trước khi mở bàn bán tại chỗ và trước khi khách quét QR               | Đã duyệt (`p02b-floor-editor.html`, `a51-table-qr.html`)                                     | Đã code thiết kế sơ đồ (lượt 1); còn in QR (lượt 2)   |
| 10   | A52 Trạm chế biến và máy in                                                                | Món gửi bếp cần biết đi trạm nào, in ở đâu                                        | Đã duyệt (`a52-stations.html`)                                                               | Làm API → code                                        |
| 11   | A53 Phương thức thanh toán, VietQR · A54 Mẫu hóa đơn                                       | Thanh toán và in hóa đơn cuối ca dùng cấu hình này                                | Chờ duyệt (`a53-payments.html`, `a54-receipt.html`)                                          | Duyệt mock → API → code                               |

### Giai đoạn 2: Một ca bán hàng (theo thứ tự trong ca)

| Bước | Màn                                                                      | Vì sao đứng ở đây                                                       | Mock                                                               | Việc                               |
| ---- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| 13   | P01 Mở ca                                                                | Không bán được khi chưa mở ca (tiền đầu ca)                             | Đã duyệt (`p01-open-shift.html`)                                   | Làm API → code                     |
| 14   | P02 Sơ đồ bàn                                                            | Thu ngân / phục vụ chọn bàn để mở đơn                                   | Đã duyệt (`p02-table-map.html`)                                    | Dựng lại theo mock                 |
| 15   | P03 Bán hàng · P04 Chọn món chi tiết · P12 Đơn mang về                   | Gọi món cho bàn hoặc mang về                                            | P03, P04 đã duyệt; P12 đã duyệt (`p12-takeaway.html`)              | Dựng lại P03, P04; mock → code P12 |
| 16   | P05 Chi tiết đơn của bàn (gửi bếp)                                       | Xem đơn, gửi món xuống bếp                                              | Đã duyệt (`p05-order-detail.html`)                                 | Dựng lại theo mock                 |
| 17   | K01 Chọn trạm · K02 Hàng đợi chế biến · K03 Chi tiết · K04 Đã xong       | Bếp nhận món vừa gửi, làm xong báo lên                                  | Đã duyệt (`k02-kitchen.html`)                                      | Làm API → code                     |
| 18   | P14 Báo hết món nhanh                                                    | Hết món giữa ca phải chặn bán ngay                                      | Đã duyệt (`p14-sold-out.html`)                                     | Làm API → code                     |
| 19   | P16 Trạng thái món theo bàn (phục vụ)                                    | Phục vụ mang món bếp đã xong ra bàn                                     | Đã duyệt (`p16-serve-queue.html`)                                  | Dựng lại theo mock                 |
| 20   | C07 Hộp duyệt tại chỗ (PIN) · A02 Hàng chờ duyệt                         | Hủy món đã gửi bếp, giảm giá cần quản lý duyệt trong ca                 | C07, A02 chờ duyệt (`c07-approval-pin.html`, `a02-approvals.html`) | Duyệt mock → API → code            |
| 21   | P07 Gộp / chuyển bàn · P06 Tách bill                                     | Thao tác trên đơn đang mở trước khi thu tiền                            | Đã duyệt (`p07-merge-transfer.html`, `p06-split-bill.html`)        | Dựng lại theo mock                 |
| 22   | P08 Thanh toán · P09 Chờ chuyển khoản / VietQR · P10 Hoàn tất và hóa đơn | Thu tiền, đóng đơn, in hóa đơn                                          | Chưa có (P08 chỉ có wireframe AI)                                  | Làm mock → code                    |
| 23   | Q01–Q08 Gọi món QR · P11 Hàng chờ đơn QR                                 | Kênh gọi món thứ hai, chạy trên cùng luồng đơn → bếp → thanh toán đã có | Chưa có                                                            | Làm mock → code                    |
| 24   | P13 Lịch sử đơn trong ca                                                 | Tra lại đơn đã đóng trong ca                                            | Chưa có                                                            | Làm mock → code                    |
| 25   | P15 Chốt ca                                                              | Kết thúc ca: đếm tiền, chênh lệch                                       | Chưa có                                                            | Làm mock → code                    |

### Giai đoạn 3: Quản lý sau ca

| Bước | Màn                                                       | Vì sao đứng ở đây                          | Mock    | Việc            |
| ---- | --------------------------------------------------------- | ------------------------------------------ | ------- | --------------- |
| 26   | A05 Ca và đối soát · A03 Danh sách đơn · A04 Chi tiết đơn | Kiểm tra ca vừa chốt và các đơn trong ca   | Chưa có | Làm mock → code |
| 28   | A60–A63 Báo cáo · A65 Audit log                           | Cần dữ liệu từ các ca đã chạy              | Chưa có | Làm mock → code |
| 29   | A01 Tổng quan                                             | Tổng hợp từ báo cáo, duyệt, ca             | Chưa có | Làm mock → code |
| 30   | C03 Quên / đổi mật khẩu, PIN · C04 Hồ sơ · C06 Thông báo  | Tiện ích tài khoản, không chặn luồng chính | Chưa có | Làm mock → code |

### Giai đoạn 4: Kho (làm sau cùng)

Kho tắt được theo cấu hình, các bước trên không phụ thuộc kho nên để cuối.

| Bước | Màn | Vì sao đứng ở đây | Mock | Việc |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| 12 | A22 Nguyên liệu và đơn vị quy đổi · A23 Phiếu nhập | Tồn đầu và phiếu nhập phải có trước khi bán để trừ kho | Đã duyệt (`a22-stock-items.html`, `a23-receipts.html`) | Làm API → code |
| 12b | A13m Tab module của chi tiết sản phẩm | Chế biến, lô và hạn dùng, serial, dịch vụ cần kho và bếp có sẵn | Đã duyệt (trong `a13-product-detail.html`) | Code sau khi có backend kho/bếp |
| 18b | K05 Báo hết nguyên liệu | Nguyên liệu hết thì món liên quan tạm hết; cần kho | Chưa có | Làm mock → code, sau khi có kho |
| 27 | A20 Tồn kho · A21 Thẻ kho · A24 Phiếu xuất / hủy · A25 Kiểm kê | Xem kho sau khi bán đã trừ, xử lý hao hụt, kiểm kê | Chưa có | Làm mock → code |

## 1. Màn hình chung (C)

| Mã  | Màn                                | Đợt | Mock                                | Code                            | Bước       |
| --- | ---------------------------------- | --- | ----------------------------------- | ------------------------------- | ---------- |
| C01 | Đăng nhập                          | MVP | Đã duyệt (`c01-login.html`)         | Có (email; SĐT và PIN: bước 1b) | 1b         |
| C02 | Chọn chi nhánh và khu vực làm việc | MVP | Đã duyệt (`c02-workspace.html`)     | Có (KDS hiện khi có màn bếp)    | Xong       |
| C03 | Quên / đổi mật khẩu, đổi PIN       | MVP | Chưa có                             | Chưa                            | Làm mock   |
| C04 | Hồ sơ cá nhân                      | MVP | Chưa có                             | Chưa                            | Làm mock   |
| C05 | Trang lỗi                          | MVP | Đã duyệt (`c05-errors.html`)        | Có                              | Xong       |
| C06 | Trung tâm thông báo                | MVP | Chưa có                             | Chưa                            | Làm mock   |
| C07 | Hộp duyệt tại chỗ (PIN quản lý)    | MVP | Chờ duyệt (`c07-approval-pin.html`) | Chưa                            | Duyệt mock |

## 2. POS (P)

| Mã  | Màn                               | Đợt | Mock                                 | Code | Bước               |
| --- | --------------------------------- | --- | ------------------------------------ | ---- | ------------------ |
| P01 | Mở ca                             | MVP | Đã duyệt (`p01-open-shift.html`)     | Chưa | Làm API            |
| P02 | Sơ đồ bàn                         | MVP | Đã duyệt (`p02-table-map.html`)      | Có   | Dựng lại theo mock |
| P03 | Bán hàng (menu + giỏ)             | MVP | Đã duyệt (`p03-sales.html`)          | Có   | Dựng lại theo mock |
| P04 | Chọn món chi tiết                 | MVP | Đã duyệt (`p04-item-dialog.html`)    | Có   | Dựng lại theo mock |
| P05 | Chi tiết đơn của bàn              | MVP | Đã duyệt (`p05-order-detail.html`)   | Có   | Dựng lại theo mock |
| P06 | Tách bill                         | MVP | Đã duyệt (`p06-split-bill.html`)     | Có   | Dựng lại theo mock |
| P07 | Gộp bàn / chuyển bàn              | MVP | Đã duyệt (`p07-merge-transfer.html`) | Có   | Dựng lại theo mock |
| P08 | Thanh toán                        | MVP | Chưa có (chỉ có wireframe AI)        | Chưa | Làm mock           |
| P09 | Chờ chuyển khoản / VietQR         | MVP | Chưa có                              | Chưa | Làm mock           |
| P10 | Hoàn tất và hóa đơn               | MVP | Chưa có                              | Chưa | Làm mock           |
| P11 | Hàng chờ đơn QR và gọi nhân viên  | MVP | Chưa có                              | Chưa | Làm mock           |
| P12 | Đơn mang về                       | MVP | Đã duyệt (`p12-takeaway.html`)       | Chưa | Dựng lại theo mock |
| P13 | Lịch sử đơn trong ca/ngày         | MVP | Chưa có                              | Chưa | Làm mock           |
| P14 | Báo hết món nhanh                 | MVP | Đã duyệt (`p14-sold-out.html`)       | Chưa | Làm API            |
| P15 | Chốt ca                           | MVP | Chưa có                              | Chưa | Làm mock           |
| P16 | Trạng thái món theo bàn (phục vụ) | MVP | Đã duyệt (`p16-serve-queue.html`)    | Có   | Dựng lại theo mock |
| P17 | Tìm / gắn khách thành viên        | V2  | Chưa có                              | Chưa | Chờ                |
| P18 | Thu chi trong ca                  | V2  | Chưa có                              | Chưa | Chờ                |
| P19 | Đơn giao hàng                     | V2  | Chưa có                              | Chưa | Chờ                |
| P20 | Đổi trả hàng (bán lẻ)             | V2  | Chưa có                              | Chưa | Chờ                |

## 3. Bếp (K)

| Mã  | Màn                               | Đợt | Mock                          | Code | Bước     |
| --- | --------------------------------- | --- | ----------------------------- | ---- | -------- |
| K01 | Chọn trạm                         | MVP | Đã duyệt (`k02-kitchen.html`) | Chưa | Làm API  |
| K02 | Hàng đợi chế biến                 | MVP | Đã duyệt (`k02-kitchen.html`) | Chưa | Làm API  |
| K03 | Chi tiết đơn / món                | MVP | Đã duyệt (`k02-kitchen.html`) | Chưa | Làm API  |
| K04 | Đã xong gần đây                   | MVP | Đã duyệt (`k02-kitchen.html`) | Chưa | Làm API  |
| K05 | Báo hết nguyên liệu / ghi hao hụt | MVP | Chưa có                       | Chưa | Làm mock |
| K06 | Thống kê trạm                     | V2  | Chưa có                       | Chưa | Chờ      |

## 4. Gọi món QR (Q)

| Mã  | Màn                          | Đợt | Mock    | Code | Bước     |
| --- | ---------------------------- | --- | ------- | ---- | -------- |
| Q01 | Chào mừng                    | MVP | Chưa có | Chưa | Làm mock |
| Q02 | Menu                         | MVP | Chưa có | Chưa | Làm mock |
| Q03 | Chi tiết món                 | MVP | Chưa có | Chưa | Làm mock |
| Q04 | Giỏ hàng                     | MVP | Chưa có | Chưa | Làm mock |
| Q05 | Đã gửi đơn                   | MVP | Chưa có | Chưa | Làm mock |
| Q06 | Đơn của bàn                  | MVP | Chưa có | Chưa | Làm mock |
| Q07 | Bill và yêu cầu thanh toán   | MVP | Chưa có | Chưa | Làm mock |
| Q08 | Phiên hết hạn / bàn đã đóng  | MVP | Chưa có | Chưa | Làm mock |
| Q09 | Nhập SĐT thành viên, voucher | V2  | Chưa có | Chưa | Chờ      |
| Q10 | Tự thanh toán VietQR         | V2  | Chưa có | Chưa | Chờ      |

## 5. Thành viên (M), V2–V3

| Mã  | Màn                     | Đợt | Mock    | Code | Bước |
| --- | ----------------------- | --- | ------- | ---- | ---- |
| M01 | Đăng nhập SĐT + OTP     | V2  | Chưa có | Chưa | Chờ  |
| M02 | Thẻ thành viên          | V2  | Chưa có | Chưa | Chờ  |
| M03 | Điểm và lịch sử điểm    | V2  | Chưa có | Chưa | Chờ  |
| M04 | Đổi quà                 | V2  | Chưa có | Chưa | Chờ  |
| M05 | Voucher của tôi         | V2  | Chưa có | Chưa | Chờ  |
| M06 | Lịch sử đơn, hóa đơn    | V2  | Chưa có | Chưa | Chờ  |
| M07 | Hồ sơ và quyền dữ liệu  | V2  | Chưa có | Chưa | Chờ  |
| M08 | Ví: số dư, nạp, lịch sử | V3  | Chưa có | Chưa | Chờ  |
| M09 | Giới thiệu bạn bè       | V3  | Chưa có | Chưa | Chờ  |

## 6. Quản trị (A)

Khung quản trị (sidebar, toolbar) dùng chung cho mọi màn A: **đã duyệt** (`a00-admin-shell.html`), **đã code**. Menu là dữ liệu trong `apps/web/src/app/screens.ts`, lọc theo quyền ở chi nhánh đang chọn; chỉ hiện màn đã có code. Ô tìm kiếm và chuông thông báo (C06) chưa hiện vì chưa có màn.

Đã chốt khi duyệt bước 1: PIN nhanh 4 số; Thanh toán (A53) và Mẫu hóa đơn (A54) chỉ chủ cấu hình; ô tìm chi nhánh hiện khi có từ 3 chi nhánh; mất kết nối tự thử lại sau 10 giây.

### 6.1 Tổng quan và vận hành

| Mã  | Màn            | Đợt | Mock                             | Code | Bước             |
| --- | -------------- | --- | -------------------------------- | ---- | ---------------- |
| A01 | Tổng quan      | MVP | Chưa có                          | Chưa | Làm mock         |
| A02 | Hàng chờ duyệt | MVP | Chờ duyệt (`a02-approvals.html`) | Chưa | Duyệt mock → API |
| A03 | Danh sách đơn  | MVP | Chưa có                          | Chưa | Làm mock         |
| A04 | Chi tiết đơn   | MVP | Chưa có                          | Chưa | Làm mock         |
| A05 | Ca và đối soát | MVP | Chưa có                          | Chưa | Làm mock         |

### 6.2 Catalog

| Mã   | Màn                              | Đợt | Mock                                                                                          | Code                                                          | Bước                                                                                |
| ---- | -------------------------------- | --- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A10  | Loại mặt hàng và thuộc tính      | MVP | Đã duyệt (`a10-product-types.html`)                                                           | Có (đủ 10 kiểu thuộc tính)                                    | Xong                                                                                |
| A11  | Danh mục                         | MVP | Đã duyệt (`a11-categories.html`)                                                              | Có                                                            | Xong                                                                                |
| A12  | Danh sách sản phẩm               | MVP | Đã duyệt (`a12-products.html`)                                                                | Có (theo mock; chưa có nút Xóa vì API chưa có)                | Xong. Phạm vi bán có 3 chế độ (all/only/except).                                    |
| A13  | Chi tiết sản phẩm                | MVP | Đã duyệt (`a13-product-detail.html`, `a13-product-options.html`, `a13-controls-gallery.html`) | Có (4 tab lõi và tab Tùy chọn theo mock)                      | Xong. Các tab theo hành vi của loại tách thành A13m. Tab Công thức đã bỏ khỏi mock. |
| A13m | Tab module của chi tiết sản phẩm | MVP | Đã duyệt (`a13-product-detail.html`)                                                          | Chưa                                                          | Sau khi có module kho và bếp                                                        |
| A14  | Nhóm tùy chọn và topping         | MVP | Đã duyệt, gồm tab Tùy chọn biến thể (`a14-option-groups.html`)                                | Một phần (nhóm món thêm xong, trục biến thể còn giao diện cũ) | Dựng lại tab Tùy chọn biến thể                                                      |
| A15  | Bảng giá                         | MVP | Đã duyệt (`a15-price-books.html`)                                                             | Có                                                            | Xong                                                                                |
| A16  | Import sản phẩm                  | V2  | Chưa có                                                                                       | Chưa                                                          | Chờ                                                                                 |

### 6.3 Kho

| Mã  | Màn                           | Đợt | Mock                              | Code | Bước           |
| --- | ----------------------------- | --- | --------------------------------- | ---- | -------------- |
| A20 | Tồn kho                       | MVP | Chưa có                           | Chưa | Làm mock       |
| A21 | Thẻ kho (sổ cái mặt hàng)     | MVP | Chưa có                           | Chưa | Làm mock       |
| A22 | Nguyên liệu và đơn vị quy đổi | MVP | Đã duyệt (`a22-stock-items.html`) | Chưa | Làm API → code |
| A23 | Phiếu nhập                    | MVP | Đã duyệt (`a23-receipts.html`)    | Chưa | Làm API → code |
| A24 | Phiếu xuất / hủy              | MVP | Chưa có                           | Chưa | Làm mock       |
| A25 | Kiểm kê                       | MVP | Chưa có                           | Chưa | Làm mock       |
| A26 | Chuyển kho                    | V2  | Chưa có                           | Chưa | Chờ            |
| A27 | Nhà cung cấp và công nợ       | V2  | Chưa có                           | Chưa | Chờ            |
| A28 | Đặt hàng nhà cung cấp         | V2  | Chưa có                           | Chưa | Chờ            |

### 6.4 Khuyến mãi, khách hàng, loyalty (V2)

| Mã  | Màn                  | Đợt | Mock    | Code | Bước |
| --- | -------------------- | --- | ------- | ---- | ---- |
| A30 | Đợt khuyến mãi       | V2  | Chưa có | Chưa | Chờ  |
| A31 | Danh sách khuyến mãi | V2  | Chưa có | Chưa | Chờ  |
| A32 | Trình tạo khuyến mãi | V2  | Chưa có | Chưa | Chờ  |
| A33 | Voucher              | V2  | Chưa có | Chưa | Chờ  |
| A34 | Khách hàng           | V2  | Chưa có | Chưa | Chờ  |
| A35 | Chi tiết khách       | V2  | Chưa có | Chưa | Chờ  |
| A36 | Cấu hình loyalty     | V2  | Chưa có | Chưa | Chờ  |

### 6.5 Nhân sự và phân quyền

| Mã  | Màn                | Đợt | Mock                        | Code | Bước |
| --- | ------------------ | --- | --------------------------- | ---- | ---- |
| A40 | Nhân viên          | MVP | Đã duyệt (`a40-staff.html`) | Có   | Xong |
| A41 | Role và permission | MVP | Đã duyệt (`a41-roles.html`) | Có   | Xong |
| A42 | Xếp ca, chấm công  | V2  | Chưa có                     | Chưa | Chờ  |

### 6.6 Chi nhánh và cấu hình

| Mã  | Màn                                      | Đợt | Mock                                                                                      | Code                                          | Bước                                    |
| --- | ---------------------------------------- | --- | ----------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------- |
| A50 | Chi nhánh                                | MVP | Đã duyệt (`a50-branches.html`)                                                            | Có                                            | Xong                                    |
| A51 | Thiết kế sơ đồ bàn và in QR              | MVP | Một phần: thiết kế sơ đồ (`p02b-floor-editor.html`); in QR đã duyệt (`a51-table-qr.html`) | Một phần (thiết kế sơ đồ xong, in QR chưa có) | Code in QR (mã theo bàn, trang in, PDF) |
| A52 | Trạm chế biến và máy in                  | MVP | Đã duyệt (`a52-stations.html`)                                                            | Chưa                                          | Làm API → code                          |
| A53 | Phương thức thanh toán, tài khoản VietQR | MVP | Đã duyệt (`a53-payments.html`)                                                            | Chưa                                          | Làm API → code                          |
| A54 | Mẫu hóa đơn                              | MVP | Đã duyệt (`a54-receipt.html`)                                                             | Chưa                                          | Làm API → code                          |
| A55 | Cấu hình hệ thống                        | V2  | Chưa có                                                                                   | Chưa                                          | Chờ                                     |
| A56 | Theme                                    | V2  | Chưa có                                                                                   | Chưa                                          | Chờ                                     |
| A57 | Module và feature flag                   | V2  | Chưa có                                                                                   | Chưa                                          | Chờ                                     |

### 6.7 Báo cáo và giám sát

| Mã  | Màn               | Đợt | Mock    | Code                                    | Bước     |
| --- | ----------------- | --- | ------- | --------------------------------------- | -------- |
| A60 | Báo cáo doanh thu | MVP | Chưa có | Chưa                                    | Làm mock |
| A61 | Báo cáo món       | MVP | Chưa có | Chưa                                    | Làm mock |
| A62 | Báo cáo kho       | MVP | Chưa có | Chưa                                    | Làm mock |
| A63 | Báo cáo kiểm soát | MVP | Chưa có | Chưa                                    | Làm mock |
| A64 | So sánh chi nhánh | V2  | Chưa có | Chưa                                    | Chờ      |
| A65 | Audit log         | MVP | Chưa có | Một phần (API ghi log, chưa có màn web) | Làm mock |
| A66 | Luật cảnh báo     | V2  | Chưa có | Chưa                                    | Chờ      |

## 7. App chủ (O), V4

| Mã  | Màn                      | Mock    | Code | Bước |
| --- | ------------------------ | ------- | ---- | ---- |
| O01 | Đăng nhập, sinh trắc học | Chưa có | Chưa | Chờ  |
| O02 | Tổng quan toàn chuỗi     | Chưa có | Chưa | Chờ  |
| O03 | Chi tiết chi nhánh       | Chưa có | Chưa | Chờ  |
| O04 | Duyệt yêu cầu            | Chưa có | Chưa | Chờ  |
| O05 | Cảnh báo                 | Chưa có | Chưa | Chờ  |
| O06 | Tồn thấp                 | Chưa có | Chưa | Chờ  |
| O07 | Cài đặt thông báo        | Chưa có | Chưa | Chờ  |
