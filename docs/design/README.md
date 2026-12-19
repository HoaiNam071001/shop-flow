# Thiết kế

| Thư mục                                          | Nội dung                                                                                                                                                                   |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ui-reference/](ui-reference/README.md)          | Bản tham chiếu nền UI **ShopFlow UI**: `tokens.json` (nguồn sự thật của token sáng/tối), stylesheet và bundle component React, hướng dẫn và bản xem trước của 39 component |
| [ui-reference/pos-demo/](ui-reference/pos-demo/) | Mã nguồn bản demo màn P03 Bán hàng                                                                                                                                         |
| [screen-plan.md](screen-plan.md)                 | Kế hoạch màn hình theo thứ tự vận hành: màn nào đã có mock duyệt, màn nào phải làm mock trước khi code                                                                     |
| [plan/index.html](plan/index.html)               | Trang theo dõi kế hoạch: cây lộ trình, bấm vào màn để xem mock và màn thật đang chạy. Dữ liệu ở `plan/data.js`, cập nhật cùng `screen-plan.md`                             |
| [wireframes/](wireframes/README.md)              | 5 ảnh phác thảo do AI tạo (P02, P03, P08, K02, C07) để thảo luận bố cục. **Không phải đặc tả**                                                                             |

Bản có xem trước trực tiếp (riêng tư, chỉ chủ tài khoản mở được):

- Design system: https://claude.ai/artifact/8uCc2jNpbZ6Pv2DdrhHtnr
- Canvas demo POS: https://claude.ai/artifact/HBBTFWqj4ymVqdC3ZhpxDh

Đây là **bản tham chiếu**, không phải mã chạy trong ứng dụng. Khi dựng `packages/ui`, token được chuyển thành CSS variables và cấu hình Tailwind, component viết lại bằng TypeScript theo cùng API (xem `ui-reference/components/index.d.ts`). React không được kèm ở đây; bundle dùng `window.React` 18.

Từ khi có code, **nguồn sự thật của token là `packages/ui/src/tokens/tokens.json`** (sinh `tokens.css` bằng `pnpm --filter @shopflow/ui tokens:build`). Bản trong `ui-reference/` và trên design system là bản sao để tham chiếu; khi sửa token, sửa ở `packages/ui` rồi chép sang hai nơi kia.
