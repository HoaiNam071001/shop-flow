# ShopFlow UI

Nền tảng giao diện cho ShopFlow: POS, màn hình bếp (KDS), trang gọi món QR và trang quản trị. Phong cách **gọn, vuông vắn, lấy cảm hứng từ macOS**: thanh công cụ trên cùng, thanh bên nền xám nhạt, nội dung trên nền trắng, chia vùng bằng đường kẻ mảnh, một màu nhấn chàm.

Hệ thống trung tính về ngành: dùng cho quán ăn, bán lẻ, dịch vụ. Màu danh mục và theme chi nhánh là dữ liệu cấu hình, chỉ ghi đè token, không đổi bố cục.

## Nguyên tắc

1. **Nhanh hơn đẹp.** Thu ngân thao tác trong giờ cao điểm: một đơn tại quầy dưới 30 giây. Vùng chạm tối thiểu `size-touch` (44px), nút chính POS `size-touch-lg` (52px).
2. **Vuông vắn, nhất quán.** Bo góc chỉ có 4 bậc: `radius-xs` 4px (badge, phím), `radius-sm` 6px (nút, ô nhập), `radius-md` 8px (thẻ, ô món, popover), `radius-lg` 10px (hộp thoại). Không nút tròn dạng viên thuốc.
3. **Phẳng.** Không gradient. Bóng chỉ cho lớp nổi: `shadow-popover` (menu, toast), `shadow-modal` (hộp thoại, bảng bên).
4. **Màu có nghĩa.** Một màu nhấn (`accent`, chàm) cho hành động chính và mục đang chọn. Xanh lá, cam, đỏ **chỉ** dành cho trạng thái. Màu danh mục chỉ để nhận diện nhóm món.
5. **Phân cấp bằng chữ.** Đậm 600 cho tiêu đề và số tiền, `text-secondary` cho thông tin phụ. Số tiền luôn dùng chữ số đều độ rộng (`font-variant-numeric: tabular-nums`).
6. **Mọi màn đều có trạng thái** đang tải (`Skeleton`), lỗi (`Alert`), trống (`EmptyState`).

## Màu

Hai theme `light` (mặc định) và `dark`, chọn bằng `data-theme` trên `<html>`. Mọi cặp chữ/nền dưới đây đạt WCAG AA (4.5:1) ở cả hai theme.

| Vai trò | Token | Dùng cho |
|---|---|---|
| Nền ứng dụng | `bg-window` | Nền sau các panel |
| Thanh bên | `bg-sidebar` | Danh mục, điều hướng quản trị |
| Nội dung | `bg-content` | Thẻ, bảng, cột đơn, hộp thoại |
| Nền phụ | `bg-subtle`, `bg-hover`, `bg-pressed` | Ô nhập, tiêu đề bảng; hover; nhấn |
| Viền | `border`, `border-subtle`, `border-strong` | Viền điều khiển; kẻ dòng; viền khi hover |
| Chữ | `text`, `text-secondary`, `text-tertiary` | Nội dung; phụ; chỉ placeholder và trạng thái tắt |
| Nhấn | `accent`, `accent-hover`, `accent-text`, `on-accent` | Nút chính, mục chọn; link; chữ trên nền nhấn |
| Nhấn nhạt | `accent-subtle`, `accent-subtle-text` | Nhãn, dòng chọn, thông báo info |
| Thành công | `success`, `success-subtle`, `success-text` | Đã xong, đã thanh toán, đang kết nối |
| Cảnh báo | `warning`, `warning-subtle`, `warning-text` | Đã gửi bếp, chờ duyệt, sắp hết |
| Nguy hiểm | `danger`, `danger-hover`, `danger-subtle`, `danger-text` | Hủy, lỗi, tạm hết |
| Lớp phủ | `overlay` | Nền sau hộp thoại |
| Đảo màu | `bg-inverse`, `text-inverse` | Tooltip |
| Trung tính đặc | `neutral` | Chấm và dấu cần chữ trắng |
| Danh mục | `cat-<màu>`, `cat-<màu>-tint`, `cat-<màu>-ink` | orange, green, pink, gold, teal, indigo |

Quy tắc:
- Chữ trên nền `accent`, `success`, `warning`, `danger`, `neutral` luôn là `on-accent`.
- Chữ trên nền nhạt dùng token `-text` (hoặc `-ink` với danh mục) cùng họ, không dùng `text`.
- `text-tertiary` không dùng cho nội dung cần đọc.
- Trạng thái không chỉ dựa vào màu: luôn có chữ (Badge) hoặc biểu tượng đi kèm.

## Chữ

Font **Inter** (Google Fonts), dự phòng `-apple-system, system-ui`. Mã đơn, SKU, phím tắt dùng `font-mono`.

| Style | Cỡ / dòng | Dùng cho |
|---|---|---|
| `display` | 28/34, 600 | Tiêu đề trang quản trị, số lớn trên dashboard |
| `title` | 22/28, 600 | Tổng tiền, tiêu đề lớn |
| `headline` | 17/24, 600 | Tiêu đề khối, hộp thoại |
| `body-lg` | 15/22 | Màn cảm ứng: POS, KDS, trang QR |
| `body` | 13/20 | Mặc định trong quản trị |
| `body-strong` | 13/20, 600 | Nhấn mạnh, tiêu đề bảng |
| `caption` | 12/16 | Gợi ý, thời gian, metadata |
| `label` | 11/14, 600 | Nhãn nhóm trong thanh bên |
| `mono` | 12/16 | Mã đơn, SKU |

## Khoảng cách, kích thước

- Lưới 4px: `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-10` 40 · `space-12` 48.
- Điều khiển: `size-control-sm` 26px (bảng dày), `size-control-md` 32px (quản trị), `size-control-lg` 40px (form tablet), `size-touch` 44px, `size-touch-lg` 52px.

## Bố cục theo bề mặt

| Bề mặt | Bố cục |
|---|---|
| POS (tablet ngang ≥ 1280×800) | `Toolbar` 52px · `Sidebar` danh mục 200px · lưới `ProductTile` 4 cột · cột đơn 360px gồm `OrderLine` và hai nút `xl` (Gửi bếp `warning`, Thanh toán `primary`) |
| KDS | Chữ `body-lg` trở lên, thẻ đơn theo cột trạng thái, màu thời gian chờ theo tone |
| Trang QR (điện thoại) | Một cột, `SegmentedControl` danh mục cuộn ngang, thanh giỏ cố định đáy |
| Quản trị | `Sidebar` điều hướng 220px · `Toolbar` có tìm kiếm và nút chính · `Table` trong `Card` · bộ lọc trong `Sheet` |

## Giọng văn

- Tiếng Việt, ngắn, động từ đứng đầu nhãn nút: "Thêm món", "Gửi bếp", "Thanh toán".
- Viết hoa chữ đầu câu, không viết hoa toàn bộ (trừ mã viết tắt).
- Tiền: số nguyên, dấu chấm phân cách nghìn, hậu tố "đ": `147.000 đ`. Dùng `formatMoney`.
- Lỗi nói cách sửa: "Mã SKU đã tồn tại." thay vì "Dữ liệu không hợp lệ".
- Hành động không hoàn tác được luôn hỏi lại bằng `Modal`, nêu rõ hậu quả.

## Biểu tượng

Biểu tượng nét 24×24, nét 1.8, đầu bo tròn, màu theo `currentColor`, qua component `Icon`. Cỡ 16 trong nút và dòng, 20 trên POS. Biểu tượng đứng một mình phải có nhãn (`IconButton` bắt buộc `label`).

## Focus và truy cập

- Focus bàn phím: viền 2px `focus`, cách 2px. Không tắt focus.
- Điều khiển là phần tử thật (`button`, `input`, `select`); hộp thoại có `role="dialog"`, đóng bằng Esc.
- Hỗ trợ giảm chuyển động: vòng quay chậm lại, skeleton không nhấp nháy.

## Component

39 component trong `window.ShopFlowUI` (React 18), nhóm:

- **Actions**: Button, IconButton, ButtonGroup, Icon
- **Inputs**: TextField, Textarea, Select, SearchField, Checkbox, RadioGroup, Switch, Stepper, Kbd
- **Navigation**: Tabs, SegmentedControl, Sidebar, Breadcrumb, Pagination, Toolbar
- **Overlays**: Modal, Sheet, Menu, Tooltip
- **Feedback**: Toast, Alert, Badge, Skeleton, ProgressBar, Spinner
- **Data display**: Avatar, Card, StatCard, Table, EmptyState, Divider
- **POS**: ProductTile, OrderLine, NumericKeypad, MoneyDisplay

Hàm tiện ích: `formatMoney(value)`.

Khi dựng `packages/ui` thật trong repo `shop-flow`, các token này là nguồn sự thật: xuất thành CSS variables và cấu hình Tailwind, component viết lại bằng TypeScript theo cùng API.
