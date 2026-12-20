# Liên kết thiết lập trong mock

Mọi ô chọn có danh sách lấy từ dữ liệu người dùng cấu hình phải có đường dẫn tới màn quản lý dữ liệu đó. Với ô có nhãn hiển thị, đặt link cạnh nhãn, căn phải. Với ô lọc ẩn nhãn, đặt mục quản lý cuối danh sách, sau đường kẻ. Mục này dùng được bằng phím mũi tên và Enter. Mở link sang tab mới để giữ giá trị đã chọn và dữ liệu đang sửa.

Danh sách cố định của hệ thống, như trạng thái bán, FEFO/FIFO, chế độ phạm vi bán và ngành mẫu của bảng Xem thử, dùng chú thích `/* enum hệ thống */` trong JavaScript. Đánh dấu `data-system-enum` trên các thẻ `<select>` tương ứng để kiểm tra độ phủ.

| Khóa nguồn | Màn thiết lập | Mock |
| --- | --- | --- |
| `productType` | A10 · Loại mặt hàng | [Có](a10-product-types.html) |
| `category` | A11 · Danh mục | [Có](a11-categories.html) |
| `branch` | A50 · Chi nhánh | [Có](a50-branches.html) |
| `attribute` | A10 · Thuộc tính theo loại mặt hàng | [Có](a10-product-types.html) |
| `optionGroup` | A14 · Nhóm tùy chọn | [Có](a14-option-groups.html) |
| `modifierGroup` | A14 · Nhóm mục thêm | [Có](a14-option-groups.html) |
| `staffRole` | A41 · Vai trò | [Có](a41-roles.html) |
| `staff` | A40 · Nhân viên | [Có](a40-staff.html) |
| `station` | A52 · Trạm chế biến | [Có](a52-stations.html) |
| `printer` | A52 · Máy in | [Có](a52-stations.html#printers) |
| `bankAccount` | A53 · Tài khoản nhận tiền | [Có](a53-payments.html#accounts) |
| `stockItem` | A22 · Mặt hàng kho | [Có](a22-stock-items.html) |
| `unit` | A22 · Đơn vị tính | [Có](a22-stock-items.html#units) |
| `product` | A12 · Danh sách sản phẩm | [Có](a12-products.html) |
| `priceBook` | A15 · Bảng giá | [Có](a15-price-books.html) |
| `floorZone` | A51 · Khu vực của sơ đồ bàn | [Có](p02b-floor-editor.html) |

Thêm một dòng `{ label, code, href }` vào `MANAGE` trong [manage-link.js](manage-link.js). Nạp `manage-link.css` và `manage-link.js`, đặt `data-manage="khóa"` trên ô chọn rồi gọi `enhanceSelect(selectEl)`. Với nhóm checkbox hoặc tiêu đề, dùng `ManageLink.html('khóa')`. Đặt `href: null` khi chưa có mock để hiện nhãn “sắp có” với `aria-disabled`. Khi có mock, cập nhật `href` ở dòng tương ứng trong registry.

A13 mang khóa loại mặt hàng hoặc khóa nhóm trong phần hash khi mở A10 hoặc A14. Các mock đích hiện mở danh sách.

Khi triển khai ứng dụng, component `Dropdown` của `@shopflow/ui` sẽ nhận các prop kiểu `manageHref` và `manageLabel` để hiển thị đường dẫn thiết lập.
