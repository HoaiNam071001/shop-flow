# Trạm chế biến và máy in (A52)

Mock đã duyệt: [design/mockups/a52-stations.html](design/mockups/a52-stations.html). Bước 10 của [kế hoạch màn hình](design/screen-plan.md).

## 1. Đã có

| Thứ           | Bảng / file                                                           | Ghi chú                                                                                                                                   |
| ------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Bảng          | `printers`, `kitchen_stations`, `kitchen_station_routes`              | Migration `20261228000000_kitchen_stations_printers`. Mọi bảng có `organization_id`, `branch_id`                                          |
| Luật          | `kitchen_station_routes`                                              | Mỗi dòng trỏ đúng một loại mặt hàng **hoặc** một danh mục (CHECK). Một mục chỉ thuộc một trạm trong chi nhánh (UNIQUE)                    |
| Trạm mặc định | `kitchen_stations.is_default`                                         | Tối đa một trạm mỗi chi nhánh (index một phần), luôn đang dùng (CHECK). Trạm đầu tiên tạo ra tự thành mặc định                            |
| Màu trạm      | `kitchen_stations.color`                                              | Mã `#rrggbb` chữ thường (CHECK, migration `20261229000000_kitchen_station_hex_color`). Màn gợi ý 8 màu từ token `--cat-*` cộng ô Màu khác |
| Hành vi       | `product_types.behaviors.needs_prep`                                  | "Cần chế biến" trong A10. Chỉ loại mặt hàng bật cờ này mới gán được vào trạm. Dữ liệu demo bật cho Đồ uống, Đồ ăn                         |
| Contract      | `packages/contracts/src/kitchen-stations.ts`, `kitchen-routing.ts`    | Zod cho trạm, máy in, toàn bộ cấu hình; `resolveStation` chọn trạm cho một món                                                            |
| API           | `apps/api/src/modules/kitchen`                                        | Xem mục 2                                                                                                                                 |
| Audit         | `kitchen_station.*`, `printer.*`                                      | Ghi trong cùng transaction với thay đổi                                                                                                   |
| Web           | `apps/web/src/features/stations`, `#/stations`, `#/stations/printers` | Hai tab Trạm / Máy in; người không có `branch.manage` chỉ xem                                                                             |

## 2. API

Mọi thao tác ghi khóa dòng chi nhánh, đọc lại cấu hình, ghi, rồi trả **toàn bộ cấu hình** của chi nhánh (`kitchenSetupSchema`). Danh sách có giới hạn theo chi nhánh (30 trạm, 20 máy in) nên không phân trang.

| Endpoint                                      | Quyền           | Ghi chú                                                                    |
| --------------------------------------------- | --------------- | -------------------------------------------------------------------------- |
| `GET /branches/:branchId/kitchen-setup`       | `menu.view`     | Trạm (theo thứ tự), máy in, `defaultStationId`                             |
| `POST /branches/:branchId/stations`           | `branch.manage` | Mục đang thuộc trạm khác chuyển sang trạm mới                              |
| `PUT /branches/:branchId/stations/:id`        | `branch.manage` | Ghi đè cả trạm, kể cả danh sách luật                                       |
| `PUT /branches/:branchId/stations/:id/active` | `branch.manage` | Ngừng dùng giữ nguyên luật; món đi tiếp theo luật sau cho tới khi dùng lại |
| `PUT /branches/:branchId/stations/order`      | `branch.manage` | `ids` phải là đúng danh sách trạm hiện có                                  |
| `PUT /branches/:branchId/stations/default`    | `branch.manage` | Trạm phải đang dùng                                                        |
| `POST /branches/:branchId/printers`           | `branch.manage` | LAN cần IP và cổng; USB / Bluetooth không có địa chỉ                       |
| `PUT /branches/:branchId/printers/:id`        | `branch.manage` |                                                                            |
| `DELETE /branches/:branchId/printers/:id`     | `branch.manage` | Không cho khi còn trạm in ra máy này                                       |

Chi nhánh ngoài phạm vi người gọi trả 404. Id không dùng được (máy in của chi nhánh khác, loại mặt hàng chưa bật "Cần chế biến", danh mục của tổ chức khác) trả 400 `VALIDATION_FAILED`, `details` liệt kê theo trường. Lỗi 409 `CONFLICT` có `details.reason`:

| `reason`          | Khi nào                                                                 |
| ----------------- | ----------------------------------------------------------------------- |
| `name_taken`      | Trùng tên trạm hoặc máy in trong chi nhánh (không phân biệt hoa thường) |
| `limit_reached`   | Đã đủ 30 trạm hoặc 20 máy in                                            |
| `default_station` | Ngừng trạm mặc định, hoặc đặt trạm đang ngừng làm mặc định              |
| `printer_in_use`  | Xóa máy in còn gán cho trạm                                             |
| `order_mismatch`  | Danh sách sắp xếp không khớp danh sách trạm hiện tại                    |

## 3. Chọn trạm cho một món

`resolveStation` (contracts) chọn theo thứ tự: trạm riêng của sản phẩm → danh mục gần nhất có luật (đi ngược lên danh mục cha) → loại mặt hàng → trạm mặc định. Trạm đang ngừng bị bỏ qua. Trả `null` khi chi nhánh chưa có trạm nào đang dùng.

## 4. Chưa làm

- Trạm riêng của sản phẩm (tab Chế biến trong A13) và ghi trạm vào món khi gửi bếp: bước 17 (KDS).
- In thật (phiếu bếp, hóa đơn, nút "In thử"): cần thiết bị đã đăng ký ở chi nhánh (bước 1b). Nút "In thử" đang hiện nhưng bị khóa.
- Bộ test tích hợp chạy khi có `KITCHEN_TEST_DATABASE_URL` (DB PostgreSQL đã chạy migration), giống bộ sơ đồ bàn; CI chưa cấp DB này.
