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

`draft → confirmed → in_progress → ready → served → paid`, nhánh phụ `draft|confirmed → cancelled`, `paid → refunded`. Bảng chuyển trạng thái là dữ liệu: `ORDER_STATUS_TRANSITIONS` trong `packages/contracts/src/pos-orders.ts`. `paid`/`refunded` chờ tuần 5 (thanh toán).

- Món mới ở trạng thái `pending`. "Gửi bếp" chuyển mọi món `pending` sang `sent` với số đợt kế tiếp (1, 2...), và đưa đơn `draft` sang `confirmed`.
- Chỉ sửa/xóa được món `pending`. Món đã gửi chỉ hủy theo cả đơn (cần `order.void`).
- Mỗi bàn chỉ có một đơn đang mở: index duy nhất một phần `uq_orders_open_table`. Mở bàn đang bận → 409 `CONFLICT`, `details.openOrderId` là đơn đang mở.
- `clientId` (UUID do client sinh) làm tạo đơn idempotent: gửi lại cùng `clientId` trả đơn cũ.

### Khóa lạc quan

Mỗi lệnh sửa đơn gửi `version` client đang thấy. Lệch → 409 `ORDER_VERSION_CONFLICT`, `details.currentVersion`. Web tải lại đơn và báo "đơn vừa được người khác sửa". Ghi đơn và dòng món nằm trong một transaction có điều kiện `version`.

## 2. API

Tiền tố `/api/v1`. Ngoài quyền ở cột phải, service kiểm tra chi nhánh của đơn/bàn nằm trong phạm vi quyền: ngoài phạm vi hoặc tổ chức khác → 404.

| Method và đường dẫn                         | Quyền                                                            |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `GET /branches`                             | Đăng nhập                                                        |
| `GET /branches/:branchId/tables`            | `table.view`                                                     |
| `POST`, `PATCH /branches/:branchId/tables`  | `branch.manage`                                                  |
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

## 4. Chưa làm

- Gộp/tách bill, chuyển bàn (phần còn lại của tuần 3).
- Giao diện phục vụ trên điện thoại.
- Web chưa hiện nút hủy đơn đã gửi bếp: session web chỉ có vai trò, chưa có danh sách quyền theo chi nhánh để biết người dùng có `order.void`.
- Màn quản lý bàn và cấu hình VAT chi nhánh trên web (API bàn đã có; đổi `prices_include_tax` chưa có API).
- Test tích hợp với DB thật trong CI (chung với các module khác).
