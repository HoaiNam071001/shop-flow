# Nhân viên và role (A40, A41)

Mock đã duyệt: [a40-staff.html](design/mockups/a40-staff.html), [a41-roles.html](design/mockups/a41-roles.html). Bước 3 của [kế hoạch màn hình](design/screen-plan.md). Không có migration: dùng bảng `users`, `user_roles`, `roles`, `role_permissions` đã có từ tuần 1.

## 1. Đã có

| Thứ      | File                                                                              | Ghi chú                                                                             |
| -------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Contract | `packages/contracts/src/staff.ts`, `roles.ts`                                     | Zod cho form, danh sách, lỗi xung đột (`staffConflictSchema`, `roleConflictSchema`) |
| API      | `apps/api/src/modules/staff/*`, `modules/roles/*`                                 | Xem mục 2                                                                           |
| Quyền    | `assertOrganizationWide`, `isOrganizationWide` ở `modules/auth/access-control.ts` | Chỉ grant **toàn chuỗi** (`branchId = null`) mới quản lý được nhân viên và role     |
| Audit    | `staff.create/update/lock/unlock/reset_password`, `role.create/update/delete`     | Ghi `before` / `after`; không bao giờ ghi mật khẩu                                  |
| Web      | `apps/web/src/features/staff`, `features/roles`, `#/staff`, `#/roles`             | Nhóm "Nhân sự" trong khung quản trị; danh sách role dùng chung qua `lib/roles.ts`   |

## 2. API

| Endpoint                          | Quyền                                       | Ghi chú                                                                                                                 |
| --------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /staff`                      | `user.manage` toàn chuỗi                    | `status=active\|locked\|all` (mặc định `active`), `branchId` (có role ở chi nhánh đó hoặc toàn chuỗi), `q` (tên, email) |
| `POST /staff`                     | `user.manage` toàn chuỗi                    | Tên, email, mật khẩu ban đầu (≥ 12 ký tự), danh sách role + phạm vi                                                     |
| `PATCH /staff/:id`                | `user.manage` toàn chuỗi                    | Chỉ tên và danh sách role; email là tên đăng nhập, không đổi                                                            |
| `POST /staff/:id/lock`, `/unlock` | `user.manage` toàn chuỗi                    | Khóa thu hồi mọi refresh token (đăng xuất khắp nơi)                                                                     |
| `POST /staff/:id/reset-password`  | `user.manage` toàn chuỗi                    | Admin gõ mật khẩu mới (≥ 12 ký tự), mọi phiên của nhân viên bị thu hồi. 204                                             |
| `GET /roles`                      | `user.manage` hoặc `role.manage` toàn chuỗi | Cho cả bộ chọn role của A40                                                                                             |
| `POST /roles`                     | `role.manage` toàn chuỗi                    | Tên, tùy chọn `copyFromRoleId`                                                                                          |
| `PATCH /roles/:id`                | `role.manage` toàn chuỗi                    | Đổi tên và/hoặc thay toàn bộ permission                                                                                 |
| `DELETE /roles/:id`               | `role.manage` toàn chuỗi                    | 204; không xóa khi còn người giữ role                                                                                   |

Lỗi 409 `CONFLICT` có `details.reason`:

| API   | `reason`      | Khi nào                                                           | Thêm              |
| ----- | ------------- | ----------------------------------------------------------------- | ----------------- |
| staff | `email_taken` | Email đã thuộc tài khoản khác (không phân biệt hoa thường)        | `staff: { name }` |
| staff | `last_owner`  | Khóa hoặc bỏ role Chủ toàn chuỗi của chủ đang hoạt động cuối cùng |                   |
| staff | `self_lock`   | Tự khóa tài khoản của mình                                        |                   |
| roles | `name_taken`  | Trùng tên role (bỏ hoa thường và dấu)                             |                   |
| roles | `system_role` | Sửa hoặc xóa role mặc định                                        |                   |
| roles | `in_use`      | Xóa role còn người giữ                                            | `userCount`       |

Role hoặc chi nhánh trong `grants` không thuộc tổ chức của người gọi trả 400 `VALIDATION_FAILED`.

## 3. Quyết định và việc chưa làm

- **Chỉ chủ (grant toàn chuỗi) quản lý nhân viên và role.** Quản lý chi nhánh không tạo được tài khoản, vì một role gán toàn chuỗi là quyền của cả chuỗi. Mở cho quản lý chi nhánh (gán role trong chi nhánh mình) là việc sau.
- **Role mặc định chỉ đọc.** Muốn tùy biến thì tạo role mới từ bản sao. Cột "kế thừa" trên ma trận lấy từ `ROLE_DEFINITIONS` (seed), không có cột kế thừa trong DB: `role_permissions` đã được làm phẳng.
- **Role tùy biến không kế thừa.** Quyền của người dùng là hợp các role; thay đổi role có hiệu lực ngay ở request kế tiếp (quyền đọc lại từ DB mỗi request).
- **Đặt lại mật khẩu** là admin gõ mật khẩu mới, không gửi email (chưa có hạ tầng email). Mật khẩu tối thiểu 12 ký tự cho tài khoản do admin tạo (cao hơn form đăng nhập).
- **Không tự khóa mình; không bỏ chủ cuối cùng.** "Chủ cuối cùng" là người `owner` toàn chuỗi, đang hoạt động, ngoài người đang bị tác động.
- **Chưa làm:** PIN nhanh và đăng ký thiết bị (bước 1b), cột "đăng nhập lần cuối", xóa tài khoản (chỉ khóa), tìm kiếm không dấu.
