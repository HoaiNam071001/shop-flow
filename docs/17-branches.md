# Chi nhánh (A50)

Mock đã duyệt: [design/mockups/a50-branches.html](design/mockups/a50-branches.html). Bước 2 của [kế hoạch màn hình](design/screen-plan.md).

## 1. Đã có

| Thứ        | Bảng / file                                                              | Ghi chú                                                                                                        |
| ---------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Cột mới    | `branches.address`, `business_day_cutoff`, `opening_hours`               | Migration `20261221000000_branch_details`, chỉ thêm cột (cột NOT NULL có mặc định `04:00`)                     |
| Giờ mở cửa | `opening_hours` (JSONB)                                                  | 7 phần tử, thứ Hai trước: `{ opens, closes }` hoặc `null` (nghỉ). `closes < opens` là mở qua nửa đêm           |
| Contract   | `packages/contracts/src/branch-admin.ts`                                 | Zod cho form, danh sách, lỗi xung đột (`branchConflictSchema`); múi giờ chọn từ `BRANCH_TIMEZONES`             |
| API        | `apps/api/src/modules/branches/branch-admin.*`                           | Xem mục 2                                                                                                      |
| Audit      | `branch.create`, `branch.update`, `branch.deactivate`, `branch.activate` | Ghi `before` / `after` của chi nhánh                                                                           |
| Web        | `apps/web/src/features/branches`, `#/branches`                           | Danh sách lọc trạng thái + tìm kiếm, modal thêm/sửa, ngừng/hoạt động lại; nhóm "Cấu hình" trong khung quản trị |

## 2. API

| Endpoint                        | Quyền                          | Ghi chú                                                                                        |
| ------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------- |
| `GET /branches`                 | Đã đăng nhập                   | Có từ trước: chi nhánh đang hoạt động người gọi làm việc (màn C02)                             |
| `GET /branches/manage`          | `branch.manage`                | `status=active\|inactive\|all` (mặc định `active`), `q` tìm mã/tên/địa chỉ, phân trang theo mã |
| `POST /branches`                | `branch.manage` **toàn chuỗi** | Mã viết hoa, 2–10 ký tự chữ số, duy nhất trong tổ chức                                         |
| `PATCH /branches/:id`           | `branch.manage` ở chi nhánh đó | Quản lý chi nhánh sửa được chi nhánh mình (VAT, giờ, địa chỉ…)                                 |
| `POST /branches/:id/deactivate` | `branch.manage` **toàn chuỗi** | Không cho khi còn đơn mở, hoặc khi đó là chi nhánh hoạt động cuối cùng                         |
| `POST /branches/:id/activate`   | `branch.manage` **toàn chuỗi** |                                                                                                |

Lỗi 409 `CONFLICT` có `details.reason` để màn hình nói rõ cần sửa gì:

| `reason`      | Khi nào                                               | Thêm                     |
| ------------- | ----------------------------------------------------- | ------------------------ |
| `code_taken`  | Mã đã có chi nhánh khác dùng                          | `branch: { code, name }` |
| `code_locked` | Đổi mã khi chi nhánh đã có đơn (mã là tiền tố mã đơn) |                          |
| `open_orders` | Ngừng hoạt động khi còn đơn chưa đóng                 | `openOrders`             |
| `last_active` | Ngừng chi nhánh hoạt động cuối cùng                   |                          |

Chi nhánh ngoài phạm vi người gọi, hoặc của tổ chức khác, trả 404.

## 3. Quyết định và việc chưa làm

- **Phân quyền:** thêm, ngừng, cho hoạt động lại chỉ người có `branch.manage` toàn chuỗi (chủ). Quản lý chi nhánh chỉ thấy và sửa chi nhánh của mình, theo ma trận ở [01-roles-permissions.md](01-roles-permissions.md) ("cấu hình VAT chi nhánh: chi nhánh mình").
- **Giờ chốt ngày lưu ở cột của chi nhánh**, không qua hệ cấu hình động `shift.business_day_cutoff` của [06-config-theme.md](06-config-theme.md) vì hệ đó chưa có (V2). Khi làm hệ cấu hình thì chuyển sang (expand → migrate → contract).
- **Giờ chốt ngày chưa được dùng**: mã đơn vẫn đánh số theo ngày lịch ở múi giờ chi nhánh. Áp dụng khi làm ca và báo cáo (bước 13, 25, 28).
- **Kiểm tra trước khi ngừng hoạt động** mới xét đơn mở; ca đang mở thêm vào khi có ca (bước 13).
- **Tìm kiếm** không phân biệt hoa thường nhưng còn phân biệt dấu (gõ "quan 7" không ra "Quận 7"); cần extension `unaccent` nếu muốn bỏ dấu.
- Gợi ý "gán nhân viên cho chi nhánh" sau khi thêm chỉ là lời nhắc: màn Nhân viên (A40) làm ở bước 3.
