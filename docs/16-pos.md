# Bán hàng tại quầy: bàn và đơn (tuần 3)

Kế hoạch: [02-features-roadmap.md](02-features-roadmap.md) tuần 3, [03-architecture.md](03-architecture.md) (mã đơn), [04-data-model.md](04-data-model.md) mục 3.5.

## 1. Đã có

| Thứ                 | Bảng / file                                                 | Ghi chú                                                                                     |
| ------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Bàn                 | `tables` (`code` duy nhất trong chi nhánh, `zone`, `seats`) | Trạng thái trống/có khách suy ra từ đơn đang mở, không lưu cột                              |
| Đơn                 | `orders`                                                    | Tại chỗ (`dine_in`, cần bàn) hoặc mang về (`takeaway`, không bàn)                           |
| Dòng món            | `order_items`, `order_item_modifiers`                       | Chụp lại tên, SKU, đơn giá, món thêm, thuế suất lúc thêm món; sửa catalog không đổi đơn     |
| Mã đơn              | `order_sequences` (`branch_id`, `day`)                      | `HN01-20261217-0042`, ngày theo múi giờ chi nhánh, tăng bằng một câu `INSERT … ON CONFLICT` |
| VAT theo chi nhánh  | `branches.prices_include_tax` (mặc định `true`)             | Chụp vào `orders.prices_include_tax` khi tạo đơn                                            |
| Tính thuế           | `packages/utils/src/tax.ts`                                 | Thuế từng dòng làm tròn nửa lên, tổng thuế = tổng thuế các dòng                             |
| Danh sách chi nhánh | `apps/api/src/modules/branches`                             | Chi nhánh người gọi làm việc (quyền toàn chuỗi → mọi chi nhánh)                             |
| API                 | `apps/api/src/modules/pos`                                  | Xem mục 2                                                                                   |
| Web                 | `apps/web/src/features/pos`, `#/pos`, `#/pos/orders/:id`    | Sơ đồ bàn, đơn mang về, màn bán hàng, hộp chọn biến thể/món thêm                            |

### Vòng đời đơn

`draft → confirmed → in_progress → ready → served → paid` là luồng mặc định, với nhánh `draft|confirmed → cancelled` và `paid → refunded`. Cấu hình `orderFlow.optionalSteps` của chi nhánh bật hoặc tắt cặp bước bếp (`in_progress`, `ready`) và bước phục vụ (`served`). Khi tắt bếp, đơn đi từ `confirmed` sang `served` nếu bước phục vụ bật. Đơn đang ở một bước vừa tắt đi tiếp đến bước bật kế tiếp. API trả 409 `ORDER_STEP_DISABLED` khi yêu cầu chuyển vào bước đã tắt. `paid`/`refunded` chờ tuần 5 (thanh toán).

- Món mới ở trạng thái `pending`. Gửi đơn chuyển mọi món `pending` sang `sent` với số đợt kế tiếp (1, 2...) và đưa đơn `draft` sang `confirmed` ở mọi chi nhánh.
- Chỉ sửa/xóa được món `pending`. Món đã gửi chỉ hủy theo cả đơn (cần `order.void`).
- Mỗi bàn chỉ có một đơn đang mở: index duy nhất một phần `uq_orders_open_table`. Mở bàn đang bận → 409 `CONFLICT`, `details.openOrderId` là đơn đang mở.
- `clientId` (UUID do client sinh) làm tạo đơn idempotent: gửi lại cùng `clientId` trả đơn cũ.

### Chuyển bàn, gộp đơn, tách bill

- **Chuyển bàn** (`POST /orders/:id/transfer`): đơn tại chỗ sang một bàn trống cùng chi nhánh. Đơn chính mang theo các bill đã tách của nó. Bàn đích đang bận → 409 `CONFLICT` kèm `openOrderId`.
- **Gộp đơn** (`POST /orders/:id/merge`): mọi dòng của đơn nguồn chuyển sang đơn đích, giữ nguyên id dòng. Số đợt gửi bếp của đơn nguồn được đánh lại sau các đợt của đơn đích. Đơn nguồn đóng với trạng thái `merged` và `merged_into_id`. Trạng thái đơn đích là trạng thái kém tiến độ hơn trong hai đơn (bỏ qua `draft`), để bếp không mất việc dở. Số khách được cộng dồn. Cần version của cả hai đơn.
- **Tách bill** (`POST /orders/:id/split`): chuyển một số dòng, hoặc một phần số lượng của dòng, sang một bill mới cùng bàn để thanh toán riêng. Dòng chuyển trọn giữ id; dòng chuyển một phần được chép thành dòng mới và cả hai được tính lại tiền và thuế. Phải còn ít nhất một dòng ở đơn gốc. Bill mới có `split_from_id` trỏ về đơn chính của bàn, cùng trạng thái, cùng chế độ VAT đã chụp và cùng số đợt.
- Một bàn có một **đơn chính** (`split_from_id` rỗng) và các bill tách. Index `uq_orders_open_table` chỉ áp lên đơn chính. `tables.openOrderIds` liệt kê mọi đơn đang mở của bàn (đơn chính trước).
- Gộp đơn chính vào một bill tách của nó: bill đó thành đơn chính, các bill tách còn lại trỏ về nó. Trong transaction, đơn nguồn được đóng trước vì index được kiểm tra theo từng câu lệnh.
- Ghi audit `order.transfer`, `order.merge`, `order.split`. Cả ba cần `order.edit`.

### Màn phục vụ

- `#/pos/serve` (P16 "Chờ bưng"): đơn `ready` của chi nhánh lên đầu, có nút "Đã phục vụ" (đổi trạng thái sang `served`, cần `order.send`). Đơn `in_progress` và `confirmed` hiện mờ, chỉ để xem. Tự làm mới 15 giây một lần cho tới khi có realtime ở tuần 4.
- Trạng thái "xong" hiện là theo **đơn**, chưa theo từng món: trạng thái từng món đến cùng màn bếp (tuần 4).
- Giao diện điện thoại (dưới 48rem): màn bán hàng chuyển giữa hai tab "Thực đơn" và "Đơn (N món)". Thanh điều hướng con của POS: "Sơ đồ bàn", "Chờ bưng". Đã kiểm tra ở 360×740: không tràn ngang.

### Khóa lạc quan

Mỗi lệnh sửa đơn gửi `version` client đang thấy. Lệch → 409 `ORDER_VERSION_CONFLICT`, `details.currentVersion`. Web tải lại đơn và báo "đơn vừa được người khác sửa". Ghi đơn và dòng món nằm trong một transaction có điều kiện `version`.

## 2. API

Tiền tố `/api/v1`. Ngoài quyền ở cột phải, service kiểm tra chi nhánh của đơn/bàn nằm trong phạm vi quyền: ngoài phạm vi hoặc tổ chức khác → 404.

| Method và đường dẫn                         | Quyền                                                            |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `GET /branches`                             | Đăng nhập                                                        |
| `GET /branches/:branchId/tables`            | `table.view`                                                     |
| `POST`, `PATCH /branches/:branchId/tables`  | `branch.manage`                                                  |
| `GET /branches/:branchId/floor-plan`        | `table.view`                                                     |
| `PUT /branches/:branchId/floor-plan`        | `branch.manage`                                                  |
| `GET /branches/:branchId/table-qr`          | `branch.manage`                                                  |
| `PUT /branches/:branchId/table-qr/settings` | `branch.manage`                                                  |
| `POST /branches/:branchId/tables/:id/qr`    | `branch.manage`                                                  |
| `GET /orders?branchId=`, `GET /orders/:id`  | `order.create`                                                   |
| `POST /orders`                              | `order.create`                                                   |
| `PATCH /orders/:id` (số khách, ghi chú)     | `order.edit`                                                     |
| `POST /orders/:id/items`                    | `order.create`                                                   |
| `PATCH`, `DELETE /orders/:id/items/:itemId` | `order.edit` (chỉ món `pending`; `DELETE` nhận `?version=`)      |
| `POST /orders/:id/send`                     | `order.send`                                                     |
| `POST /orders/:id/status`                   | `in_progress`, `ready`: `kitchen.update`; `served`: `order.send` |
| `POST /orders/:id/cancel`                   | đơn `draft`: `order.edit`; đơn `confirmed`: `order.void`         |

Gửi bếp, đổi trạng thái và hủy đơn ghi audit log (`order.send`, `order.status_change`, `order.cancel`).

Quyền mới: `table.view`, `order.edit`, `order.send` (Phục vụ trở lên), `branch.manage` (Quản lý chi nhánh, Chủ). Chạy lại `pnpm db:seed` để cập nhật vai trò có sẵn.

## 3. Kiểm tra

- Test HTTP với store trong bộ nhớ: `apps/api/src/modules/pos/*.http.test.ts` (tính thuế gồm/không gồm VAT, giới hạn món thêm, version cũ, món đã gửi, đợt gửi, quyền hủy, trạng thái bếp, phạm vi chi nhánh/tổ chức, bàn bận, `clientId`).
- Đã chạy tay trên PostgreSQL thật: tạo bàn, mở bàn, bàn bận 409, thêm món, gửi bếp, version cũ 409, 6 đơn tạo song song nhận số liên tiếp không trùng; và trên trình duyệt (1024×768) qua màn `#/pos`.
- Gộp/tách/chuyển: `bills.http.test.ts`; chạy tay trên PostgreSQL thật (tách một phần dòng, chuyển bàn kèm bill tách, chuyển vào bàn bận 409, gộp hai bàn có đánh lại đợt, gộp đơn chính vào bill tách của nó) và trên trình duyệt (hộp tách bill, chuyển sang bill mới, hộp chuyển bàn chỉ hiện bàn trống).

## 4. Chưa làm

- Web chưa hiện nút hủy đơn đã gửi bếp: session web chỉ có vai trò, chưa có danh sách quyền theo chi nhánh để biết người dùng có `order.void`.
- Màn quản lý bàn và cấu hình VAT chi nhánh trên web (API bàn đã có; đổi `prices_include_tax` chưa có API).
- Test tích hợp với DB thật trong CI (chung với các module khác).

## Thiết kế sơ đồ bàn (A51, P02b)

- Màn web `#/floor-editor` (nhóm Cấu hình, quyền `branch.manage`; người chỉ có `table.view` xem được ở chế độ chỉ xem).
- Dữ liệu: bảng `floor_zones` (tên, số cột/hàng 1–60, `decor` jsonb là tường/cửa/quầy) và `tables.zone_id`, `tables.layout` (`{ cells: [x, y][] }`). Cột `tables.zone` (chuỗi) vẫn giữ và được đồng bộ theo tên khu vực để POS chạy như cũ; bỏ cột này ở một bước contract sau. Migration `20261226000000_floor_zones_layout` tạo khu vực từ các giá trị `zone` đang có.
- `PUT /branches/:branchId/floor-plan` lưu cả sơ đồ trong một giao dịch và ghi audit. Bàn vắng trong payload: chưa từng có đơn thì xóa; từng có đơn thì `is_active=false`; đang có đơn mở thì 409 `CONFLICT` kèm mã bàn. Payload mang phiên bản đã đọc; lệch phiên bản → 409.
- Chưa làm: POS vẽ sơ đồ theo `layout`.

## In QR bàn (A51)

- Màn web `#/table-qr` (nhóm Cấu hình, quyền `branch.manage`). Chọn tối đa 100 bàn mỗi lần, lọc theo khu vực và mã bàn, tạo hoặc tạo lại mã từng bàn (tạo lại thì QR đã in hết dùng được, có hộp xác nhận), chọn khổ giấy (A4 6 hoặc 12 thẻ, thẻ để bàn), in nhiều trang bằng hộp thoại in của trình duyệt. "Tải PDF" cũng mở hộp thoại in: chọn "Lưu dưới dạng PDF".
- Dữ liệu: `tables.qr_token` (duy nhất, 16 byte ngẫu nhiên dạng base64url, 22 ký tự; null cho tới khi tạo) và `branches.qr_ordering_enabled` (mặc định tắt). `GET /branches/:branchId/table-qr` trả các bàn đang hoạt động kèm token và cờ `enabled`, phân trang tối đa 100. `POST /branches/:branchId/tables/:id/qr` tạo hoặc thay token. `PUT /branches/:branchId/table-qr/settings` bật hoặc tắt gọi món QR. Mọi thay đổi ghi audit, không ghi token.
- Địa chỉ trong QR là `<địa chỉ ứng dụng>#/t/<token>`: trang gọi món của khách (nhóm Q) chưa làm. Mẫu in (tiêu đề, dòng hướng dẫn, Wi-Fi, logo, khổ giấy) lưu theo chi nhánh trong trình duyệt, chưa lưu máy chủ.
