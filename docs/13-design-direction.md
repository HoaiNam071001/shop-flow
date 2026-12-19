# Hướng thiết kế giao diện

Đầu vào: [12-screens.md](12-screens.md). Áp dụng cho POS, KDS, quản trị và trang QR. Design tokens ở đây là bộ **mặc định**; theme động ([06-config-theme.md](06-config-theme.md)) chỉ ghi đè token, không đổi bố cục.

## 1. Phong cách

**Gọn, rõ ràng, theo [ghosthand](https://github.com/HoaiNam071001/ghosthand)** (`design/theme.css`, `design/DESIGN.md` của repo đó). Thay cho hướng "vuông vắn kiểu macOS" ban đầu.

| Nguyên tắc              | Cách làm                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lớp nền rõ ràng         | Chrome (thanh tiêu đề, toolbar, thanh trạng thái), thanh bên, vùng nội dung, bề mặt (thẻ, hộp thoại), ô nhập: mỗi lớp một màu trung tính riêng, chia bằng đường kẻ mảnh |
| Một màu nhấn            | `accent` chỉ cho trạng thái: mục đang chọn, công tắc bật, gạch dưới tab, nút chính                                                                                      |
| Opacity thay vì màu mới | Chip, ô icon, nền segmented, nhãn trạng thái, nút phá hủy là màu pha độ trong suốt thấp                                                                                 |
| Gradient 3 chỗ          | Nút chính, viền ô nhập đang focus, viền mục đang chọn; luôn một màu nhạt dần                                                                                            |
| Gọn                     | Nút 30px, ô nhập và mục menu 34px, hàng danh sách 36px; POS, KDS, QR giữ vùng chạm 44–48px                                                                              |
| Bo góc nhỏ              | 5 / 7 / 9 / 12px; nhãn trạng thái bo tròn                                                                                                                               |
| Mono cho số             | Tiền, mã đơn, giờ, phím tắt dùng font mono, chữ số đều độ rộng                                                                                                          |
| Theme tối Slate         | Xám ám xanh, lớp càng cao càng sáng; màu nhấn xanh sáng `#60A5FA`, chữ trên nền nhấn xanh đậm                                                                           |
| Trung tính về ngành     | Màu danh mục là dữ liệu cấu hình, không viết cứng                                                                                                                       |

## 2. Design tokens mặc định

> **Nguồn sự thật của token:** `packages/ui/src/tokens/tokens.json` trong code (bản sao tham chiếu: [design/ui-reference/tokens.json](design/ui-reference/tokens.json)). Bảng dưới là tóm tắt; khi khác nhau thì theo file JSON.

| Nhóm       | Token                                                                | Sáng                                                                                               | Tối (Slate)                       |
| ---------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------- |
| Nền        | `bg-window` / `bg-chrome` / `bg-sidebar`                             | `#F6F7F9` / `#FBFBFC` / `#F3F4F7`                                                                  | `#171B22` / `#171B22` / `#1B2029` |
| Bề mặt     | `bg-content` / `bg-field` / `bg-raised`                              | `#FFFFFF`                                                                                          | `#222833` / `#2E3644` / `#3D4759` |
| Pha        | `bg-subtle` / `bg-hover`                                             | ink 4.5% / 5%                                                                                      | `#2E3644`                         |
| Viền       | `border` / `border-strong`                                           | `#E6E8EC` / `#D3D6DC`                                                                              | `#343D4D` / `#4A5568`             |
| Chữ        | `text` / `text-secondary` / `text-tertiary`                          | `#16181D` / `#636A76` / `#9AA0AA`                                                                  | `#F1F5F9` / `#9AA6B8` / `#6B7689` |
| Nhấn       | `accent` / `accent-text` / `on-accent`                               | `#4F6BED` / `#3B55CF` / trắng                                                                      | `#60A5FA` / `#93C5FD` / `#0B1B33` |
| Trạng thái | `success` / `warning` / `danger` (+ `-subtle`, `-text`)              | `#2E7D48` / `#EA580C` (cam) / `#D6343A`                                                            | `#4ADE80` / `#FB923C` / `#F87171` |
| Danh mục   | `cat-<màu>` + `-tint` 16% / `-soft` 8% / `-ink`                      | orange, green, pink, gold, teal, indigo                                                            | tint 24% / soft 12%               |
| Bo góc     | `radius-xs` / `sm` / `md` / `lg`                                     | 5 / 7 / 9 / 12 px                                                                                  |                                   |
| Kích thước | `size-control-sm/md/lg`, `size-row`, `size-touch`, `size-touch-lg`   | 24 / 30 / 34, 36, 44, 48 px                                                                        |                                   |
| Chữ        | `font-sans` / `font-mono`                                            | Segoe UI Variable → Plus Jakarta Sans / Cascadia Mono → JetBrains Mono (tự host qua `@fontsource`) |                                   |
| Cỡ chữ     | display / title / headline / body-lg / body / caption / label / mono | 22 / 19 / 16 / 14 / 13 / 12 / 11 / 12 px                                                           |                                   |

Mọi cặp chữ/nền đạt tương phản WCAG AA ở cả hai theme (đã kiểm tra bằng script khi đổi token).

## 3. Quy tắc theo bề mặt

| Bề mặt   | Đặc điểm                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POS      | Tablet ngang 1280×800 trở lên. Ba vùng: danh mục (sidebar) · lưới món · đơn hiện tại. Nút chính (gửi bếp, thanh toán) cố định đáy cột đơn. Hỗ trợ phím tắt khi có bàn phím |
| KDS      | Chữ lớn, tương phản cao, thẻ đơn theo cột; màu chỉ báo thời gian chờ                                                                                                       |
| Quản trị | Bố cục kiểu Finder/System Settings: sidebar nhóm chức năng, toolbar có tìm kiếm và bộ chọn chi nhánh, bảng dữ liệu kẻ dòng mảnh                                            |
| Trang QR | Điện thoại dọc, một cột, thanh giỏ hàng cố định đáy                                                                                                                        |

## 4. Kế hoạch thiết kế

| Đợt                    | Màn hình                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Trạng thái                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo phong cách        | P03 Bán hàng (một trang, bấm được: lọc danh mục, thêm món, đổi số lượng, đổi kênh)                                                                                                                                                                                                                                                                                                                                                                            | Đã có theo phong cách cũ (macOS, màu chàm): [canvas ShopFlow POS demo](https://claude.ai/artifact/HBBTFWqj4ymVqdC3ZhpxDh) (riêng tư). Cần làm lại theo phong cách ghosthand |
| Đợt 1                  | P04, P08, P02, P05, K02, Q02-Q04, C07, A10, A13, A51                                                                                                                                                                                                                                                                                                                                                                                                          | Chưa làm                                                                                                                                                                    |
| Đợt 2                  | Các màn ★★ trong [12-screens.md](12-screens.md)                                                                                                                                                                                                                                                                                                                                                                                                               | Chưa làm                                                                                                                                                                    |
| Nền UI (design system) | Token sáng/tối, kiểu chữ, khoảng cách, bo góc, bóng; 39 component: Button, IconButton, ButtonGroup, Icon, TextField, Textarea, Dropdown, SearchField, Checkbox, RadioGroup, Switch, Stepper, Kbd, Tabs, SegmentedControl, Sidebar, Breadcrumb, Pagination, Toolbar, Modal, Sheet, Menu, Tooltip, Toast, Alert, Badge, Skeleton, ProgressBar, Spinner, Avatar, Card, StatCard, Table, EmptyState, Divider, ProductTile, OrderLine, NumericKeypad, MoneyDisplay | Đã có bản tham chiếu                                                                                                                                                        |
| `packages/ui`          | Token thành CSS variables (sinh từ `tokens.json`), component TypeScript theo cùng API, có test                                                                                                                                                                                                                                                                                                                                                                | Đã có token và Button, Badge, TextField, Modal; các component khác thêm dần theo màn hình                                                                                   |

Bản thiết kế được lưu trên canvas Design của Claude; khi chốt sẽ xuất ảnh vào `docs/design/`.

## 5. Ghi chú từ bản demo P03

- Bố cục ba vùng: danh mục 200px, lưới món 4 cột, đơn hiện tại 360px; tablet 1280×800.
- Món đã gửi bếp có nhãn "Đã gửi bếp", không giảm được số lượng (phải qua yêu cầu hủy).
- Món tạm hết hiện mờ kèm nhãn, không chọn được.
- Nút chính đặt đáy cột đơn: "Gửi bếp (n)" và "Thanh toán"; tổng tiền 22px, chữ số đều độ rộng.
- Màu: mỗi danh mục một màu (biểu tượng ở thanh bên, ô viết tắt trên thẻ món, chấm màu ở dòng đơn); nút "Gửi bếp" là nút thường, chỉ "Thanh toán" dùng màu nhấn; nhãn "Đã gửi bếp" dùng cam tươi (`warning-subtle` + `warning-text`). Màu danh mục là dữ liệu cấu hình (lưu theo danh mục), không viết cứng.
- Theo phong cách ghosthand, mục danh mục đang chọn chuyển sang nền `accent-subtle` + vạch trái accent (thay vì tô màu nhấn đặc), giá tiền dùng font mono.
- Dữ liệu món và giá trong demo là mẫu minh họa.
