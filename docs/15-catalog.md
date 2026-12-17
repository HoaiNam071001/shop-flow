# Catalog động (tuần 2, phần 1)

Kế hoạch: [04-data-model.md](04-data-model.md) mục 3.2 và [ADR-0004](adr/0004-hybrid-dynamic-catalog.md). Phần này mới có **loại mặt hàng, thuộc tính, danh mục**. Chưa có sản phẩm, biến thể, tùy chọn, giá.

## 1. Đã có

| Thứ                   | Bảng / file                                                                | Ghi chú                                                                      |
| --------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Loại mặt hàng         | `product_types` (`key` duy nhất theo tổ chức, `behaviors` jsonb)           | `behaviors` là công tắc cho module khác (công thức, lô, serial...)           |
| Định nghĩa thuộc tính | `attribute_definitions` (`data_type`: string, number, boolean, enum, date) | Không xóa, chỉ `deprecated`; `key` và `data_type` không đổi được sau khi tạo |
| Danh mục              | `categories` (cây theo `parent_id`)                                        | Tối đa 5 cấp, 500 danh mục                                                   |
| Validate thuộc tính   | `packages/contracts/src/catalog-attributes.ts` (`buildAttributesSchema`)   | Dùng chung API và form web: sinh Zod từ định nghĩa, từ chối khóa lạ          |
| API                   | `apps/api/src/modules/catalog`                                             | Xem mục 2                                                                    |

## 2. API

Tất cả cần đăng nhập. Mọi truy vấn lọc theo `organization_id` của người gọi: bản ghi của tổ chức khác trả 404.

| Method và đường dẫn                                           | Quyền            |
| ------------------------------------------------------------- | ---------------- |
| `GET /catalog/product-types?cursor&limit`                     | `catalog.manage` |
| `POST /catalog/product-types`                                 | `catalog.manage` |
| `PATCH /catalog/product-types/:id`                            | `catalog.manage` |
| `POST /catalog/product-types/:id/attributes`                  | `catalog.manage` |
| `PATCH /catalog/product-types/:id/attributes/:attributeId`    | `catalog.manage` |
| `GET /catalog/categories`                                     | `menu.view`      |
| `POST /catalog/categories`                                    | `catalog.manage` |
| `PATCH /catalog/categories/:id` (đổi tên, sắp xếp, di chuyển) | `catalog.manage` |

Lỗi: `VALIDATION_FAILED` (400), `NOT_FOUND` (404), `CONFLICT` (409: trùng khóa, quá 50 thuộc tính, quá 5 cấp, di chuyển danh mục vào chính nó hoặc con cháu nó).

## 3. Khác với kế hoạch ban đầu

- **Zod thay cho JSON Schema/Ajv.** Cả repo đã dùng Zod cho contracts; một thư viện validate là đủ, và cùng hàm chạy được ở form web. Hệ quả: không xuất JSON Schema chuẩn ra ngoài. Nếu sau này cần, sinh từ định nghĩa.
- **Cây danh mục dùng `parent_id`, không dùng `ltree`.** Cây nhỏ (tối đa 500), luôn đọc cả cây, nên không cần extension. Chuyển sang `ltree` được nếu cần truy vấn con cháu trong SQL.
- **Phân trang bằng cursor** (`cursor`, `limit`, cùng với mọi danh sách khác), không dùng `page`/`pageSize`.
- **Catalog ở cấp tổ chức**, chưa có `branch_id`. Món riêng chi nhánh và bật/ẩn theo chi nhánh làm cùng sản phẩm (V2 theo kế hoạch).
- Hai ràng buộc ở DB mà Prisma không diễn tả được, đặt trong migration: `enum` phải có `options` và ngược lại; danh mục không là cha của chính nó.

## 4. Chưa làm

- Sản phẩm, biến thể, nhóm tùy chọn, giá chi nhánh, bật/ẩn theo chi nhánh.
- Form động trên web sinh từ định nghĩa (dùng `buildAttributesSchema`).
- Audit log cho thay đổi catalog (`catalog.*`).
- Sửa `options` của thuộc tính `enum` sau khi tạo (cần quy tắc cho sản phẩm đang dùng giá trị bị bỏ).
- Xóa danh mục (cần biết sản phẩm nào đang dùng).
- GIN index cho `products.attributes` (khi có sản phẩm và nhu cầu lọc).
- Test tích hợp với DB thật trong CI: các test hiện tại dùng store trong bộ nhớ; luồng DB đã được kiểm tay trên PostgreSQL 16.
