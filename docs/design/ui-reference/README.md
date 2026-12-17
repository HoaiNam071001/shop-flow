# ShopFlow UI

Nền tảng giao diện cho ShopFlow: POS, màn hình bếp (KDS), trang gọi món QR và trang quản trị. Phong cách **gọn, rõ ràng, theo ghosthand**: các lớp nền trung tính phân biệt rõ (chrome, thanh bên, nội dung, bề mặt, ô nhập), một màu nhấn duy nhất, nền phụ là màu pha độ trong suốt thấp thay vì thêm màu mới, số và mã dùng font mono. Theme tối là bảng **Slate** (xám ám xanh, lớp càng cao càng sáng).

Hệ thống trung tính về ngành. Màu danh mục và theme chi nhánh là dữ liệu cấu hình, chỉ ghi đè token, không đổi bố cục. Nguồn sự thật của token nằm trong code: `packages/ui/src/tokens/tokens.json` của repo shop-flow.

## Nguyên tắc

1. **Nhẹ, ít màu.** Nền và bề mặt là màu trung tính cố định. Chỉ một màu nhấn (`accent`), dùng cho trạng thái: mục đang chọn, công tắc bật, gạch dưới tab, nút chính.
2. **Opacity thay vì màu mới.** Chip, ô icon, nền segmented, nhãn trạng thái dùng màu pha trong suốt (`bg-subtle`, `accent-subtle`, `danger-subtle`…).
3. **Gradient chỉ ở 3 chỗ:** nút chính (accent 82% → accent), viền ô nhập đang focus (accent → accent 20%), viền mục đang chọn. Luôn là một màu nhạt dần.
4. **Gọn.** Điều khiển 30px, ô nhập và mục menu 34px, hàng danh sách và mục thanh bên 36px. Riêng POS, KDS, trang QR giữ vùng chạm 44–48px.
5. **Bo góc nhỏ:** `radius-xs` 5 (badge nhỏ, phím), `radius-sm` 7 (nút, ô nhập), `radius-md` 9 (thẻ, ô món), `radius-lg` 12 (popover, hộp thoại). Nhãn trạng thái bo tròn.
6. **Số, mã, thời gian, tiền** dùng `font-mono` với chữ số đều độ rộng.
7. **Mọi màn đều có trạng thái** đang tải (`Skeleton`), lỗi (`Alert`), trống (`EmptyState`).

## Màu

Hai theme `light` (mặc định) và `dark` (Slate), chọn bằng `data-theme` trên `<html>`. Mọi cặp chữ/nền dưới đây đạt WCAG AA (4.5:1) ở cả hai theme.

| Vai trò | Token | Dùng cho |
|---|---|---|
| Nền nội dung | `bg-window` | Vùng nội dung, lưới món POS |
| Chrome | `bg-chrome` | Thanh tiêu đề, toolbar, thanh trạng thái, chân hộp thoại |
| Thanh bên | `bg-sidebar` | Danh mục, điều hướng quản trị |
| Bề mặt | `bg-content` | Thẻ, bảng, cột đơn, popover, hộp thoại |
| Khối con | `bg-panel` | Khối thu gọn bên trong thẻ |
| Ô nhập | `bg-field` | Ô nhập, select |
| Nổi | `bg-raised` | Mục đang chọn của segmented |
| Pha trong suốt | `bg-subtle`, `bg-hover`, `bg-pressed`, `bg-group` | Chip, ô icon; hover; nhấn; khung nhóm nét đứt |
| Viền | `border`, `border-subtle`, `border-strong` | Viền thường; kẻ dòng; hover và nét đứt |
| Chữ | `text`, `text-secondary`, `text-tertiary` | Nội dung; phụ và icon; chỉ placeholder và ⓘ |
| Nhấn | `accent`, `accent-hover`, `accent-text`, `on-accent` | Nút chính, mục chọn; link; chữ trên nền nhấn |
| Nhấn nhạt | `accent-subtle`, `accent-subtle-text` | Nhãn "Mới", dòng chọn, mục thanh bên đang chọn |
| Thành công | `success`, `success-subtle`, `success-text` | Đã xong, đã thanh toán, đang kết nối |
| Cảnh báo (cam) | `warning`, `warning-subtle`, `warning-text` | Nhãn Đã gửi bếp, chờ duyệt, sắp hết. Nền đặc `warning` chỉ cho biểu tượng và chấm, không đặt chữ |
| Nguy hiểm | `danger`, `danger-hover`, `danger-subtle`, `danger-text` | Hủy, lỗi, tạm hết |
| Lớp phủ | `overlay` | Nền sau hộp thoại |
| Đảo màu | `bg-inverse`, `text-inverse` | Tooltip |
| Danh mục | `cat-<màu>`, `-tint` (16%/24%), `-soft` (8%/12%), `-ink` | orange, green, pink, gold, teal, indigo |

Quy tắc:
- Chữ trên nền đặc `accent`, `success`, `warning`, `danger`, `neutral` luôn là `on-accent` (trắng ở theme sáng, xanh đậm `#0B1B33` ở theme tối).
- Chữ trên nền pha dùng token `-text` (hoặc `-ink` với danh mục) cùng họ.
- Nút phá hủy (Hủy món, Hoàn tiền) dùng nền `danger-subtle`, chữ `danger-text`, không dùng nền đỏ đặc.
- Màu danh mục chỉ để nhận diện nhóm món, không thay màu trạng thái.

## Chữ

Font **Segoe UI Variable** trên Windows, **Plus Jakarta Sans** ở nơi khác (tự host qua `@fontsource`, có tiếng Việt, chạy offline). Mono: **Cascadia Mono**, dự phòng **JetBrains Mono**.

| Style | Cỡ / dòng | Dùng cho |
|---|---|---|
| `display` | 22/28, 600 | Tiêu đề trang, số lớn trên dashboard |
| `title` | 19/26, 600 | Tên tài liệu, tổng tiền |
| `headline` | 16/22, 600 | Tiêu đề khối, hộp thoại |
| `body-lg` | 14/20 | Chữ mặc định; POS, KDS, trang QR |
| `body` | 13/18 | Bảng, quản trị dày |
| `body-strong` | 13/18, 600 | Tên món, tiêu đề bảng |
| `caption` | 12/16 | Gợi ý, thời gian, thanh trạng thái |
| `label` | 11/14, 600 | Nhãn nhóm, badge |
| `mono` | 12/16 | Mã đơn, SKU, giờ, phím tắt |

## Khoảng cách, kích thước

- Lưới 4px: `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-10` 40 · `space-12` 48.
- Điều khiển: `size-control-sm` 24, `size-control-md` 30, `size-control-lg` 34 (ô nhập, mục menu), `size-row` 36 (hàng danh sách, thanh bên), `size-touch` 44, `size-touch-lg` 48 (nút chính POS).

## Bố cục theo bề mặt

| Bề mặt | Bố cục |
|---|---|
| POS (tablet ngang ≥ 1280×800) | Thanh tiêu đề `bg-chrome` · `Sidebar` danh mục · lưới `ProductTile` · cột đơn với `OrderLine` và hai nút `xl` (Gửi bếp nút thường, Thanh toán `primary`) · thanh trạng thái (ca, kết nối) |
| KDS | Chữ `body-lg` trở lên, thẻ đơn theo cột trạng thái |
| Trang QR (điện thoại) | Một cột, danh mục cuộn ngang, thanh giỏ cố định đáy |
| Quản trị | `Sidebar` 216px (mục chọn: nền `accent-subtle` + vạch trái accent) · `Toolbar` · `Table` trong `Card` · bộ lọc trong `Sheet` · thanh trạng thái |

## Giọng văn

- Tiếng Việt, ngắn, động từ đứng đầu nhãn nút: "Thêm món", "Gửi bếp", "Thanh toán".
- Viết hoa chữ đầu câu, không viết hoa toàn bộ (trừ mã viết tắt).
- Tiền: số nguyên, dấu chấm phân cách nghìn, hậu tố "đ": `147.000 đ`, hiển thị bằng font mono. Dùng `formatMoney`.
- Lỗi nói cách sửa: "Mã SKU đã tồn tại." thay vì "Dữ liệu không hợp lệ".
- Hành động không hoàn tác được luôn hỏi lại bằng `Modal`, nêu rõ hậu quả.

## Biểu tượng

Biểu tượng nét 24×24, nét 1.8, đầu bo tròn, màu theo `currentColor` (mặc định `text-secondary`), qua component `Icon`. Cỡ 16 trong nút và dòng, 20 trên POS. Biểu tượng đứng một mình phải có nhãn (`IconButton` bắt buộc `label`).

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
