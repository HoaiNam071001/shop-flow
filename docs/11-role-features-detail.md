# Chi tiết chức năng theo từng role

Mở rộng từ [01-roles-permissions.md](01-roles-permissions.md). Mỗi dòng là một việc cụ thể role đó làm được, kèm permission, quy tắc và màn hình. Đây là đầu vào cho thiết kế giao diện và danh sách issue.

Quy ước: **MVP / V2 / V3** là giai đoạn ([02-features-roadmap.md](02-features-roadmap.md)). **[M]** = chỉ có khi module ngành tương ứng bật. Thao tác: X = xem, T = tạo, S = sửa, Xo = xóa/hủy, D = duyệt.

## Mục lục

1. [Khách](#1-khách-không-đăng-nhập)
2. [Thành viên](#2-thành-viên)
3. [Thu ngân](#3-thu-ngân--bán-hàng)
   - [Phục vụ](#3b-phục-vụ)
4. [Chế biến](#4-chế-biến)
5. [Thủ kho](#5-thủ-kho)
6. [Quản lý chi nhánh](#6-quản-lý-chi-nhánh)
7. [Chủ / Admin](#7-chủ--admin)
8. [Hệ thống ngoài](#8-hệ-thống-ngoài)
9. [Luồng duyệt](#9-luồng-duyệt)
10. [Quyết định phạm vi MVP](#10-quyết-định-phạm-vi-mvp)

---

## 1. Khách (không đăng nhập)

Vào bằng QR bàn hoặc link. Phiên gắn với bàn và hết hạn khi bàn đóng hoặc sau thời gian cấu hình.

| Nhóm       | Chức năng                                                            | Permission                  | Quy tắc                                                                        | Màn hình       | GĐ  |
| ---------- | -------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------ | -------------- | --- |
| Menu       | Xem menu theo danh mục, tìm kiếm, lọc theo thuộc tính (cay, chay...) | `menu.view`                 | Chỉ món đang bán ở chi nhánh, đúng giá hiệu lực                                | Trang menu     | MVP |
| Menu       | Xem chi tiết món: ảnh, mô tả, biến thể, tùy chọn, topping            | `menu.view`                 | Món hết nguyên liệu hiện "tạm hết", không cho chọn                             | Chi tiết món   | MVP |
| Đặt món    | Chọn biến thể, tùy chọn, topping, số lượng, ghi chú                  | `order.create` (phiên mình) | Tuân `min/max` của nhóm tùy chọn, ghi chú giới hạn độ dài                      | Chọn món, giỏ  | MVP |
| Đặt món    | Gửi đơn cho nhân viên/bếp                                            | `order.create`              | Chống gửi trùng (idempotency), giới hạn tần suất                               | Giỏ            | MVP |
| Đặt món    | Thêm món vào đơn đang mở của bàn                                     | `order.create`              | Chỉ thêm, **không sửa/xóa món đã gửi bếp**                                     | Giỏ            | MVP |
| Theo dõi   | Xem trạng thái từng món (đã nhận, đang làm, xong, đã phục vụ)        | `order.view` (phiên mình)   | Chỉ đơn của bàn mình                                                           | Trạng thái đơn | MVP |
| Phục vụ    | Gọi nhân viên (nước, hóa đơn, hỗ trợ)                                | `call.create`               | Giới hạn tần suất, hiện cho thu ngân                                           | Nút gọi        | MVP |
| Thanh toán | Xem tạm tính và tổng bill của bàn                                    | `order.view`                | Có khuyến mãi đã áp                                                            | Bill           | MVP |
| Thanh toán | Yêu cầu thanh toán, xem mã VietQR (nếu bật)                          | `payment.request`           | Cấu hình `order.allow_qr_payment`; xác nhận do webhook ngân hàng hoặc thu ngân | Thanh toán     | V2  |
| Khuyến mãi | Nhập mã voucher                                                      | `promotion.apply_code`      | Kiểm tra hợp lệ, lượt dùng                                                     | Giỏ            | V2  |
| Thành viên | Nhập số điện thoại để tích điểm                                      | `customer.identify`         | Xác minh OTP nếu muốn dùng điểm/ví                                             | Giỏ            | V2  |
| Ngôn ngữ   | Đổi ngôn ngữ giao diện                                               |                             | i18n                                                                           | Mọi màn        | V2  |

**Không làm được:** sửa/xóa món đã gửi, xem đơn bàn khác, xem giá vốn, dùng điểm/ví nếu chưa xác minh.

---

## 2. Thành viên

Khách có tài khoản/số điện thoại đã xác minh. Kế thừa mọi quyền của Khách.

| Nhóm       | Chức năng                                      | Permission                    | Quy tắc                                              | GĐ  |
| ---------- | ---------------------------------------------- | ----------------------------- | ---------------------------------------------------- | --- |
| Hồ sơ      | Xem, sửa tên, ngày sinh, sở thích, dị ứng      | `profile.manage`              | Đồng ý thu thập dữ liệu khi đăng ký                  | V2  |
| Hồ sơ      | Yêu cầu xóa/ẩn danh dữ liệu                    | `profile.delete_request`      | Theo Nghị định 13/2023; giữ dữ liệu kế toán bắt buộc | V2  |
| Hạng       | Xem hạng hiện tại, tiến độ lên hạng, quyền lợi | `loyalty.view`                |                                                      | V2  |
| Điểm       | Xem số điểm, lịch sử, hạn dùng                 | `loyalty.view`                | Đọc từ sổ cái                                        | V2  |
| Điểm       | Đổi điểm lấy quà/voucher                       | `loyalty.redeem`              | Giới hạn đổi theo ngày, đủ điểm                      | V2  |
| Ví         | Xem số dư, lịch sử, nạp tiền                   | `wallet.view`, `wallet.topup` | Nạp qua thanh toán trực tuyến; ưu đãi nạp            | V3  |
| Ví         | Thanh toán bằng ví                             | `wallet.pay`                  | OTP khi số dư/giá trị lớn                            | V3  |
| Voucher    | Xem voucher sở hữu, hạn dùng                   | `voucher.view`                |                                                      | V2  |
| Lịch sử    | Xem đơn đã mua, hóa đơn                        | `order.view` (của mình)       | Toàn chuỗi                                           | V2  |
| Giới thiệu | Lấy mã giới thiệu, theo dõi thưởng             | `referral.manage`             | Thưởng khi người mới có đơn đầu                      | V3  |

---

## 3. Thu ngân / bán hàng

Gán theo chi nhánh. Làm việc trong **ca**. Giao diện tối ưu cho tablet, thao tác ít chạm.

### 3.1 Ca làm việc

| Chức năng                                | Permission                     | Quy tắc                                                           | Màn hình   | GĐ  |
| ---------------------------------------- | ------------------------------ | ----------------------------------------------------------------- | ---------- | --- |
| Mở ca: nhập tiền đầu ca                  | `shift.open_close`             | Một ca mở trên một quầy/máy; không thu tiền khi chưa mở ca        | Mở ca      | MVP |
| Chốt ca: đếm tiền mặt, nhập số thực tế   | `shift.open_close`             | Hệ thống tính số dự kiến; chênh lệch quá ngưỡng cần quản lý duyệt | Chốt ca    | MVP |
| Xem báo cáo ca của mình                  | `report.branch.view` (ca mình) | Doanh thu theo phương thức, số đơn, hủy, giảm giá                 | Báo cáo ca | MVP |
| Nhập chi/thu trong ca (rút tiền, bù két) | `cash.movement`                | Có lý do, ghi sổ                                                  | Thu chi    | V2  |

### 3.2 Bàn và đơn

| Chức năng                                                       | Permission             | Quy tắc                                                               | Màn hình    | GĐ  |
| --------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------- | ----------- | --- |
| Xem sơ đồ bàn, trạng thái (trống, có khách, chờ thanh toán) [M] | `table.view`           | Cập nhật realtime                                                     | Sơ đồ bàn   | MVP |
| Mở bàn / tạo đơn mới (tại chỗ, mang về, giao hàng)              | `order.create`         | Mỗi bàn một đơn mở, mã đơn có tiền tố chi nhánh                       | POS         | MVP |
| Chọn món: danh mục, tìm kiếm, mã vạch/SKU, phím tắt             | `order.create`         | Chỉ món bán được ở chi nhánh                                          | POS         | MVP |
| Chọn biến thể, tùy chọn, topping, ghi chú cho bếp               | `order.create`         | Tuân `min/max`; ghi chú dị ứng nổi bật                                | Chọn món    | MVP |
| Sửa số lượng, xóa món **chưa gửi bếp**                          | `order.edit`           | Tự do khi chưa gửi                                                    | POS         | MVP |
| Gửi bếp/bar                                                     | `order.send`           | Tách theo trạm; có thể gửi theo đợt (course)                          | POS         | MVP |
| Xác nhận/từ chối đơn khách tự gọi qua QR                        | `order.confirm`        | Từ chối phải có lý do                                                 | Hàng chờ QR | MVP |
| Thêm món vào đơn đã gửi                                         | `order.edit`           | Tạo lô gửi mới                                                        | POS         | MVP |
| Yêu cầu hủy món đã gửi                                          | `order.void_request`   | Cần quản lý duyệt, ghi hao hụt nếu đã chế biến ([§9](#9-luồng-duyệt)) | POS         | MVP |
| Chuyển bàn                                                      | `order.transfer_table` | Bàn đích trống hoặc gộp                                               | Sơ đồ bàn   | MVP |
| Gộp bill (nhiều bàn một bill)                                   | `order.merge`          | Cùng chi nhánh, cùng trạng thái chưa thanh toán                       | POS         | MVP |
| Tách bill (theo món, theo người, chia đều)                      | `order.split`          | Tổng các bill con bằng bill gốc, khuyến mãi tính lại hợp lệ           | POS         | MVP |
| Ghi chú đơn, số khách                                           | `order.edit`           |                                                                       | POS         | MVP |
| Xem hàng đợi gọi nhân viên từ khách                             | `call.view`            |                                                                       | Thông báo   | MVP |
| Đơn giao hàng: nhập địa chỉ, phí ship, người giao               | `order.create`         | Chỉ khi bật kênh giao                                                 | Đơn giao    | V2  |
| Tạo đơn khi mất mạng (offline), đồng bộ lại                     | `order.create`         | `client_id` duy nhất, server nhận một lần                             | POS         | V2  |

### 3.3 Khách hàng và khuyến mãi tại quầy

| Chức năng                                     | Permission                     | Quy tắc                                                          | GĐ    |
| --------------------------------------------- | ------------------------------ | ---------------------------------------------------------------- | ----- |
| Tìm khách theo SĐT/QR thành viên, gắn vào đơn | `customer.lookup`              | Chỉ thấy tên, hạng, điểm; không thấy thông tin nhạy cảm          | V2    |
| Tạo nhanh khách mới                           | `customer.create`              | Cần đồng ý thu thập dữ liệu                                      | V2    |
| Nhập mã voucher                               | `promotion.apply_code`         | Engine kiểm tra hợp lệ                                           | V2    |
| Xem khuyến mãi đang áp dụng, lý do không áp   | `promotion.view`               | Hiển thị minh bạch                                               | V2    |
| Giảm giá thủ công theo % hoặc số tiền         | `order.discount`               | **Trong mức `discount.max_percent_cashier`**; vượt mức cần duyệt | MVP   |
| Đổi điểm/dùng ví thanh toán                   | `loyalty.redeem`, `wallet.pay` | Xác minh OTP nếu cần                                             | V2/V3 |

### 3.4 Thanh toán

| Chức năng                          | Permission               | Quy tắc                                                                             | GĐ  |
| ---------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- | --- |
| Thu tiền mặt, tính tiền thối       | `payment.take`           | Tiền làm tròn theo cấu hình                                                         | MVP |
| Thu chuyển khoản / VietQR          | `payment.take`           | Tự đóng khi nhận webhook khớp số tiền và mã đơn; có nút xác nhận thủ công kèm lý do | MVP |
| Thu nhiều phương thức trên một đơn | `payment.take`           | Tổng các khoản = tổng bill                                                          | MVP |
| Thu tiền tip                       | `payment.take`           | Tách khỏi doanh thu                                                                 | V2  |
| In/ gửi hóa đơn, in lại            | `receipt.print`          | In lại ghi log, có dấu "bản sao"                                                    | MVP |
| Yêu cầu hoàn tiền                  | `payment.refund_request` | Quản lý duyệt ([§9](#9-luồng-duyệt))                                                | MVP |
| Xuất hóa đơn điện tử               | `invoice.issue`          | Nhập thông tin công ty khi khách yêu cầu                                            | V3  |

### 3.5 Khác

| Chức năng                                          | GĐ  |
| -------------------------------------------------- | --- |
| Báo hết món/nguyên liệu (ẩn món nhanh)             | MVP |
| Tra cứu lịch sử đơn của ca/ngày mình (xem, in lại) | MVP |
| Đổi trả, tra bảo hành [M bán lẻ]                   | V2  |
| Quét mã vạch, cân điện tử [M bán lẻ]               | V2  |

**Không làm được:** xóa món đã gửi bếp không qua duyệt, giảm giá vượt mức, hoàn tiền trực tiếp, xem giá vốn/lãi, sửa menu và giá, xem chi nhánh khác.

---

## 3b. Phục vụ

Nhân viên cầm điện thoại/tablet đi bàn. Gán theo chi nhánh. Là **tập con của Thu ngân**: không thu tiền, không ca, không giảm giá.

| Chức năng                                            | Permission                                 | Quy tắc                     | GĐ  |
| ---------------------------------------------------- | ------------------------------------------ | --------------------------- | --- |
| Xem sơ đồ bàn, trạng thái bàn [M]                    | `table.view`                               | Realtime                    | MVP |
| Mở bàn, tạo đơn, chọn món, ghi chú, gửi bếp          | `order.create`, `order.edit`, `order.send` | Như thu ngân                | MVP |
| Xác nhận đơn khách tự gọi qua QR                     | `order.confirm`                            |                             | MVP |
| Xem trạng thái món theo bàn, món đã xong chờ bưng    | `order.view`                               | Nhận thông báo khi món xong | MVP |
| Đánh dấu đã phục vụ                                  | `order.serve`                              |                             | MVP |
| Nhận và xử lý gọi nhân viên                          | `call.view`                                |                             | MVP |
| Chuyển bàn                                           | `order.transfer_table`                     |                             | MVP |
| Yêu cầu hủy món đã gửi                               | `order.void_request`                       | Quản lý duyệt               | MVP |
| Báo khách muốn thanh toán (chuyển bill cho thu ngân) | `payment.request`                          |                             | MVP |

**Không làm được:** thu tiền, hoàn tiền, giảm giá, mở/chốt ca, gộp/tách bill (thu ngân làm), xem báo cáo.

---

## 4. Chế biến

Bếp, pha chế, đóng gói, gán theo **trạm**. Giao diện KDS, chữ lớn, chạm nhanh.

| Nhóm      | Chức năng                                                  | Permission            | Quy tắc                                       | GĐ  |
| --------- | ---------------------------------------------------------- | --------------------- | --------------------------------------------- | --- |
| Hàng đợi  | Xem món cần chế biến của trạm mình, sắp theo thời gian vào | `kitchen.view`        | Chỉ món thuộc trạm; có âm báo đơn mới         | MVP |
| Hàng đợi  | Xem ghi chú, tùy chọn, dị ứng nổi bật                      | `kitchen.view`        |                                               | MVP |
| Hàng đợi  | Lọc theo trạng thái, bàn, loại đơn (tại chỗ, mang về)      | `kitchen.view`        |                                               | MVP |
| Hàng đợi  | Cảnh báo đơn chờ quá lâu (đổi màu)                         | `kitchen.view`        | Ngưỡng cấu hình                               | MVP |
| Xử lý     | Nhận món → đang làm → xong (theo từng món hoặc cả đơn)     | `kitchen.update`      | Chuyển trạng thái theo state machine; ghi giờ | MVP |
| Xử lý     | Hoàn tác thao tác nhầm                                     | `kitchen.update`      | Trong thời gian ngắn, có log                  | MVP |
| Xử lý     | Gọi lại món (đã bưng nhưng làm lại)                        | `kitchen.recall`      | Ghi hao hụt nếu hủy món làm hỏng              | V2  |
| Xử lý     | Thứ tự ra món theo đợt (course)                            | `kitchen.update`      | Giữ món đợt sau đến khi "fire"                | V2  |
| Kho nhanh | Báo hết nguyên liệu/ẩn món tạm thời                        | `stock.report_out`    | Món liên quan hiện "tạm hết" trên POS và QR   | MVP |
| Kho nhanh | Ghi hao hụt tại trạm (đổ, hỏng)                            | `stock.waste`         | Có lý do, quản lý duyệt nếu vượt ngưỡng       | V2  |
| Công thức | Xem định mức/công thức món (không thấy giá vốn)            | `recipe.view_no_cost` | Theo cấu hình                                 | V2  |
| Thống kê  | Số món đã làm trong ca, thời gian chế biến trung bình      | `kitchen.stats`       | Của trạm mình                                 | V2  |

**Không làm được:** xem giá bán tổng/doanh thu, thanh toán, sửa menu, xem trạm khác (trừ khi được gán).

---

## 5. Thủ kho

Gán theo chi nhánh.

| Nhóm           | Chức năng                                                          | Permission              | Quy tắc                                      | GĐ  |
| -------------- | ------------------------------------------------------------------ | ----------------------- | -------------------------------------------- | --- |
| Tồn kho        | Xem tồn theo nguyên liệu/mặt hàng, theo kho, theo lô               | `inventory.view`        | Đọc từ bảng tóm tắt, đối chiếu sổ cái        | MVP |
| Tồn kho        | Xem sổ cái (lịch sử nhập, xuất, điều chỉnh) của một mặt hàng       | `inventory.view`        | Không sửa dòng cũ                            | MVP |
| Tồn kho        | Cảnh báo sắp hết, tồn tối thiểu                                    | `inventory.view`        | Ngưỡng theo mặt hàng                         | MVP |
| Cảnh báo hạn   | Hàng cận date, hết hạn [M lô]                                      | `inventory.view`        | FEFO                                         | V2  |
| Nhập kho       | Tạo phiếu nhập: nhà cung cấp, mặt hàng, số lượng, đơn giá, lô, hạn | `inventory.receive`     | Quy đổi đơn vị; cập nhật giá vốn bình quân   | MVP |
| Nhập kho       | Nhập theo đơn đặt hàng (đối chiếu số lượng thực nhận)              | `inventory.receive`     | Chênh lệch ghi nhận                          | V2  |
| Xuất kho       | Xuất dùng, xuất hủy, xuất trả nhà cung cấp                         | `inventory.issue`       | Có lý do; hủy vượt ngưỡng cần duyệt          | MVP |
| Kiểm kê        | Tạo đợt kiểm kê, nhập số thực tế, xem chênh lệch                   | `inventory.count`       | Chênh lệch tạo dòng điều chỉnh sau khi duyệt | MVP |
| Điều chỉnh     | Điều chỉnh tồn (kèm lý do)                                         | `inventory.adjust`      | Mọi điều chỉnh là dòng sổ cái và ghi audit   | MVP |
| Chuyển kho     | Tạo phiếu chuyển giữa chi nhánh, xác nhận nhận                     | `inventory.transfer`    | Hai dòng sổ cái đối ứng; trạng thái gửi/nhận | V2  |
| Nhà cung cấp   | Xem/sửa danh bạ, giá nhập, điều khoản                              | `supplier.manage`       |                                              | V2  |
| Đặt hàng       | Tạo đơn đặt nhà cung cấp, gợi ý theo tồn tối thiểu                 | `purchase.create`       | Duyệt nếu vượt ngân sách                     | V2  |
| Công nợ        | Xem/ghi nhận thanh toán công nợ nhà cung cấp                       | `supplier.payable`      |                                              | V2  |
| Báo cáo        | Báo cáo tồn, nhập xuất tồn, hao hụt                                | `report.inventory.view` |                                              | MVP |
| Nhập/xuất file | Import danh sách nguyên liệu, tồn đầu kỳ (Excel/CSV)               | `inventory.import`      | Xem trước và kiểm tra lỗi trước khi ghi      | V2  |

**Không làm được:** sửa công thức/giá vốn, xem doanh thu, sửa menu, bán hàng.

---

## 6. Quản lý chi nhánh

Kế thừa **Thu ngân** và **Thủ kho** cho chi nhánh được gán. Có thể quản lý nhiều chi nhánh.

### 6.1 Duyệt

| Chức năng                            | Permission         | Quy tắc                                       | GĐ  |
| ------------------------------------ | ------------------ | --------------------------------------------- | --- |
| Duyệt/từ chối hủy món đã gửi bếp     | `order.void`       | Phải có lý do; ghi hao hụt nếu đã chế biến    | MVP |
| Duyệt/từ chối hoàn tiền              | `payment.refund`   | Đảo ngược điểm, kho, khuyến mãi theo cấu hình | MVP |
| Duyệt giảm giá vượt mức thu ngân     | `order.discount`   |                                               | MVP |
| Duyệt chênh lệch két cuối ca         | `shift.approve`    | Quá ngưỡng bắt buộc có giải trình             | MVP |
| Duyệt điều chỉnh kho, hao hụt lớn    | `inventory.adjust` | Theo ngưỡng cấu hình                          | MVP |
| Duyệt phiếu chuyển kho, đơn đặt hàng | `purchase.approve` |                                               | V2  |

### 6.2 Vận hành chi nhánh

| Chức năng                                                         | Permission                | Quy tắc                                                                                                                                                                                            | GĐ  |
| ----------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| Bật/ẩn món theo chi nhánh, đặt giá chi nhánh                      | `catalog.branch_manage`   | Trong giới hạn Admin cho phép (`branch_overrides_allowed`)                                                                                                                                         | V2  |
| Tạo món riêng của chi nhánh (nháp), sửa món riêng khi chưa duyệt  | `catalog.branch_create`   | Chỉ khi bật `catalog.branch_products_enabled`. Dùng loại mặt hàng, danh mục, nhóm tùy chọn, nguyên liệu của chuỗi (không tạo mới). Gửi duyệt; chưa duyệt thì không bán được ([§9](#9-luồng-duyệt)) | V2  |
| Ngừng bán món riêng của chi nhánh mình                            | `catalog.branch_create`   | Không cần duyệt                                                                                                                                                                                    | V2  |
| Quản lý bàn, sơ đồ, trạm in                                       | `branch.manage`           |                                                                                                                                                                                                    | MVP |
| Tạo/ sửa khuyến mãi áp dụng trong chi nhánh                       | `promotion.branch_manage` | Không vượt ngân sách đợt của Admin                                                                                                                                                                 | V2  |
| Sửa cấu hình mức chi nhánh (giờ đóng cửa, phương thức thanh toán) | `config.branch.manage`    | Trong `allowed_scopes`                                                                                                                                                                             | V2  |
| Tra cứu khách hàng, xử lý khiếu nại                               | `customer.view`           | Che bớt thông tin nhạy cảm                                                                                                                                                                         | V2  |
| Hủy/sửa đơn đã thanh toán (qua hoàn tiền)                         | `payment.refund`          | Có audit                                                                                                                                                                                           | MVP |

### 6.3 Nhân sự chi nhánh

| Chức năng                                            | Permission         | GĐ  |
| ---------------------------------------------------- | ------------------ | --- |
| Xem danh sách nhân viên của chi nhánh, trạng thái ca | `staff.view`       | V2  |
| Xếp ca, đổi ca, duyệt nghỉ phép                      | `staff.schedule`   | V2  |
| Chấm công, chỉnh công                                | `staff.attendance` | V2  |
| Thưởng, phạt                                         | `staff.reward`     | V2  |

### 6.4 Báo cáo

| Báo cáo                                           | Permission              | GĐ  |
| ------------------------------------------------- | ----------------------- | --- |
| Doanh thu theo ngày/ca/giờ/phương thức thanh toán | `report.branch.view`    | MVP |
| Món bán chạy, doanh thu theo danh mục             | `report.branch.view`    | MVP |
| Hủy món, hoàn tiền, giảm giá, chênh két           | `report.branch.view`    | MVP |
| Hao hụt kho, tồn kho                              | `report.inventory.view` | MVP |
| Lãi gộp theo món/ca (nếu được cấp)                | `report.profit.view`    | V2  |
| So sánh các chi nhánh được gán                    | `report.branch.view`    | V2  |
| Xuất Excel/PDF                                    | `report.export`         | MVP |
| Xem audit log của chi nhánh                       | `audit.view`            | V2  |

**Không làm được:** sửa công thức/giá vốn gốc, tạo role/nhân viên mới, sửa cấu hình cấp tổ chức, xem chi nhánh không được gán.

---

## 7. Chủ / Admin

Kế thừa **Quản lý** cho toàn chuỗi, cộng với quyền cấu hình và danh mục.

### 7.1 Catalog

| Chức năng                                                        | Permission       | Quy tắc                                                                                                                                                                                      | GĐ  |
| ---------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| CRUD loại mặt hàng và hành vi (có công thức, theo lô, serial...) | `catalog.manage` | Loại đang dùng không xóa được, chỉ `deprecated`                                                                                                                                              | MVP |
| CRUD định nghĩa thuộc tính cho từng loại                         | `catalog.manage` | Kèm JSON Schema, đánh dấu lọc được                                                                                                                                                           | MVP |
| CRUD danh mục (cây), tag                                         | `catalog.manage` |                                                                                                                                                                                              | MVP |
| CRUD sản phẩm, biến thể, ảnh, mô tả, thuế                        | `catalog.manage` | SKU duy nhất                                                                                                                                                                                 | MVP |
| Xóa / ngừng bán sản phẩm, biến thể                               | `catalog.manage` | **Chưa từng bán** (không có trong đơn, sổ kho, khuyến mãi đã dùng): được xóa. **Đã bán**: chỉ ngừng bán (ẩn khỏi POS, QR; giữ trong lịch sử, báo cáo; bán lại được). Hỏi xác nhận, ghi audit | MVP |
| CRUD nhóm tùy chọn và topping, `min/max`                         | `catalog.manage` | Dùng chung nhiều sản phẩm                                                                                                                                                                    | MVP |
| Duyệt/từ chối món riêng chi nhánh                                | `catalog.manage` | Kiểm tra trùng tên/SKU với món toàn chuỗi, công thức và giá vốn                                                                                                                              | V2  |
| Nâng món riêng chi nhánh thành món toàn chuỗi                    | `catalog.manage` | Giữ nguyên lịch sử bán; chi nhánh khác mặc định chưa bán cho đến khi bật                                                                                                                     | V2  |
| Bật/tắt cho phép chi nhánh tạo món riêng                         | `config.manage`  | Cấu hình `catalog.branch_products_enabled`, mặc định tắt                                                                                                                                     | V2  |
| Import/export sản phẩm (Excel/CSV)                               | `catalog.import` | Xem trước, báo lỗi theo dòng                                                                                                                                                                 | V2  |
| Lịch sử thay đổi sản phẩm                                        | `audit.view`     |                                                                                                                                                                                              | V2  |

### 7.2 Giá

| Chức năng                                                           | Permission       | GĐ  |
| ------------------------------------------------------------------- | ---------------- | --- |
| Quản lý bảng giá chung, bảng giá chi nhánh, hiệu lực theo thời gian | `pricing.manage` | MVP |
| Đặt giới hạn chi nhánh được ghi đè giá/menu                         | `pricing.manage` | V2  |

### 7.3 Công thức và kho

| Chức năng                                                                       | Permission           | Quy tắc                                | GĐ  |
| ------------------------------------------------------------------------------- | -------------------- | -------------------------------------- | --- |
| CRUD nguyên liệu, đơn vị, quy đổi                                               | `stock_item.manage`  |                                        | MVP |
| CRUD công thức/định mức theo biến thể, hệ số theo size, nguyên liệu của topping | `recipe.manage`      | Sửa công thức không đổi giá vốn đơn cũ | MVP |
| Xem giá vốn, lãi gộp theo món                                                   | `report.profit.view` |                                        | MVP |
| Cấu hình thời điểm trừ kho (khi gửi bếp hoặc thanh toán)                        | `config.manage`      |                                        | MVP |
| Quản lý kho theo chi nhánh, ngưỡng tồn tối thiểu mặc định                       | `inventory.config`   |                                        | V2  |

### 7.4 Khuyến mãi và loyalty

| Chức năng                                                                    | Permission              | Quy tắc                         | GĐ  |
| ---------------------------------------------------------------------------- | ----------------------- | ------------------------------- | --- |
| CRUD đợt khuyến mãi, ngân sách, thời gian                                    | `promotion.manage`      |                                 | V2  |
| CRUD khuyến mãi: loại, điều kiện, hành động, mục tiêu, lịch, chi nhánh, kênh | `promotion.manage`      | Xem thử (preview) trước khi bật | V2  |
| Ưu tiên, cộng dồn, nhóm loại trừ                                             | `promotion.manage`      |                                 | V2  |
| Tạo voucher hàng loạt, giới hạn lượt dùng                                    | `promotion.manage`      |                                 | V2  |
| Xem hiệu quả khuyến mãi (lượt dùng, doanh thu, chi phí)                      | `report.promotion.view` |                                 | V2  |
| CRUD hạng, ngưỡng, quyền lợi, luật tích điểm, quà đổi                        | `loyalty.manage`        |                                 | V2  |
| Chiến dịch Zalo/SMS, phân khúc khách (RFM)                                   | `marketing.manage`      |                                 | V3  |
| Điều chỉnh điểm/ví thủ công                                                  | `loyalty.adjust`        | Bắt buộc lý do, ghi audit       | V2  |

### 7.5 Nhân viên và phân quyền

| Chức năng                                        | Permission        | Quy tắc                               | GĐ  |
| ------------------------------------------------ | ----------------- | ------------------------------------- | --- |
| CRUD nhân viên, đặt lại mật khẩu, khóa tài khoản | `user.manage`     | Không tự xóa/hạ quyền admin cuối cùng | MVP |
| CRUD role, gán permission cho role               | `role.manage`     | Role hệ thống không xóa được          | MVP |
| Gán role theo phạm vi chi nhánh                  | `user.manage`     | `branch_id` rỗng = toàn chuỗi         | MVP |
| Xem/thu hồi phiên đăng nhập, thiết bị            | `session.manage`  |                                       | V2  |
| Bắt buộc 2FA cho role nhạy cảm                   | `security.manage` |                                       | V2  |

### 7.6 Cấu hình

| Chức năng                                                             | Permission      | GĐ  |
| --------------------------------------------------------------------- | --------------- | --- |
| Quản lý tổ chức, chi nhánh (tạo, múi giờ, địa chỉ)                    | `org.manage`    | MVP |
| Cấu hình hệ thống, phương thức thanh toán, tài khoản ngân hàng/VietQR | `config.manage` | MVP |
| Cấu hình in: mẫu hóa đơn, máy in, trạm                                | `config.manage` | MVP |
| Định nghĩa cấu hình mới (`setting_definitions`), kế thừa phạm vi      | `config.manage` | V2  |
| Theme: màu, logo, font, ảnh nền trang QR                              | `theme.manage`  | V2  |
| Feature flag, bật/tắt module theo ngành                               | `flag.manage`   | V2  |
| Chọn preset ngành khi khởi tạo                                        | `org.manage`    | V2  |
| Quản lý bàn, QR in hàng loạt                                          | `branch.manage` | MVP |

### 7.7 Báo cáo và giám sát

| Chức năng                                                   | Permission           | GĐ  |
| ----------------------------------------------------------- | -------------------- | --- |
| Dashboard toàn chuỗi                                        | `report.org.view`    | V2  |
| So sánh chi nhánh: doanh thu, lãi, hao hụt, năng suất       | `report.org.view`    | V2  |
| Lãi gộp theo món/danh mục/chi nhánh                         | `report.profit.view` | MVP |
| Báo cáo khách hàng, loyalty, khuyến mãi                     | `report.org.view`    | V2  |
| Audit log toàn hệ thống, tìm theo người/thời gian/đối tượng | `audit.view`         | MVP |
| Luật cảnh báo, hàng chờ duyệt                               | `alert.manage`       | V2  |
| Xuất dữ liệu cho kế toán                                    | `report.export`      | V2  |
| Hỏi đáp báo cáo bằng AI                                     | `report.ai`          | V3  |

**Ràng buộc đặc biệt:** thao tác hủy dữ liệu (xóa vĩnh viễn, đặt lại hệ thống) không có; chỉ `deprecated`, ẩn hoặc ẩn danh. Luôn giữ ít nhất một Admin.

---

## 8. Hệ thống ngoài

| Hệ thống                             | Tương tác                    | Quy tắc                                                                               | GĐ  |
| ------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------- | --- |
| Ngân hàng / VietQR                   | Gửi webhook khi nhận tiền    | Xác thực chữ ký, idempotency, khớp số tiền + mã đơn; không khớp vào hàng chờ đối soát | MVP |
| Cổng thanh toán thẻ/ví điện tử       | Callback kết quả             | Tương tự                                                                              | V2  |
| App giao hàng (GrabFood, ShopeeFood) | Đẩy đơn vào, nhận trạng thái | Đơn vào danh sách chung, đánh dấu kênh                                                | V3  |
| Nhà cung cấp hóa đơn điện tử         | Phát hành hóa đơn            | Lưu mã tra cứu, xử lý lỗi và hủy hóa đơn                                              | V3  |
| Zalo/SMS/Email                       | Gửi thông báo, OTP           | Theo cấu hình và đồng ý của khách                                                     | V2  |

---

## 9. Luồng duyệt

Mọi yêu cầu cần duyệt dùng chung một cơ chế `approval_requests` (hiển thị trên web admin ở V2, trên app chủ ở V4).

| Yêu cầu                                           | Người tạo         | Người duyệt           | Điều kiện tự duyệt                                  | Hết hạn                           |
| ------------------------------------------------- | ----------------- | --------------------- | --------------------------------------------------- | --------------------------------- |
| Hủy món đã gửi bếp                                | Thu ngân          | Quản lý chi nhánh     | Chưa chế biến và trong 60 giây: tự duyệt (cấu hình) | Lên Admin sau thời gian cấu hình  |
| Hoàn tiền                                         | Thu ngân          | Quản lý chi nhánh     | Không                                               | Lên Admin                         |
| Giảm giá vượt mức                                 | Thu ngân          | Quản lý chi nhánh     | Không                                               |                                   |
| Chênh lệch két cuối ca                            | Hệ thống          | Quản lý chi nhánh     | Chênh nhỏ hơn ngưỡng: tự ghi nhận                   |                                   |
| Điều chỉnh/hủy kho vượt ngưỡng                    | Thủ kho/Chế biến  | Quản lý chi nhánh     | Dưới ngưỡng: tự ghi, vẫn audit                      |                                   |
| Chuyển kho giữa chi nhánh                         | Thủ kho gửi       | Thủ kho nhận xác nhận |                                                     |                                   |
| Điều chỉnh điểm/ví                                | Quản lý           | Admin                 | Không                                               |                                   |
| Món riêng chi nhánh mới hoặc sửa sau khi đã duyệt | Quản lý chi nhánh | Admin                 | Không                                               | Nhắc Admin sau thời gian cấu hình |

Quy tắc chung: người duyệt không được là người tạo; mọi quyết định ghi `audit_logs` (ai, khi nào, lý do); yêu cầu quá hạn leo thang theo cấu hình.

---

## 10. Quyết định phạm vi MVP

Các câu hỏi mở đã được chốt như sau. Mọi giá trị số là **mặc định có thể cấu hình** (`setting_definitions`), không viết cứng.

| #   | Câu hỏi                              | Quyết định                                                                                                                                                                                                                                                                                               | Lý do                                                                                           |
| --- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Khách tự thanh toán qua QR ở MVP?    | **Không.** MVP: khách bấm "yêu cầu thanh toán", thu ngân thu (có VietQR tại quầy). Khách tự trả bằng VietQR ở **V2**                                                                                                                                                                                     | Webhook ngân hàng và đối soát làm chắc ở quầy trước; giảm rủi ro khách rời đi khi chưa xác nhận |
| 2   | Trừ kho khi nào?                     | **Theo hành vi loại mặt hàng.** Món có công thức (`has_recipe`): trừ khi **gửi chế biến**. Hàng bán thẳng: trừ khi **thanh toán**. Ghi đè được bằng `inventory.deduct_on`                                                                                                                                | Pha chế tiêu hao nguyên liệu ngay khi làm; hàng bán lẻ chỉ ra khỏi kho khi bán xong             |
| 2a  | Hủy món đã trừ kho?                  | Chưa chế biến: dòng sổ cái **hoàn kho**. Đã chế biến: ghi **hao hụt**                                                                                                                                                                                                                                    | Phản ánh đúng thực tế                                                                           |
| 3   | Một người nhiều role cùng chi nhánh? | **Có, ngay MVP.** Quyền là hợp của các role; giao diện hiện các khu vực tương ứng                                                                                                                                                                                                                        | Quán nhỏ một người làm nhiều việc; mô hình `user_roles` đã hỗ trợ                               |
| 4   | Mức giảm tối đa của thu ngân         | **10%** đơn hàng (`discount.max_percent_cashier`)                                                                                                                                                                                                                                                        | Mức phổ biến, đủ cho xử lý tình huống nhỏ                                                       |
| 5   | Ngưỡng chênh két cần duyệt           | **50.000đ** (`shift.cash_variance_threshold`)                                                                                                                                                                                                                                                            | Đủ lớn để bỏ qua sai lệch tiền lẻ                                                               |
| 6   | Quản lý chi nhánh tạo khuyến mãi?    | **Có ở V2**, chỉ phạm vi chi nhánh mình, trong ngân sách đợt của Admin. MVP chỉ có giảm giá thủ công                                                                                                                                                                                                     | Khuyến mãi là V2; tránh chi nhánh tạo khuyến mãi chồng chéo                                     |
| 7   | Mang về / giao hàng ở MVP?           | **Mang về: MVP** (đơn không có bàn). **Giao hàng: V2** (địa chỉ, phí ship, người giao)                                                                                                                                                                                                                   | Mang về chỉ là kênh đơn giản; giao hàng kéo theo nhiều dữ liệu mới                              |
| 8   | Role Phục vụ riêng?                  | **Có, ngay MVP** (xem [§3b](#3b-phục-vụ))                                                                                                                                                                                                                                                                | Mô hình phục vụ cầm máy gọi món, thu ngân thu tiền rất phổ biến; chỉ là tập con quyền thu ngân  |
| 9   | Ai xem giá vốn, lãi gộp?             | **Chủ/Admin: mọi chi nhánh.** **Quản lý: mặc định không**, Admin cấp `report.profit.view` khi muốn                                                                                                                                                                                                       | Giá vốn là thông tin nhạy cảm kinh doanh                                                        |
| 10  | Nhiều thiết bị cùng sửa một đơn      | **Cho phép thêm đồng thời, chặn sửa xung đột.** Thêm món là các dòng mới (không đụng nhau). Sửa/xóa dòng và thao tác cả đơn (thanh toán, tách, gộp) dùng **optimistic locking** (`version`): ai lưu sau nhận lỗi `ORDER_VERSION_CONFLICT` và tải lại. Đơn mở được đồng bộ realtime tới các thiết bị khác | Không khóa cứng làm chậm giờ cao điểm, nhưng không mất dữ liệu                                  |

Bước tiếp theo: danh sách màn hình ([12-screens.md](12-screens.md)) → wireframe màn hình ưu tiên → issue GitHub → khung monorepo.
