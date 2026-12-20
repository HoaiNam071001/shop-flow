# Mô hình dữ liệu

Quy ước đặt tên, kiểu dữ liệu, ràng buộc, index, migration theo [architecture/database.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/architecture/database.md): bảng `snake_case` số nhiều, `timestamptz`, tiền `bigint` đơn vị nhỏ nhất, FK có index, migration expand → migrate → contract.

Cột chuẩn mọi bảng: `id` (UUID v7), `created_at`, `updated_at`. Tùy bảng: `deleted_at`, `created_by`, `version` (optimistic locking). Bảng nghiệp vụ có thêm `organization_id` và `branch_id` khi dữ liệu thuộc chi nhánh.

## 1. Chiến lược dữ liệu động (lai)

Quyết định: [ADR-0004](adr/0004-hybrid-dynamic-catalog.md).

- Trường lõi (tên, giá, trạng thái, SKU, loại) là **cột thật** để index và báo cáo.
- Thuộc tính mở rộng là `attributes jsonb`, được **định nghĩa** trong `attribute_definitions` và **kiểm tra** bằng JSON Schema (Ajv) ở BE.
- Trường cần thống kê thường xuyên được đưa ra cột hoặc bảng tổng hợp.
- GIN index cho `attributes` khi cần lọc.
- Đổi định nghĩa thuộc tính: đánh dấu `deprecated`, không xóa; có migration dữ liệu khi đổi kiểu.
- FE tự dựng form từ định nghĩa (React Hook Form + schema động).

## 2. Sơ đồ ER tổng quan

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ BRANCHES : has
    ORGANIZATIONS ||--o{ PRODUCT_TYPES : defines
    PRODUCT_TYPES ||--o{ ATTRIBUTE_DEFINITIONS : has
    PRODUCT_TYPES ||--o{ PRODUCTS : classifies
    CATEGORIES ||--o{ PRODUCTS : groups
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCTS }o--o{ OPTION_GROUPS : uses
    OPTION_GROUPS ||--o{ OPTION_VALUES : contains
    PRODUCTS }o--o{ MODIFIER_GROUPS : uses
    MODIFIER_GROUPS ||--o{ MODIFIERS : contains
    PRICE_BOOKS ||--o{ PRICE_BOOK_ITEMS : lists
    PRODUCT_VARIANTS ||--o{ PRICE_BOOK_ITEMS : priced
    BRANCHES ||--o{ PRICE_BOOKS : may_have

    PRODUCT_VARIANTS ||--o{ RECIPE_LINES : consumes
    STOCK_ITEMS ||--o{ RECIPE_LINES : used_in
    STOCK_ITEMS ||--o{ STOCK_MOVEMENTS : recorded
    BRANCHES ||--o{ STOCK_MOVEMENTS : at

    BRANCHES ||--o{ TABLES : has
    BRANCHES ||--o{ SHIFTS : runs
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDER_ITEMS ||--o{ ORDER_ITEM_MODIFIERS : has
    ORDERS ||--o{ PAYMENTS : paid_by
    ORDERS ||--o{ ORDER_DISCOUNTS : applies
    BRANCHES ||--o{ ORDERS : receives
    TABLES ||--o{ ORDERS : seats
    SHIFTS ||--o{ ORDERS : groups

    PROMOTIONS ||--o{ PROMOTION_TARGETS : targets
    CAMPAIGNS ||--o{ PROMOTIONS : groups
    PROMOTIONS ||--o{ COUPONS : issues
    PROMOTIONS ||--o{ PROMOTION_REDEMPTIONS : used

    CUSTOMERS ||--o{ POINTS_LEDGER : earns
    CUSTOMERS ||--o{ WALLET_TRANSACTIONS : moves
    CUSTOMERS }o--|| LOYALTY_TIERS : in
    CUSTOMERS ||--o{ ORDERS : places

    USERS ||--o{ USER_ROLES : granted
    ROLES ||--o{ USER_ROLES : assigned
    ROLES ||--o{ ROLE_PERMISSIONS : has
    BRANCHES ||--o{ USER_ROLES : scope
```

## 3. Nhóm bảng

### 3.1 Tổ chức và truy cập

| Bảng               | Cột chính                                                         | Ghi chú                       |
| ------------------ | ----------------------------------------------------------------- | ----------------------------- |
| `organizations`    | name, settings                                                    | Một tổ chức ở MVP             |
| `branches`         | organization_id, code, name, timezone, address, is_active         | Múi giờ theo chi nhánh        |
| `users`            | email/phone, password_hash, status                                | Nhân viên                     |
| `roles`            | name, is_system                                                   | Role hệ thống không xóa được  |
| `permissions`      | key (`order.void`)                                                | Danh mục permission           |
| `role_permissions` | role_id, permission_id                                            |                               |
| `user_roles`       | user_id, role_id, branch_id nullable                              | `branch_id` rỗng = toàn chuỗi |
| `audit_logs`       | actor_id, action, resource, before, after, branch_id, approved_by | Bất biến, chỉ thêm            |

`branches.shifts_enabled` là cờ boolean bật quản lý tiền theo ca tại chi nhánh, mặc định `true`.

### 3.2 Catalog động

| Bảng                              | Cột chính                                                                                             | Ghi chú                                                                                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `product_types`                   | key, name, behaviors jsonb                                                                            | Ví dụ `beverage`, `apparel`, `service`. `behaviors` bật hành vi: có công thức, có lô, có serial                                                          |
| `attribute_definitions`           | product_type_id, key, label, data_type, options, required, filterable, deprecated                     | Định nghĩa thuộc tính cho từng loại với 10 giá trị enum cho `data_type`. Xem [Catalog động](15-catalog.md#kiểu-dữ-liệu-thuộc-tính).                      |
| `categories`                      | parent_id, path (`ltree`), name, sort                                                                 | Cây danh mục; `tags` để gom nhóm linh hoạt                                                                                                               |
| `products`                        | product_type_id, category_id, name, status, attributes jsonb, tax_rate_bps, scope_mode, created_by_id | Lõi là cột, mở rộng là JSONB. `scope_mode` nhận `all` (mặc định), `only` hoặc `except`. `status`: `draft`, `active`, `discontinued`.                     |
| `product_variants`                | product_id, sku, barcode, option_values jsonb, base_price                                             | Một biến thể = một tổ hợp (Size L, Nóng)                                                                                                                 |
| `option_groups` / `option_values` | name, selection, sort                                                                                 | Size, mức đường, màu, kích cỡ. Dùng chung nhiều sản phẩm                                                                                                 |
| `modifier_groups` / `modifiers`   | min_select, max_select, price_delta, stock_item_id                                                    | Topping, tùy chọn có giá cộng thêm                                                                                                                       |
| `product_option_links`            | product_id, group_id                                                                                  | Sản phẩm dùng nhóm tùy chọn nào                                                                                                                          |
| `product_branch_scopes`           | product_id, branch_id, organization_id                                                                | Danh sách chi nhánh được bán (`only`) hoặc bị loại trừ (`except`). Khóa chính `(product_id, branch_id)`, index theo chi nhánh và tổ chức, FK `RESTRICT`. |

### 3.3 Giá

| Bảng               | Cột chính                                          | Ghi chú                                        |
| ------------------ | -------------------------------------------------- | ---------------------------------------------- |
| `price_books`      | branch_id nullable, valid_from, valid_to, priority | Không có `branch_id` = giá chung               |
| `price_book_items` | price_book_id, variant_id, price                   | Giá chi nhánh ghi đè giá chung theo `priority` |

### 3.4 Kho và định mức

| Bảng                                       | Cột chính                                                                           | Ghi chú                                                   |
| ------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `stock_items`                              | kind (`ingredient`/`product`), base_unit, attributes jsonb                          | Một khái niệm cho nguyên liệu và hàng bán thẳng           |
| `unit_conversions`                         | stock_item_id, from_unit, to_unit, factor                                           | 1 hộp = 1000 ml                                           |
| `recipe_lines`                             | variant_id, stock_item_id, quantity, unit, scale_by_option                          | Định mức; hệ số theo size                                 |
| `stock_lots`                               | stock_item_id, branch_id, lot_code, expires_at                                      | Chỉ khi loại hàng bật theo dõi lô                         |
| `stock_movements`                          | branch_id, stock_item_id, lot_id, quantity (±), reason, ref_type, ref_id, unit_cost | **Sổ cái bất biến**. Tồn = tổng                           |
| `stock_balances`                           | branch_id, stock_item_id, quantity                                                  | Bảng tóm tắt do worker cập nhật, kiểm tra lại bằng sổ cái |
| `purchase_orders` / `purchase_order_lines` | supplier_id, status                                                                 | Phiếu nhập                                                |
| `stock_transfers`                          | from_branch_id, to_branch_id, status                                                | Chuyển kho: hai dòng sổ cái đối ứng                       |
| `suppliers`, `supplier_payables`           |                                                                                     | Công nợ                                                   |

### 3.5 Bán hàng

| Bảng                   | Cột chính                                                                                                                | Ghi chú                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `tables`               | branch_id, zone, code, layout jsonb, status                                                                              | Floor plan                              |
| `shifts`               | branch_id, opened_by, opened_at, closed_at, opening_cash, counted_cash                                                   |                                         |
| `orders`               | branch_id, code, channel, status, table_id, customer_id, shift_id, subtotal, discount_total, tax_total, total, client_id | `client_id` chống tạo trùng khi offline |
| `order_items`          | order_id, variant_id, quantity, unit_price, name_snapshot, station, status                                               | **Snapshot** tên và giá tại lúc bán     |
| `order_item_modifiers` | order_item_id, modifier_id, price_delta                                                                                  |                                         |
| `order_discounts`      | order_id, order_item_id, promotion_id, amount, detail jsonb                                                              | Khuyến mãi đã áp, chụp lại              |
| `payments`             | order_id, method, amount, status, provider_ref, idempotency_key                                                          | Duy nhất theo `idempotency_key`         |
| `payment_methods`      | key, config jsonb                                                                                                        | Tiền mặt, chuyển khoản, VietQR, thẻ, ví |
| `refunds`              | payment_id, amount, reason, approved_by                                                                                  |                                         |

### 3.6 Khuyến mãi, loyalty, khách

Chi tiết: [05-promotions-loyalty.md](05-promotions-loyalty.md).

### 3.7 Config

Chi tiết: [06-config-theme.md](06-config-theme.md).

### 3.2a Món riêng chi nhánh (V2)

Quyết định: quản lý chi nhánh **tạo được món riêng nhưng phải chờ Admin duyệt** (bật bằng cấu hình `catalog.branch_products_enabled`, mặc định tắt).

- Phạm vi bán hiện lưu bằng `scope_mode` và `product_branch_scopes`. Luồng duyệt món riêng sẽ bổ sung quy tắc quản lý món của chi nhánh tạo.
- Món riêng bắt buộc dùng loại mặt hàng, danh mục, nhóm tùy chọn và nguyên liệu **của chuỗi**, để báo cáo, trừ kho và giá vốn vẫn thống nhất.
- Gửi duyệt tạo một `approval_requests` (`type = product_publish`). Duyệt xong `status = active`; sửa thông tin bán (giá, công thức) sau khi duyệt tạo yêu cầu mới.
- Admin "nâng lên toàn chuỗi" bằng phạm vi `all`, giữ nguyên `id` và lịch sử bán.
- Kiểm tra trùng: SKU duy nhất toàn tổ chức; tên trùng với món toàn chuỗi thì cảnh báo khi duyệt.

### 3.2b Xóa và ngừng bán sản phẩm

- Sản phẩm hoặc biến thể **chưa từng được tham chiếu** (không có trong `order_items`, `stock_movements`, `promotion_redemptions`, `recipe_lines` của món khác) thì được xóa (soft delete: đặt `deleted_at`, ẩn khỏi mọi nơi).
- Đã được tham chiếu thì **không xóa**, chỉ chuyển `status = discontinued`: ẩn khỏi POS, trang QR và danh sách mặc định; vẫn hiện trong đơn cũ, báo cáo, sổ kho; bật bán lại được.
- Hóa đơn cũ không bị ảnh hưởng vì tên, giá, thuế đã được chụp lại vào `order_items`.
- SKU của sản phẩm đã xóa vẫn giữ để tránh dùng lại gây nhầm báo cáo (ràng buộc unique tính cả bản ghi đã xóa).
- Khuyến mãi hoặc combo đang trỏ tới sản phẩm ngừng bán: cảnh báo khi ngừng bán, sản phẩm không còn được áp.

## 4. Vòng đời đơn hàng (state machine)

`branches.order_flow` là JSONB bắt buộc, mặc định `{"optionalSteps":["in_progress","ready","served"]}`. Cấu hình này dùng để tính bước kế tiếp của đơn theo chi nhánh. Chi nhánh có thể bật hoặc tắt cặp bước bếp (`in_progress`, `ready`) và bước `served`. Sơ đồ dưới đây là luồng mặc định.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Confirmed: gửi chế biến / xác nhận
    Confirmed --> InProgress: bếp nhận
    InProgress --> Ready: xong món
    Ready --> Served: phục vụ
    Served --> Paid: thanh toán đủ
    Draft --> Cancelled
    Confirmed --> Cancelled: cần duyệt
    Paid --> Refunded: hoàn tiền (duyệt)
    Paid --> [*]
    Cancelled --> [*]
    Refunded --> [*]
```

Chuyển trạng thái chỉ qua service có kiểm tra permission, ghi `audit_logs`. Hủy món đã gửi chế biến cần `order.void` và ghi hao hụt nếu đã chế biến.

## 5. Quy tắc dữ liệu bắt buộc

- Mọi số dư (tồn kho, điểm, ví) là **tổng của sổ cái bất biến**. Sửa sai bằng dòng điều chỉnh, không sửa dòng cũ.
- Trừ kho khi đơn đạt trạng thái quy định (cấu hình: khi gửi chế biến hoặc khi thanh toán), trong cùng transaction với thay đổi trạng thái hoặc qua Outbox.
- Hoàn tiền/hủy đơn phải đảo ngược điểm, kho (nếu cấu hình), khuyến mãi đã tính.
- Mọi truy vấn nghiệp vụ có điều kiện phạm vi chi nhánh. Có test truy cập chéo chi nhánh.
- Đơn vị và quy đổi lưu rõ, mọi phép tính nguyên liệu qua helper, làm tròn có quy tắc.
- Index: FK, `(branch_id, created_at DESC)` cho đơn, `(stock_item_id, branch_id)` cho sổ cái, partial index theo `deleted_at IS NULL` hoặc `status`.
- Báo cáo nặng đọc từ bảng tóm tắt (`daily_branch_summary`, `daily_product_summary`) do worker cập nhật.
