# Danh sách màn hình

Suy ra từ [11-role-features-detail.md](11-role-features-detail.md). Mỗi màn hình có mã để dùng trong wireframe, issue và route.

**Role:** KH = Khách, TV = Thành viên, PV = Phục vụ, TN = Thu ngân, CB = Chế biến, TK = Thủ kho, QL = Quản lý, AD = Chủ/Admin.
**Ưu tiên wireframe:** ★★★ thiết kế kỹ trước khi code, ★★ wireframe nhanh, ★ dựng thẳng bằng component dùng chung.

## 1. Bề mặt ứng dụng

| Bề mặt                      | Thiết bị                                     | Người dùng | Nằm ở                                           |
| --------------------------- | -------------------------------------------- | ---------- | ----------------------------------------------- |
| **POS**                     | Tablet ngang (chính), điện thoại cho phục vụ | TN, PV, QL | `apps/web` `/pos`                               |
| **KDS** (màn hình chế biến) | Tablet/màn lớn treo tường                    | CB         | `apps/web` `/kds`                               |
| **Gọi món QR**              | Điện thoại khách                             | KH         | `apps/web` `/t/:token` (bundle nhẹ, tách riêng) |
| **Thành viên**              | Điện thoại                                   | TV         | `apps/web` `/member` (V2)                       |
| **Quản trị**                | Máy tính, tablet                             | TK, QL, AD | `apps/web` `/admin`                             |
| **App chủ**                 | Điện thoại                                   | QL, AD     | `apps/mobile` (V4)                              |

```mermaid
flowchart LR
    Login[C01 Đăng nhập] --> Pick[C02 Chọn chi nhánh/khu vực]
    Pick -->|TN, PV| POS[POS]
    Pick -->|CB| KDS[KDS]
    Pick -->|TK, QL, AD| ADM[Quản trị]
    QR([Quét QR bàn]) --> QRApp[Gọi món QR]
    QRApp -.đơn mới.-> POS
    POS -.gửi bếp.-> KDS
    KDS -.món xong.-> POS
    POS -.yêu cầu duyệt.-> ADM
```

## 2. Màn hình chung (C)

| Mã  | Màn hình                                               | Role        | Nội dung chính                                                          | GĐ  | Ưu tiên |
| --- | ------------------------------------------------------ | ----------- | ----------------------------------------------------------------------- | --- | ------- |
| C01 | Đăng nhập                                              | Nhân viên   | Email/SĐT + mật khẩu; đăng nhập nhanh bằng PIN trên thiết bị đã đăng ký | MVP | ★★      |
| C02 | Chọn chi nhánh và khu vực làm việc                     | Nhân viên   | Hiện khi có nhiều chi nhánh hoặc nhiều role (POS / KDS / Quản trị)      | MVP | ★★      |
| C03 | Quên / đổi mật khẩu, đổi PIN                           | Nhân viên   |                                                                         | MVP | ★       |
| C04 | Hồ sơ cá nhân                                          | Nhân viên   | Thông tin, ngôn ngữ, thiết bị đăng nhập                                 | MVP | ★       |
| C05 | Trang lỗi: không có quyền, không tìm thấy, mất kết nối | Tất cả      | Trạng thái offline hiển thị rõ                                          | MVP | ★       |
| C06 | Trung tâm thông báo                                    | Nhân viên   | Món xong, gọi nhân viên, yêu cầu duyệt, cảnh báo                        | MVP | ★★      |
| C07 | Hộp duyệt tại chỗ (PIN quản lý)                        | TN, PV → QL | Quản lý nhập PIN trên máy thu ngân để duyệt ngay hủy món/giảm giá       | MVP | ★★★     |

## 3. POS (P): thu ngân, phục vụ

| Mã  | Màn hình                          | Role   | Nội dung chính                                                                                                                               | GĐ  | Ưu tiên |
| --- | --------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| P01 | Mở ca                             | TN     | Nhập tiền đầu ca, quầy/máy                                                                                                                   | MVP | ★★      |
| P02 | Sơ đồ bàn                         | TN, PV | Khu vực, bàn theo trạng thái (trống, có khách, chờ món, chờ thanh toán), thời gian ngồi, lọc khu                                             | MVP | ★★★     |
| P03 | Bán hàng (menu + giỏ)             | TN, PV | Danh mục, lưới món, tìm kiếm/mã vạch; giỏ bên phải: món, tùy chọn, số lượng, ghi chú, tổng; nút gửi bếp, thanh toán. Kênh: tại chỗ / mang về | MVP | ★★★     |
| P04 | Chọn món chi tiết (hộp thoại)     | TN, PV | Biến thể (size), nhóm tùy chọn có min/max, topping, ghi chú, dị ứng, số lượng, giá cập nhật                                                  | MVP | ★★★     |
| P05 | Chi tiết đơn của bàn              | TN, PV | Các lô đã gửi, trạng thái từng món, lịch sử; thao tác: thêm món, yêu cầu hủy, chuyển bàn, gộp, tách, in tạm tính                             | MVP | ★★★     |
| P06 | Tách bill                         | TN     | Kéo món sang bill con, chia theo người, chia đều; tổng kiểm tra khớp                                                                         | MVP | ★★      |
| P07 | Gộp bàn / chuyển bàn              | TN, PV | Chọn bàn đích trên sơ đồ thu nhỏ                                                                                                             | MVP | ★★      |
| P08 | Thanh toán                        | TN     | Tổng, giảm giá thủ công (trong mức), nhiều phương thức, bàn phím tiền nhanh, tiền thối                                                       | MVP | ★★★     |
| P09 | Chờ chuyển khoản / VietQR         | TN     | Mã QR, số tiền, nội dung, trạng thái chờ webhook, xác nhận thủ công kèm lý do                                                                | MVP | ★★      |
| P10 | Hoàn tất và hóa đơn               | TN     | In, gửi, in lại (bản sao)                                                                                                                    | MVP | ★★      |
| P11 | Hàng chờ đơn QR và gọi nhân viên  | TN, PV | Đơn khách tự gọi chờ xác nhận/từ chối, yêu cầu từ bàn                                                                                        | MVP | ★★      |
| P12 | Đơn mang về                       | TN     | Danh sách đơn mang về đang mở, số thứ tự, trạng thái                                                                                         | MVP | ★★      |
| P13 | Lịch sử đơn trong ca/ngày         | TN     | Tìm, xem, in lại, yêu cầu hoàn tiền                                                                                                          | MVP | ★       |
| P14 | Báo hết món nhanh                 | TN, PV | Bật/tắt "tạm hết" theo món                                                                                                                   | MVP | ★       |
| P15 | Chốt ca                           | TN     | Số dự kiến theo phương thức, nhập tiền đếm thực tế, chênh lệch, gửi duyệt nếu vượt ngưỡng                                                    | MVP | ★★      |
| P16 | Trạng thái món theo bàn (phục vụ) | PV     | Món đã xong chờ bưng, đánh dấu đã phục vụ                                                                                                    | MVP | ★★      |
| P17 | Tìm / gắn khách thành viên        | TN     | Tìm SĐT, quét QR thành viên, tạo nhanh, xem hạng/điểm                                                                                        | V2  | ★★      |
| P18 | Thu chi trong ca                  | TN     | Rút tiền, bù két, lý do                                                                                                                      | V2  | ★       |
| P19 | Đơn giao hàng                     | TN     | Địa chỉ, phí ship, người giao, trạng thái                                                                                                    | V2  | ★★      |
| P20 | Đổi trả hàng [M bán lẻ]           | TN     | Tra đơn, chọn món trả, hoàn tiền/đổi                                                                                                         | V2  | ★★      |

## 4. KDS (K): chế biến

| Mã  | Màn hình                          | Role | Nội dung chính                                                                                                                                            | GĐ  | Ưu tiên |
| --- | --------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| K01 | Chọn trạm                         | CB   | Bếp, bar, đóng gói; nhớ trên thiết bị                                                                                                                     | MVP | ★       |
| K02 | Hàng đợi chế biến                 | CB   | Thẻ đơn theo cột (mới, đang làm, xong) hoặc lưới; bàn/số thứ tự, thời gian chờ đổi màu, tùy chọn, ghi chú, dị ứng nổi bật; chạm để đổi trạng thái; âm báo | MVP | ★★★     |
| K03 | Chi tiết đơn / món                | CB   | Toàn bộ món của đơn ở trạm, công thức (không giá vốn, V2)                                                                                                 | MVP | ★★      |
| K04 | Đã xong gần đây                   | CB   | Hoàn tác thao tác nhầm, gọi lại món                                                                                                                       | MVP | ★       |
| K05 | Báo hết nguyên liệu / ghi hao hụt | CB   | Chọn nguyên liệu, món bị ảnh hưởng                                                                                                                        | MVP | ★★      |
| K06 | Thống kê trạm                     | CB   | Số món, thời gian trung bình trong ca                                                                                                                     | V2  | ★       |

## 5. Gọi món QR (Q): khách

| Mã  | Màn hình                     | Role | Nội dung chính                                        | GĐ  | Ưu tiên |
| --- | ---------------------------- | ---- | ----------------------------------------------------- | --- | ------- |
| Q01 | Chào mừng                    | KH   | Tên quán, bàn, theme chi nhánh, ngôn ngữ              | MVP | ★★      |
| Q02 | Menu                         | KH   | Danh mục dạng tab cuộn, món, "tạm hết", tìm kiếm, lọc | MVP | ★★★     |
| Q03 | Chi tiết món                 | KH   | Ảnh, mô tả, biến thể, tùy chọn, topping, ghi chú      | MVP | ★★★     |
| Q04 | Giỏ hàng                     | KH   | Món, sửa trước khi gửi, tổng tạm tính, gửi đơn        | MVP | ★★★     |
| Q05 | Đã gửi đơn                   | KH   | Xác nhận, chờ nhân viên xác nhận                      | MVP | ★       |
| Q06 | Đơn của bàn                  | KH   | Trạng thái từng món, gọi thêm, gọi nhân viên          | MVP | ★★      |
| Q07 | Bill và yêu cầu thanh toán   | KH   | Tổng, khuyến mãi, nút yêu cầu thanh toán              | MVP | ★★      |
| Q08 | Phiên hết hạn / bàn đã đóng  | KH   | Hướng dẫn quét lại                                    | MVP | ★       |
| Q09 | Nhập SĐT thành viên, voucher | KH   | OTP khi dùng điểm                                     | V2  | ★★      |
| Q10 | Tự thanh toán VietQR         | KH   | Mã QR, trạng thái, hóa đơn                            | V2  | ★★      |

## 6. Thành viên (M)

| Mã  | Màn hình                                 | Nội dung chính                        | GĐ  | Ưu tiên |
| --- | ---------------------------------------- | ------------------------------------- | --- | ------- |
| M01 | Đăng nhập bằng SĐT + OTP, đồng ý dữ liệu |                                       | V2  | ★★      |
| M02 | Thẻ thành viên                           | QR, hạng, tiến độ lên hạng, quyền lợi | V2  | ★★      |
| M03 | Điểm và lịch sử điểm                     | Hạn dùng                              | V2  | ★       |
| M04 | Đổi quà                                  | Danh sách quà, xác nhận đổi           | V2  | ★★      |
| M05 | Voucher của tôi                          |                                       | V2  | ★       |
| M06 | Lịch sử đơn, hóa đơn                     |                                       | V2  | ★       |
| M07 | Hồ sơ và quyền dữ liệu                   | Sửa, yêu cầu xóa                      | V2  | ★       |
| M08 | Ví: số dư, nạp, lịch sử                  |                                       | V3  | ★★      |
| M09 | Giới thiệu bạn bè                        |                                       | V3  | ★       |

## 7. Quản trị (A): thủ kho, quản lý, chủ

Bố cục chung: thanh bên theo nhóm, bộ chọn chi nhánh (chỉ chi nhánh được phép), danh sách dùng `DataTable`, form dùng `DynamicForm` khi có định nghĩa.

### 7.1 Tổng quan và vận hành

| Mã  | Màn hình       | Role   | Nội dung chính                                                                        | GĐ  | Ưu tiên |
| --- | -------------- | ------ | ------------------------------------------------------------------------------------- | --- | ------- |
| A01 | Tổng quan      | QL, AD | Doanh thu hôm nay, số đơn, so sánh, ca đang mở, cảnh báo, yêu cầu chờ duyệt           | MVP | ★★      |
| A02 | Hàng chờ duyệt | QL, AD | Hủy món, hoàn tiền, giảm giá, chênh két, điều chỉnh kho; duyệt/từ chối kèm lý do      | MVP | ★★      |
| A03 | Danh sách đơn  | QL, AD | Lọc theo ngày, ca, kênh, trạng thái, chi nhánh                                        | MVP | ★       |
| A04 | Chi tiết đơn   | QL, AD | Dòng món (snapshot), giảm giá, thanh toán, dòng thời gian thao tác (audit), hoàn tiền | MVP | ★★      |
| A05 | Ca và đối soát | QL, AD | Danh sách ca, chi tiết tiền theo phương thức, chênh lệch                              | MVP | ★       |

### 7.2 Catalog

| Mã  | Màn hình                    | Role                             | Nội dung chính                                                                                                                                                                                                                  | GĐ  | Ưu tiên |
| --- | --------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------- |
| A10 | Loại mặt hàng và thuộc tính | AD                               | Danh sách loại; trình tạo thuộc tính (tên, kiểu, lựa chọn, bắt buộc, lọc được); bật hành vi (công thức, lô, serial)                                                                                                             | MVP | ★★★     |
| A11 | Danh mục                    | AD                               | Cây kéo thả, tag                                                                                                                                                                                                                | MVP | ★       |
| A12 | Danh sách sản phẩm          | AD, QL                           | Lọc theo loại, danh mục, thuộc tính, trạng thái; bật/tắt theo chi nhánh. Nút xóa chỉ hiện với món chưa từng bán, món đã bán có "Ngừng bán" / "Bán lại". V2: lọc "Toàn chuỗi / Riêng chi nhánh", nhãn trạng thái Nháp, Chờ duyệt | MVP | ★★      |
| A13 | Chi tiết sản phẩm           | AD, QL (V2: món riêng chi nhánh) | Tab: thông tin + thuộc tính động, biến thể, tùy chọn/topping, giá theo chi nhánh, công thức, chi nhánh bán. V2: phạm vi (toàn chuỗi/riêng chi nhánh), nút "Gửi duyệt", với Admin thêm "Duyệt", "Từ chối", "Nâng lên toàn chuỗi" | MVP | ★★★     |
| A14 | Nhóm tùy chọn và topping    | AD                               | Giá cộng thêm, min/max, nguyên liệu tiêu hao                                                                                                                                                                                    | MVP | ★★      |
| A15 | Bảng giá                    | AD                               | Giá chung, giá chi nhánh, hiệu lực thời gian                                                                                                                                                                                    | MVP | ★★      |
| A16 | Import sản phẩm             | AD                               | Tải file, xem trước, lỗi theo dòng                                                                                                                                                                                              | V2  | ★       |

### 7.3 Kho

| Mã  | Màn hình                      | Role       | Nội dung chính                                                      | GĐ  | Ưu tiên |
| --- | ----------------------------- | ---------- | ------------------------------------------------------------------- | --- | ------- |
| A20 | Tồn kho                       | TK, QL, AD | Tồn theo chi nhánh, cảnh báo sắp hết, lọc                           | MVP | ★★      |
| A21 | Thẻ kho (sổ cái mặt hàng)     | TK, QL, AD | Các dòng nhập/xuất/điều chỉnh, tham chiếu chứng từ                  | MVP | ★       |
| A22 | Nguyên liệu và đơn vị quy đổi | AD         |                                                                     | MVP | ★       |
| A23 | Phiếu nhập                    | TK         | Danh sách và form: nhà cung cấp, dòng hàng, đơn giá, lô/hạn         | MVP | ★★      |
| A24 | Phiếu xuất / hủy              | TK         | Lý do, gửi duyệt nếu vượt ngưỡng                                    | MVP | ★       |
| A25 | Kiểm kê                       | TK         | Tạo đợt, nhập số thực tế (thân thiện tablet), chênh lệch, gửi duyệt | MVP | ★★      |
| A26 | Chuyển kho                    | TK         | Gửi, nhận, chênh lệch                                               | V2  | ★★      |
| A27 | Nhà cung cấp và công nợ       | TK, AD     |                                                                     | V2  | ★       |
| A28 | Đặt hàng nhà cung cấp         | TK         | Gợi ý theo tồn tối thiểu                                            | V2  | ★       |

### 7.4 Khuyến mãi, khách hàng, loyalty

| Mã  | Màn hình             | Role   | Nội dung chính                                                                                         | GĐ  | Ưu tiên |
| --- | -------------------- | ------ | ------------------------------------------------------------------------------------------------------ | --- | ------- |
| A30 | Đợt khuyến mãi       | AD     | Thời gian, ngân sách, khuyến mãi trong đợt                                                             | V2  | ★       |
| A31 | Danh sách khuyến mãi | AD, QL | Trạng thái, phạm vi, lượt dùng                                                                         | V2  | ★       |
| A32 | Trình tạo khuyến mãi | AD, QL | Chọn loại, điều kiện, hành động, mục tiêu, lịch, chi nhánh, ưu tiên/cộng dồn; **xem thử trên giỏ mẫu** | V2  | ★★★     |
| A33 | Voucher              | AD     | Tạo hàng loạt, giới hạn, xuất mã                                                                       | V2  | ★       |
| A34 | Khách hàng           | QL, AD | Danh sách, tìm kiếm, phân khúc                                                                         | V2  | ★       |
| A35 | Chi tiết khách       | QL, AD | Hồ sơ (che dữ liệu nhạy cảm), hạng, điểm, ví, đơn, điều chỉnh có lý do                                 | V2  | ★★      |
| A36 | Cấu hình loyalty     | AD     | Hạng, ngưỡng, luật tích điểm, quà đổi                                                                  | V2  | ★★      |

### 7.5 Nhân sự và phân quyền

| Mã  | Màn hình           | Role | Nội dung chính                                                      | GĐ  | Ưu tiên |
| --- | ------------------ | ---- | ------------------------------------------------------------------- | --- | ------- |
| A40 | Nhân viên          | AD   | Danh sách, tạo, khóa, đặt lại mật khẩu/PIN, gán role theo chi nhánh | MVP | ★★      |
| A41 | Role và permission | AD   | Ma trận role × permission, tạo role mới                             | MVP | ★★      |
| A42 | Xếp ca, chấm công  | QL   | Lịch tuần, đổi ca, công                                             | V2  | ★★      |

### 7.6 Chi nhánh và cấu hình

| Mã  | Màn hình                                 | Role   | Nội dung chính                                                        | GĐ  | Ưu tiên |
| --- | ---------------------------------------- | ------ | --------------------------------------------------------------------- | --- | ------- |
| A50 | Chi nhánh                                | AD     | Danh sách, múi giờ, địa chỉ, giờ mở cửa                               | MVP | ★       |
| A51 | Thiết kế sơ đồ bàn và in QR              | QL, AD | Kéo thả bàn theo khu, in QR hàng loạt                                 | MVP | ★★★     |
| A52 | Trạm chế biến và máy in                  | QL, AD | Trạm, danh mục định tuyến, máy in                                     | MVP | ★★      |
| A53 | Phương thức thanh toán, tài khoản VietQR | AD     |                                                                       | MVP | ★       |
| A54 | Mẫu hóa đơn                              | AD, QL | Xem trước bản in                                                      | MVP | ★★      |
| A55 | Cấu hình hệ thống                        | AD, QL | Form sinh từ `setting_definitions`, theo phạm vi, xem giá trị kế thừa | V2  | ★★      |
| A56 | Theme                                    | AD     | Màu, logo, font, xem trước POS và trang QR, kiểm tra tương phản       | V2  | ★★      |
| A57 | Module và feature flag                   | AD     | Bật/tắt module theo ngành, theo chi nhánh                             | V2  | ★       |

### 7.7 Báo cáo và giám sát

| Mã  | Màn hình          | Role       | Nội dung chính                                         | GĐ  | Ưu tiên |
| --- | ----------------- | ---------- | ------------------------------------------------------ | --- | ------- |
| A60 | Báo cáo doanh thu | QL, AD     | Theo ngày/giờ/ca/phương thức, so sánh kỳ               | MVP | ★★      |
| A61 | Báo cáo món       | QL, AD     | Bán chạy, theo danh mục; lãi gộp nếu có quyền          | MVP | ★       |
| A62 | Báo cáo kho       | TK, QL, AD | Nhập xuất tồn, hao hụt                                 | MVP | ★       |
| A63 | Báo cáo kiểm soát | QL, AD     | Hủy món, hoàn tiền, giảm giá, chênh két theo nhân viên | MVP | ★       |
| A64 | So sánh chi nhánh | AD         |                                                        | V2  | ★★      |
| A65 | Audit log         | QL, AD     | Tìm theo người, thời gian, đối tượng                   | MVP | ★       |
| A66 | Luật cảnh báo     | AD         | Ngưỡng, kênh nhận                                      | V2  | ★       |

## 8. App chủ (O): V4

| Mã  | Màn hình                 | Nội dung chính                       |
| --- | ------------------------ | ------------------------------------ |
| O01 | Đăng nhập, sinh trắc học |                                      |
| O02 | Tổng quan toàn chuỗi     | Doanh thu, số đơn, so sánh           |
| O03 | Chi tiết chi nhánh       | Doanh thu theo giờ, ca đang mở       |
| O04 | Duyệt yêu cầu            | Danh sách và chi tiết, duyệt/từ chối |
| O05 | Cảnh báo                 | Danh sách, chi tiết                  |
| O06 | Tồn thấp                 | Theo chi nhánh                       |
| O07 | Cài đặt thông báo        |                                      |

## 9. Tổng hợp

| Bề mặt     | MVP    | V2     | V3    | V4    |
| ---------- | ------ | ------ | ----- | ----- |
| Chung      | 7      |        |       |       |
| POS        | 16     | 4      |       |       |
| KDS        | 5      | 1      |       |       |
| Gọi món QR | 8      | 2      |       |       |
| Thành viên |        | 7      | 2     |       |
| Quản trị   | 29     | 17     |       |       |
| App chủ    |        |        |       | 7     |
| **Tổng**   | **65** | **31** | **2** | **7** |

## 10. Thứ tự thiết kế

**Đợt 1: wireframe kỹ (★★★)**, quyết định trải nghiệm cốt lõi:

1. P03 Bán hàng + P04 Chọn món chi tiết
2. P08 Thanh toán
3. P02 Sơ đồ bàn + P05 Chi tiết đơn
4. K02 Hàng đợi chế biến
5. Q02 Menu, Q03 Chi tiết món, Q04 Giỏ hàng (điện thoại)
6. C07 Hộp duyệt tại chỗ
7. A10 Loại mặt hàng và thuộc tính + A13 Chi tiết sản phẩm (form động)
8. A51 Thiết kế sơ đồ bàn

**Đợt 2: wireframe nhanh (★★)**: các màn còn lại của luồng bán hàng một ngày (mở ca → bán → chốt ca), kho cơ bản, nhân viên/role.

**Đợt 3: không cần wireframe (★)**: danh sách, báo cáo, cấu hình đơn giản, dựng bằng component dùng chung.

## 11. Component dùng chung suy ra từ danh sách màn hình

| Component                                            | Dùng ở                  |
| ---------------------------------------------------- | ----------------------- |
| `DataTable` (lọc, sắp xếp, phân trang, chọn nhiều)   | Hầu hết màn A           |
| `DynamicForm` (sinh từ JSON Schema)                  | A10, A13, A55, A32      |
| `MoneyInput`, `MoneyText`, `NumericKeypad`           | P08, P15, A23, A15      |
| `ProductTile`, `CategoryTabs`, `ProductOptionPicker` | P03, P04, Q02, Q03      |
| `OrderLineList`                                      | P03, P05, Q04, Q06, A04 |
| `StatusBadge` (đơn, món, bàn, ca)                    | P02, K02, A03           |
| `FloorPlan` (xem và chỉnh)                           | P02, P07, A51           |
| `ApprovalDialog` (PIN, lý do)                        | C07, A02                |
| `BranchSwitcher`, `PermissionGate`                   | Quản trị, POS           |
| `EmptyState`, `ErrorState`, `OfflineBanner`          | Mọi màn                 |
| `Timeline` (audit)                                   | A04, A21, A35           |
| `QrDisplay`                                          | P09, Q10, A51           |
