# Hướng thiết kế giao diện

Đầu vào: [12-screens.md](12-screens.md). Áp dụng cho POS, KDS, quản trị và trang QR. Design tokens ở đây là bộ **mặc định**; theme động ([06-config-theme.md](06-config-theme.md)) chỉ ghi đè token, không đổi bố cục.

## 1. Phong cách

**Gọn gàng, vuông vắn, lấy cảm hứng từ macOS.**

| Nguyên tắc          | Cách làm                                                                                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cửa sổ ứng dụng     | Thanh công cụ (toolbar) trên cùng, thanh bên (sidebar) màu nền nhạt, vùng nội dung trắng; chia cột bằng đường kẻ mảnh                                       |
| Vuông vắn           | Bo góc nhỏ và nhất quán: 6px cho nút/ô nhập, 8px cho thẻ, 10px cho cửa sổ/hộp thoại. Không dùng nút tròn dạng viên thuốc trừ nhãn trạng thái                |
| Gọn                 | Lưới 4px, mật độ vừa phải, chữ 13-14px cho giao diện quản trị; POS tăng cỡ vùng chạm                                                                        |
| Phẳng               | Không gradient, bóng rất nhẹ chỉ cho cửa sổ nổi (popover, hộp thoại)                                                                                        |
| Màu tiết chế        | Nền trung tính, một màu nhấn **chàm** (`#4F46E5`), màu trạng thái chỉ dùng cho trạng thái. Không dùng xanh lá, cam, đỏ làm màu nhấn vì trùng màu trạng thái |
| Phân cấp bằng chữ   | Đậm 600 cho tiêu đề, xám phụ cho thông tin phụ; số tiền dùng chữ số đều độ rộng (tabular)                                                                   |
| Trung tính về ngành | Không biểu tượng hay màu gắn với cà phê; theme chi nhánh thêm logo và màu nhấn                                                                              |

## 2. Design tokens mặc định

| Nhóm         | Token                            | Giá trị (sáng)                                                                                                                                                                              |
| ------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nền          | `bg.window`                      | `#F5F5F7`                                                                                                                                                                                   |
|              | `bg.sidebar`                     | `#ECECEE`                                                                                                                                                                                   |
|              | `bg.content`                     | `#FFFFFF`                                                                                                                                                                                   |
|              | `bg.subtle`                      | `#F2F2F4`                                                                                                                                                                                   |
| Viền         | `border.default`                 | `#D9D9DE`                                                                                                                                                                                   |
|              | `border.subtle`                  | `#E8E8EC`                                                                                                                                                                                   |
| Chữ          | `text.primary`                   | `#1D1D1F`                                                                                                                                                                                   |
|              | `text.secondary`                 | `#6E6E73`                                                                                                                                                                                   |
|              | `text.tertiary`                  | `#A1A1A6`                                                                                                                                                                                   |
| Nhấn         | `accent`                         | `#4F46E5` (chàm)                                                                                                                                                                            |
|              | `accent.subtle`                  | `#EEEDFD` (chữ trên nền này: `#3730A3`)                                                                                                                                                     |
| Trạng thái   | `success` / `warning` / `danger` | `#1F9D55` / `#C77700` / `#D93025`                                                                                                                                                           |
| Màu danh mục | `category.1`…`category.6`        | Cam `#D9731A`, xanh lá `#2E9E5B`, hồng `#DB3F75`, vàng đậm `#B8860B`, xanh ngọc `#1C97B0`; mục "Tất cả" dùng màu nhấn. Mỗi màu có `tint` (nền nhạt) và `ink` (chữ đậm) để đạt tương phản AA |
| Bo góc       | `radius.sm` / `md` / `lg`        | 6 / 8 / 10 px                                                                                                                                                                               |
| Khoảng cách  | `space.*`                        | Bội số 4px: 4, 8, 12, 16, 20, 24, 32                                                                                                                                                        |
| Chữ          | `font.sans`                      | SF Pro trên Apple, Inter cho nền tảng khác                                                                                                                                                  |
|              | `font.size`                      | 12 (phụ), 13 (nội dung), 15 (POS), 17 (tiêu đề), 22 (tổng tiền)                                                                                                                             |
| Vùng chạm    | `touch.min`                      | 44px (POS, KDS, trang QR)                                                                                                                                                                   |

Có bộ tối (dark) tương ứng; mọi cặp chữ/nền đạt tương phản WCAG AA.

> **Nguồn sự thật của token:** `packages/ui/src/tokens/tokens.json` trong code (bản sao tham chiếu: [design/ui-reference/tokens.json](design/ui-reference/tokens.json)) (51 màu cho cả sáng và tối, 9 kiểu chữ, khoảng cách, bo góc, bóng, kích thước điều khiển). Bảng trên là tóm tắt; khi khác nhau thì theo file JSON. Bản tham chiếu có xem trước trực tiếp nằm ở design system **ShopFlow UI** trên Claude (riêng tư): https://claude.ai/artifact/8uCc2jNpbZ6Pv2DdrhHtnr

## 3. Quy tắc theo bề mặt

| Bề mặt   | Đặc điểm                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POS      | Tablet ngang 1280×800 trở lên. Ba vùng: danh mục (sidebar) · lưới món · đơn hiện tại. Nút chính (gửi bếp, thanh toán) cố định đáy cột đơn. Hỗ trợ phím tắt khi có bàn phím |
| KDS      | Chữ lớn, tương phản cao, thẻ đơn theo cột; màu chỉ báo thời gian chờ                                                                                                       |
| Quản trị | Bố cục kiểu Finder/System Settings: sidebar nhóm chức năng, toolbar có tìm kiếm và bộ chọn chi nhánh, bảng dữ liệu kẻ dòng mảnh                                            |
| Trang QR | Điện thoại dọc, một cột, thanh giỏ hàng cố định đáy                                                                                                                        |

## 4. Kế hoạch thiết kế

| Đợt                    | Màn hình                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Trạng thái                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Demo phong cách        | P03 Bán hàng (một trang, bấm được: lọc danh mục, thêm món, đổi số lượng, đổi kênh)                                                                                                                                                                                                                                                                                                                                                                          | Đã có: [canvas ShopFlow POS demo](https://claude.ai/artifact/HBBTFWqj4ymVqdC3ZhpxDh) (riêng tư, chỉ chủ tài khoản mở được) |
| Đợt 1                  | P04, P08, P02, P05, K02, Q02-Q04, C07, A10, A13, A51                                                                                                                                                                                                                                                                                                                                                                                                        | Chưa làm                                                                                                                   |
| Đợt 2                  | Các màn ★★ trong [12-screens.md](12-screens.md)                                                                                                                                                                                                                                                                                                                                                                                                             | Chưa làm                                                                                                                   |
| Nền UI (design system) | Token sáng/tối, kiểu chữ, khoảng cách, bo góc, bóng; 39 component: Button, IconButton, ButtonGroup, Icon, TextField, Textarea, Select, SearchField, Checkbox, RadioGroup, Switch, Stepper, Kbd, Tabs, SegmentedControl, Sidebar, Breadcrumb, Pagination, Toolbar, Modal, Sheet, Menu, Tooltip, Toast, Alert, Badge, Skeleton, ProgressBar, Spinner, Avatar, Card, StatCard, Table, EmptyState, Divider, ProductTile, OrderLine, NumericKeypad, MoneyDisplay | Đã có bản tham chiếu                                                                                                       |
| `packages/ui`          | Chuyển token thành CSS variables + cấu hình Tailwind, viết lại component bằng TypeScript theo cùng API, có test và Storybook                                                                                                                                                                                                                                                                                                                                | Tuần 1-2 khi dựng code                                                                                                     |

Bản thiết kế được lưu trên canvas Design của Claude; khi chốt sẽ xuất ảnh vào `docs/design/`.

## 5. Ghi chú từ bản demo P03

- Bố cục ba vùng: danh mục 200px, lưới món 4 cột, đơn hiện tại 360px; tablet 1280×800.
- Món đã gửi bếp có nhãn "Đã gửi bếp", không giảm được số lượng (phải qua yêu cầu hủy).
- Món tạm hết hiện mờ kèm nhãn, không chọn được.
- Nút chính đặt đáy cột đơn: "Gửi bếp (n)" và "Thanh toán"; tổng tiền 22px, chữ số đều độ rộng.
- Màu: mỗi danh mục một màu (biểu tượng ở thanh bên, ô viết tắt trên thẻ món, chấm màu ở dòng đơn); mục đang chọn tô màu nhấn đặc; nút "Gửi bếp" nền cam nhạt để phân biệt với "Thanh toán". Màu danh mục là dữ liệu cấu hình (lưu theo danh mục), không viết cứng.
- Dữ liệu món và giá trong demo là mẫu minh họa.
