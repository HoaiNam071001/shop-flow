# Catalog động (tuần 2)

Kế hoạch: [04-data-model.md](04-data-model.md) mục 3.2 và [ADR-0004](adr/0004-hybrid-dynamic-catalog.md).

## 1. Đã có

| Thứ                   | Bảng / file                                                              | Ghi chú                                                                      |
| --------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Loại mặt hàng         | `product_types` (`key` duy nhất theo tổ chức, `behaviors` jsonb)         | `behaviors` là công tắc cho module khác (công thức, lô, serial...)           |
| Định nghĩa thuộc tính | `attribute_definitions` (`data_type` có 10 kiểu)                         | Không xóa, chỉ `deprecated`; `key` và `data_type` không đổi được sau khi tạo |
| Danh mục              | `categories` (cây theo `parent_id`)                                      | Tối đa 5 cấp, 500 danh mục                                                   |
| Validate thuộc tính   | `packages/contracts/src/catalog-attributes.ts` (`buildAttributesSchema`) | Dùng chung API và form web: sinh Zod từ định nghĩa, từ chối khóa lạ          |
| API                   | `apps/api/src/modules/catalog`                                           | Xem mục 2                                                                    |

### Kiểu dữ liệu thuộc tính

| Khóa          | Nhãn          | Giá trị trong `products.attributes`                                 | Cần `options` | Lọc được |
| ------------- | ------------- | ------------------------------------------------------------------- | ------------- | -------- |
| `string`      | Văn bản ngắn  | Chuỗi đã trim, 1–500 ký tự                                          | Không         | Có       |
| `text`        | Văn bản dài   | Chuỗi đã trim, 1–2000 ký tự                                         | Không         | Không    |
| `number`      | Số            | Số hữu hạn                                                          | Không         | Có       |
| `money`       | Tiền (VND)    | Số nguyên an toàn không âm, tính theo đồng                          | Không         | Có       |
| `boolean`     | Có hoặc không | `true` hoặc `false`                                                 | Không         | Có       |
| `enum`        | Chọn một      | Một khóa trong `options[].value`                                    | Có            | Có       |
| `multiselect` | Chọn nhiều    | Mảng 1–100 khóa trong `options[].value`, không trùng                | Có            | Có       |
| `date`        | Ngày          | Chuỗi ngày dạng `YYYY-MM-DD`                                        | Không         | Có       |
| `url`         | Đường dẫn     | URL HTTPS hợp lệ, tối đa 2000 ký tự                                 | Không         | Có       |
| `image`       | Ảnh           | URL HTTPS hoặc đường dẫn nội bộ bắt đầu bằng `/`, tối đa 2048 ký tự | Không         | Không    |

`enum` và `multiselect` cần 1–100 lựa chọn với khóa duy nhất. Các kiểu còn lại không nhận `options`. A10 xem trước cả 10 kiểu, A13 cho nhập giá trị theo định nghĩa. Với `image`, form nhập địa chỉ và hiển thị ảnh thu nhỏ khi địa chỉ hợp lệ. Chưa hỗ trợ tải ảnh lên.

## 2. API

Tất cả cần đăng nhập. Mọi truy vấn lọc theo `organization_id` của người gọi: bản ghi của tổ chức khác trả 404.

| Method và đường dẫn                                           | Quyền                             |
| ------------------------------------------------------------- | --------------------------------- |
| `GET /catalog/product-types?cursor&limit`                     | `menu.view` hoặc `catalog.manage` |
| `POST /catalog/product-types`                                 | `catalog.manage`                  |
| `PATCH /catalog/product-types/:id`                            | `catalog.manage`                  |
| `POST /catalog/product-types/:id/attributes`                  | `catalog.manage`                  |
| `PATCH /catalog/product-types/:id/attributes/:attributeId`    | `catalog.manage`                  |
| `GET /catalog/categories`                                     | `menu.view`                       |
| `POST /catalog/categories`                                    | `catalog.manage`                  |
| `PATCH /catalog/categories/:id` (đổi tên, sắp xếp, di chuyển) | `catalog.manage`                  |

Lỗi: `VALIDATION_FAILED` (400), `NOT_FOUND` (404), `CONFLICT` (409: trùng khóa, quá 50 thuộc tính, quá 5 cấp, di chuyển danh mục vào chính nó hoặc con cháu nó). Với danh mục, `409` mang mã riêng: `CATEGORY_DEPTH_EXCEEDED`, `CATEGORY_CYCLE`, `CATEGORY_LIMIT_REACHED`, `CATEGORY_DUPLICATE_NAME` (trùng tên trong cùng cấp cha). `GET /catalog/categories` trả thêm `productCount` (số sản phẩm gắn trực tiếp vào danh mục; màn A11 tự cộng cây con).

## 3. Khác với kế hoạch ban đầu

- **Zod thay cho JSON Schema/Ajv.** Cả repo đã dùng Zod cho contracts; một thư viện validate là đủ, và cùng hàm chạy được ở form web. Hệ quả: không xuất JSON Schema chuẩn ra ngoài. Nếu sau này cần, sinh từ định nghĩa.
- **Cây danh mục dùng `parent_id`, không dùng `ltree`.** Cây nhỏ (tối đa 500), luôn đọc cả cây, nên không cần extension. Chuyển sang `ltree` được nếu cần truy vấn con cháu trong SQL.
- **Phân trang bằng cursor** (`cursor`, `limit`, cùng với mọi danh sách khác), không dùng `page`/`pageSize`.
- **Catalog ở cấp tổ chức**. Mỗi sản phẩm cấu hình phạm vi bán theo chi nhánh. Luồng duyệt món riêng chi nhánh thuộc V2.
- Migration đặt các CHECK ngoài Prisma: chỉ `enum` và `multiselect` phải có `options`, `text` và `image` không được bật `filterable`, và danh mục không là cha của chính nó.

## 4. Sản phẩm, biến thể, nhóm tùy chọn

- **Nhóm tùy chọn** (`option_groups` + `option_values`): dùng chung giữa sản phẩm (size, đường, đá...). Giá trị bị ngừng dùng thì đánh dấu `deprecated`, không xóa. Sản phẩm gắn nhóm qua `product_option_links`.
- **Sản phẩm** (`products`): thuộc một loại mặt hàng, `attributes` là jsonb được kiểm bằng `buildAttributesSchema` (cùng schema với form web). Thuế lưu `tax_rate_bps` (0..10000).
- **Biến thể** (`product_variants`): `sku` duy nhất trong tổ chức, `barcode` duy nhất khi có (partial unique index), `base_price` là số nguyên đơn vị nhỏ nhất, `option_values` là `{groupId: valueId}`. Hai biến thể của cùng sản phẩm không được trùng tổ hợp tùy chọn (sản phẩm không có tùy chọn chỉ có một biến thể).
- **Trạng thái**: `draft → active`, `active → discontinued`, `discontinued → active`; không quay về `draft`. Chuyển sang `active` cần ít nhất một biến thể đang bán.
- DB có thêm CHECK: `tax_rate_bps` trong khoảng, `base_price >= 0`.
- Endpoint: `GET/POST /catalog/option-groups`, `PATCH /:id`, `POST /:id/values`, `PATCH /:id/values/:valueId`; `GET/POST /catalog/products` (lọc `categoryId`, `status`, phân trang cursor), `GET/PATCH /catalog/products/:id`, `POST /:id/variants`, `PATCH /:id/variants/:variantId`. Ghi cần `catalog.manage`, đọc cần `menu.view`.
- **Web**: `apps/web/src/features/products` dựng form thuộc tính động bằng `buildAttributesSchema`. Thuộc tính đã ngừng dùng hiện khi sản phẩm còn giá trị. Xem mục 8.

### Phạm vi bán theo chi nhánh

`POST /catalog/products` và `PATCH /catalog/products/:id` nhận trường `scope`, ví dụ `{"mode":"only","branchIds":["0198b000-0000-7000-8000-000000000001"]}`. API trả `scope` khi tạo, sửa, đọc chi tiết và trong từng mục danh sách. Bỏ `scope` khi tạo dùng `{"mode":"all","branchIds":[]}`, cũng là giá trị của dữ liệu cũ và sản phẩm demo. Bỏ `scope` khi sửa giữ phạm vi đã lưu.

| `mode`   | Chi nhánh được bán                          | Chi nhánh mở sau          |
| -------- | ------------------------------------------- | ------------------------- |
| `all`    | Toàn bộ, `branchIds` rỗng                   | Được bán                  |
| `only`   | Chỉ các chi nhánh trong `branchIds`         | Thêm vào danh sách để bán |
| `except` | Toàn bộ trừ các chi nhánh trong `branchIds` | Được bán                  |

`only` và `except` yêu cầu 1–200 UUID duy nhất. Thêm chi nhánh vào danh sách cần chi nhánh đang hoạt động và thuộc tổ chức hiện tại. Chi nhánh đã ngừng được giữ trong danh sách hiện có. ID không tồn tại, thuộc tổ chức khác hoặc mới thêm khi đã ngừng trả `404 PRODUCT_SCOPE_BRANCH_INVALID`.

`GET /catalog/products?branchId=…` cần `menu.view` tại chi nhánh và chỉ trả sản phẩm `active` bán ở đó. Có thể kết hợp với các bộ lọc khác và phân trang cursor (`limit` tối đa 100). Khi bỏ `branchId`, API trả catalog quản trị của tổ chức. `draft` vẫn lưu được phạm vi. POS trả `404 NOT_FOUND` khi thêm biến thể không bán ở chi nhánh của đơn. Bảng giá tiếp tục xác định giá bán qua API riêng.

Ghi phạm vi cần `catalog.manage`. Người có quyền giới hạn theo chi nhánh chỉ được tạo `only` hoặc sửa từ `only` sang `only` khi mọi chi nhánh trong cả danh sách cũ và mới thuộc quyền của họ. Tạo hoặc sửa phạm vi `all` và `except` cần quyền trên toàn tổ chức. Yêu cầu vượt phạm vi quyền trả `404 NOT_FOUND`. Nếu phạm vi đã đổi trong lúc lưu, API trả `409 CONFLICT`.

## Bảng giá theo chi nhánh

- `GET/POST /catalog/price-books` để xem hoặc tạo bảng giá. `GET/PATCH /catalog/price-books/:id` để xem chi tiết hoặc cập nhật. Danh sách bảng và các dòng giá trong chi tiết đều dùng `limit`, `cursor` và trả về `nextCursor`.
- `PUT /catalog/price-books/:id/items` nhận mảng tối đa 500 dòng `{ variantId, price }` không trùng biến thể. Các dòng khác giữ nguyên. Xóa một dòng bằng `DELETE /catalog/price-books/:id/items/:variantId`.
- `GET /catalog/variants/:variantId/price?branchId=…` trả về `price` và `priceBookId`. Chỉ xét bảng đang bật, có biến thể và còn hiệu lực (từ `validFrom` đến trước `validTo`, mốc trống là không giới hạn). Ưu tiên `priority` cao hơn, sau đó bảng chi nhánh trước bảng chung (`branchId: null`), cuối cùng ID nhỏ hơn. Nếu không có giá phù hợp, dùng giá gốc và trả `priceBookId: null`.
- Màn A15 dùng thêm: `GET /catalog/price-books` lọc theo `q`, `branchId`, `status` (`active|upcoming|expired|off`) và trả `itemCount` cùng cảnh báo trùng ưu tiên; chi tiết bảng trả thêm SKU, tên sản phẩm, nhãn tùy chọn và giá gốc cho mỗi dòng; `GET /catalog/price-books/variants` và `POST /catalog/price-books/resolve-skus` để chọn biến thể và dán SKU; `POST /catalog/price-books/draft` và `PUT /catalog/price-books/:id/draft` lưu thông tin bảng cùng các dòng đã đổi trong một giao dịch; `GET /catalog/variants/:variantId/price-simulation` trả giá thắng và các bảng bị loại kèm lý do.
- Đọc cần `menu.view`, ghi cần `catalog.manage` trong phạm vi chi nhánh. Sửa bảng chung cần quyền trên toàn tổ chức.

## 5. Nhóm món thêm

- Trên web, màn **Nhóm tùy chọn và topping** (`#/modifier-groups`, mock A14) cho tạo nhóm, chọn một hay nhiều, bắt buộc hay không, ngừng dùng nhóm, và quản lý món thêm của nhóm trong một hộp thoại. Màn lưu nhiều bước (nhóm rồi từng món); lỗi giữa chừng thì đánh dấu dòng lỗi và "Thử lại" chỉ gửi phần chưa lưu. Mock còn khóa nhóm, giá âm, chọn sẵn, xóa nhóm, số sản phẩm dùng nhưng backend chưa hỗ trợ nên chưa có. Cũng có thể mở **Nhóm món thêm** để tạo nhóm, đặt số lượng chọn tối thiểu và tối đa, thêm món và sửa giá cộng thêm (số nguyên không âm, đơn vị đồng). Mỗi nhóm có tối đa 50 món, kể cả món đã tắt. Tắt món thay vì xóa.
- Đọc bằng `GET /catalog/modifier-groups?cursor&limit` với quyền `menu.view`. Quyền `catalog.manage` cho phép tạo nhóm bằng `POST /catalog/modifier-groups`, sửa nhóm bằng `PATCH /:id`, thêm món bằng `POST /:id/modifiers` và sửa món bằng `PATCH /:id/modifiers/:modifierId` trên cùng đường dẫn gốc.
- Trong trang sửa sản phẩm, chọn tối đa 20 nhóm theo thứ tự hiển thị rồi lưu. `PUT /catalog/products/:id/modifier-groups` cần `catalog.manage` và thay toàn bộ liên kết bằng `modifierGroupIds`. Mảng rỗng gỡ mọi liên kết.
- `validateModifierSelection` nhận các nhóm đã gắn với sản phẩm. Nhóm tắt không bắt buộc chọn. Hàm từ chối món lạ, ngoài nhóm, đã tắt, thuộc nhóm tắt hoặc được chọn lặp, đồng thời kiểm tra giới hạn của từng nhóm đang bật.

## 6. Lọc theo thuộc tính, ảnh sản phẩm, dữ liệu demo

- **Lọc theo thuộc tính** với `GET /catalog/products?productTypeId=…&attributeKey=…&attributeValue=…`. Thuộc tính phải bật `filterable` và thuộc kiểu có thể lọc. Giá trị được đọc theo kiểu của thuộc tính rồi so khớp bằng, kể cả số nguyên `money` và chuỗi `url`. Với `multiselect`, gửi một khóa lựa chọn để tìm sản phẩm có chứa khóa đó, ví dụ `attributes @> '{"colors":["red"]}'`. Bộ lọc sai trả `400 VALIDATION_FAILED`. Truy vấn dùng `@>` trên GIN index `idx_products_attributes_gin` (`jsonb_path_ops`). Prisma không có toán tử `@>` nên trang id được chọn bằng SQL có tham số rồi nạp bằng Prisma.
- **Ảnh sản phẩm**: cột `products.image_url` (URL https hoặc đường dẫn trong web app, ví dụ `/demo/products/banh-mi.webp`). Danh sách sản phẩm hiện ảnh thu nhỏ. Chưa có upload: cột này chỉ lưu ảnh nằm ở đâu.
- **Dữ liệu demo**: `pnpm db:seed:demo` (sau `pnpm db:seed`) tạo 4 loại mặt hàng, 4 danh mục, nhóm size và 12 sản phẩm có ảnh. Chạy lại an toàn: sản phẩm có SKU đã tồn tại được bỏ qua; loại có sẵn được bổ sung thuộc tính còn thiếu, và nếu dữ liệu demo không khớp định nghĩa đang lưu thì dừng, không ghi gì. Chỉ dùng cho máy dev và ảnh chụp màn hình.
- **Schema Prisma tách file**: `prisma/schema.prisma` (nền tảng, auth, audit) và `prisma/catalog.prisma`; `prisma.config.mts` trỏ Prisma vào cả thư mục `prisma/`.

## 7. Chưa làm

- Truyền chi nhánh vào truy vấn danh mục POS.
- Upload ảnh thật (chọn nơi lưu: S3/R2...).
- Danh sách chi nhánh cho web: màn bảng giá đang hiện id chi nhánh vì chưa có endpoint liệt kê chi nhánh.
- Audit log cho thay đổi catalog (`catalog.*`).
- Sửa `options` của thuộc tính `enum` sau khi tạo (cần quy tắc cho sản phẩm đang dùng giá trị bị bỏ).
- Xóa danh mục (cần biết sản phẩm nào đang dùng).
- Test tích hợp với DB thật trong CI: các test hiện tại dùng store trong bộ nhớ; luồng DB đã được kiểm tay trên PostgreSQL 16.

## 8. Web A12 và A13

- **A12, Danh sách sản phẩm**. Tìm theo tên hoặc SKU, lọc theo loại mặt hàng, danh mục, chi nhánh bán, thuộc tính và trạng thái. Danh sách dùng cursor, hiển thị ảnh, giá gốc, trạng thái và phạm vi bán. Người có quyền quản lý có thể ngừng bán, bán lại và mở hộp thoại sửa phạm vi trong quyền được cấp.
- **A13, Chi tiết sản phẩm**. Tạo và sửa từ các tab Thông tin chung, Thuộc tính, Biến thể và giá, Phạm vi bán. Loại có cờ `has_options` hiện thêm tab Tùy chọn và mục thêm. Form dùng schema chung với API, báo lỗi ở tab tương ứng và hỏi trước khi rời trang có thay đổi chưa lưu. Các ô chọn dữ liệu cấu hình có liên kết mở màn thiết lập trong tab mới.
- **API phục vụ hai màn**. `GET /catalog/products?q=…` tìm chuỗi con trong tên hoặc SKU trước khi phân trang và kết hợp được với các bộ lọc. `PUT /catalog/products/:id/options` nhận `optionGroupIds` và cặp `{ id, optionValues }` của từng biến thể hiện có. API kiểm tra tổ hợp và cập nhật các liên kết cùng giá trị tùy chọn trong một giao dịch. Lệnh ghi cần `catalog.manage`. Danh sách loại mặt hàng đọc được với `menu.view` hoặc `catalog.manage`.
- **Khác mock**. Loại mặt hàng và SKU đã lưu được giữ cố định theo API. Contract chưa có mô tả, tồn kho hoặc số lần bán trong dữ liệu sản phẩm. Đợt này chưa có nút xóa sản phẩm và chưa làm các tab Chế biến, Lô và hạn dùng, Số serial, Dịch vụ. Ảnh chỉ lưu địa chỉ. Chỉ báo số lượng trên A12 đếm các sản phẩm đã tải vì API cursor chưa trả tổng số.
