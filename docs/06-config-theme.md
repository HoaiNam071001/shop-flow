# Cấu hình, theme và feature flag động

Mục tiêu: quản lý (có permission) thêm và sửa cấu hình, theme, bật/tắt tính năng ngay trên giao diện, không cần deploy.

## 1. Mô hình

| Bảng                  | Cột chính                                                                                  | Ghi chú                                             |
| --------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| `setting_definitions` | key, type, json_schema, default_value, allowed_scopes, edit_permission, group, description | Khai báo cấu hình nào tồn tại, kiểu gì, ai được sửa |
| `settings`            | scope_type (`org`, `branch`, `role`, `user`), scope_id, key, value jsonb, version          | Giá trị theo phạm vi                                |
| `themes`              | organization_id, branch_id nullable, name, tokens jsonb, is_active                         | Màu, logo, font, bố cục                             |
| `feature_flags`       | key, enabled, rollout jsonb, scope                                                         | Bật theo chi nhánh/role                             |
| `setting_history`     | setting_id, old_value, new_value, changed_by, changed_at                                   | Audit và hoàn tác                                   |

## 2. Cách đọc cấu hình (kế thừa)

```
user → role → branch → organization → default (trong setting_definitions)
```

Giá trị gần người dùng nhất thắng, nhưng chỉ phạm vi nằm trong `allowed_scopes` mới có hiệu lực. Ví dụ `payment.rounding` chỉ cho phép ở `org`, `store.closing_time` cho phép ở `branch`.

## 3. Cách thêm một cấu hình mới

1. Thêm một dòng vào `setting_definitions` (hoặc qua UI): key, kiểu, JSON Schema, mặc định, phạm vi, permission sửa.
2. Giao diện quản trị tự sinh form từ `json_schema` (react-jsonschema-form hoặc form tự dựng).
3. Mã nguồn đọc cấu hình qua `ConfigService.get(key, context)`, không đọc cứng.
4. Không cần sửa code chung.

## 4. Ví dụ cấu hình

| Key                               | Kiểu                             | Phạm vi     | Ý nghĩa                                                            |
| --------------------------------- | -------------------------------- | ----------- | ------------------------------------------------------------------ |
| `inventory.deduct_on`             | enum `send_to_kitchen`/`payment` | org, branch | Thời điểm trừ kho                                                  |
| `order.allow_qr_order`            | boolean                          | branch      | Bật gọi món QR                                                     |
| `catalog.branch_products_enabled` | boolean                          | org, branch | Cho phép quản lý chi nhánh tạo món riêng (chờ duyệt). Mặc định tắt |
| `payment.methods_enabled`         | string[]                         | branch      | Phương thức thanh toán                                             |
| `receipt.template`                | object                           | branch      | Mẫu hóa đơn, footer, logo                                          |
| `discount.max_percent_cashier`    | number                           | org, branch | Mức giảm tối đa của thu ngân                                       |
| `loyalty.points_expiry_months`    | number                           | org         | Hạn điểm                                                           |
| `shift.business_day_cutoff`       | time                             | branch      | Giờ chốt ngày kinh doanh                                           |
| `ui.density`                      | enum                             | user        | Giao diện gọn/thoáng                                               |

## 5. Theme

- `tokens` chứa design token: màu, bán kính, font, khoảng cách, logo URL, ảnh nền trang QR.
- FE nạp tokens thành CSS variables lúc khởi động và khi nhận sự kiện thay đổi. Component dùng token, không dùng giá trị cứng ([stacks/react/styling.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/stacks/react/styling.md)).
- Theme gắn theo chi nhánh hoặc tổ chức, có chế độ sáng/tối.
- Kiểm tra độ tương phản (WCAG AA) khi lưu theme, cảnh báo nếu không đạt ([core/accessibility.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/accessibility.md)).

## 6. Feature flag

Theo [core/feature-flags.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/feature-flags.md): đặt tên rõ, có chủ sở hữu và ngày dọn, phân biệt flag phát hành tạm thời với cấu hình vĩnh viễn. Module theo ngành ([07-industry-modules.md](07-industry-modules.md)) bật tắt bằng flag cấp tổ chức/chi nhánh.

## 7. Vận hành

- Cache cấu hình trong Redis, vô hiệu hóa khi sửa và phát sự kiện realtime để POS/KDS cập nhật ngay.
- Mọi thay đổi có `version`, lưu lịch sử, hoàn tác được, ghi `audit_logs`.
- Permission sửa tách riêng: `config.manage` (toàn chuỗi), `config.branch.manage` (chi nhánh), `theme.manage`, `flag.manage`.
- Giá trị lưu qua kiểm tra JSON Schema ở BE. Cấu hình sai không được làm hệ thống không khởi động: có giá trị mặc định an toàn.
- Định nghĩa không bị xóa khi còn dữ liệu dùng; dùng `deprecated`.
