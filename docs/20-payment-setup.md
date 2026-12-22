# Cấu hình thanh toán (A53)

Mock đã duyệt: [design/mockups/a53-payments.html](design/mockups/a53-payments.html). Bước 11 của [kế hoạch màn hình](design/screen-plan.md).

## 1. Đã có

| Thứ         | Bảng / file                                                           | Ghi chú                                                                                                                                 |
| ----------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Bảng        | `bank_accounts`, `branch_payment_methods`, `payment_settings`         | Migration `20261230000000_payment_setup`                                                                                                |
| Phương thức | `branch_payment_methods`                                              | Một dòng cho mỗi chi nhánh và phương thức (UNIQUE). Chưa có dòng nghĩa là giá trị mặc định: chỉ tiền mặt bật, thẻ bắt buộc mã giao dịch |
| Luật CHECK  | `branch_payment_methods`                                              | Tiền mặt luôn bật, ví nội bộ luôn tắt, chỉ chuyển khoản và VietQR có tài khoản, tiền tố chỉ chữ không dấu và số, tối đa 8 ký tự         |
| Tài khoản   | `bank_accounts`                                                       | Của cả tổ chức. Không trùng ngân hàng + số tài khoản. Số 6–19 chữ số, tên viết hoa không dấu (CHECK). Tối đa 20 tài khoản               |
| Làm tròn    | `payment_settings`                                                    | Một dòng cho tổ chức: 0, 100, 500 hoặc 1.000 đ, gần nhất / xuống / lên. Chưa có dòng nghĩa là không làm tròn                            |
| Contract    | `packages/contracts/src/payment-setup.ts`, `payment-vietqr.ts`        | Zod cho cấu hình; danh sách ngân hàng kèm mã BIN NAPAS (`VIETQR_BANKS`); `vietQrPayload` tạo chuỗi VietQR (EMVCo, CRC-16)               |
| Tiền        | `packages/utils/src/money.ts`                                         | `roundToUnit` làm tròn số tiền khách trả theo đơn vị                                                                                    |
| API         | `apps/api/src/modules/payments`                                       | Xem mục 2                                                                                                                               |
| Audit       | `payment_method.*`, `payment_settings.update`, `bank_account.*`       | Ghi trong cùng transaction với thay đổi                                                                                                 |
| Web         | `apps/web/src/features/payments`, `#/payments`, `#/payments/accounts` | Hai tab Phương thức / Tài khoản nhận tiền. Mã VietQR xem trước 10.000 đ quét được bằng app ngân hàng                                    |

Các loại phương thức (`PAYMENT_METHOD_KINDS`: tiền mặt, chuyển khoản, VietQR, thẻ, ví nội bộ) là danh sách của hệ thống vì mỗi loại cần code riêng ở quầy. Chi nhánh chỉ bật tắt, sắp thứ tự và cấu hình. Thêm một ngân hàng là thêm một dòng vào `VIETQR_BANKS`.

## 2. API

Mọi thao tác ghi khóa dòng tổ chức, đọc lại cấu hình, ghi, rồi trả **toàn bộ cấu hình** (`paymentSetupSchema`): tài khoản, làm tròn và phương thức của từng chi nhánh.

| Endpoint                                                | Quyền           | Ghi chú                                                        |
| ------------------------------------------------------- | --------------- | -------------------------------------------------------------- |
| `GET /payment-setup`                                    | `payment.take`  | Chỉ chi nhánh trong phạm vi người gọi                          |
| `PUT /payment-setup/rounding`                           | `config.manage` | Áp dụng cả tổ chức                                             |
| `PUT /branches/:branchId/payment-methods/:kind/enabled` | `config.manage` | Bật hoặc tắt một phương thức ở chi nhánh                       |
| `PUT /branches/:branchId/payment-methods/:kind`         | `config.manage` | Tài khoản, tiền tố, xác nhận thủ công, bắt buộc mã giao dịch   |
| `PUT /branches/:branchId/payment-methods/order`         | `config.manage` | `kinds` phải đủ mọi phương thức, không lặp                     |
| `POST /bank-accounts`                                   | `config.manage` |                                                                |
| `PUT /bank-accounts/:id`                                | `config.manage` | Khoản thu sẽ chụp lại tài khoản lúc thu tiền                   |
| `DELETE /bank-accounts/:id`                             | `config.manage` | Không cho khi còn phương thức của chi nhánh nào dùng tài khoản |

Thanh toán là cấu hình toàn tổ chức: mọi thao tác ghi cần `config.manage` **toàn tổ chức**. Quản lý chi nhánh có `config.manage` trong chi nhánh nhận 403 và chỉ xem. Chi nhánh không thuộc tổ chức trả 404. Tài khoản không thuộc tổ chức trả 400 `VALIDATION_FAILED`. Thẻ không có tài khoản và tiền tố: server luôn lưu rỗng. Lỗi 409 `CONFLICT` có `details.reason`:

| `reason`           | Khi nào                                                    |
| ------------------ | ---------------------------------------------------------- |
| `no_account`       | Bật chuyển khoản hoặc VietQR khi tổ chức chưa có tài khoản |
| `always_on`        | Tắt tiền mặt                                               |
| `unavailable`      | Bật ví nội bộ (V2)                                         |
| `not_configurable` | Cấu hình tiền mặt hoặc ví                                  |
| `account_taken`    | Trùng ngân hàng + số tài khoản                             |
| `account_in_use`   | Xóa tài khoản còn được dùng                                |
| `limit_reached`    | Đã đủ 20 tài khoản                                         |

VietQR bật mà chưa chọn tài khoản vẫn lưu được; màn báo POS sẽ ẩn VietQR cho tới khi chọn tài khoản.

## 3. Chưa làm

- Thu tiền ở POS (bảng `payments`, tiền thừa, mã VietQR theo đơn, xác nhận thủ công kèm mã giao dịch, phần chênh lệch làm tròn ghi vào đơn): tuần 5 của lộ trình.
- Chặn tắt chuyển khoản khi còn đơn đang chờ chuyển khoản (mock có): cần bảng `payments`, làm cùng phần thu tiền.
- Xác nhận tiền về tự động qua webhook ngân hàng.
- Ví nội bộ (V2): hiện trong danh sách nhưng không bật được.
- Cấu hình chung theo `setting_definitions` ([06-config-theme.md](06-config-theme.md)) chưa có; làm tròn đang ở bảng riêng `payment_settings`.
- Bộ test tích hợp chạy khi có `PAYMENTS_TEST_DATABASE_URL` (DB PostgreSQL đã chạy migration); CI chưa cấp DB này.
