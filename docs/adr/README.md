# Architecture Decision Records

Mỗi quyết định kiến trúc quan trọng của ShopFlow được ghi lại bằng một ADR, theo mẫu [adr/0000-template.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/architecture/adr/0000-template.md) của engineering-standards.

| #                                             | Quyết định                                                      | Trạng thái |
| --------------------------------------------- | --------------------------------------------------------------- | ---------- |
| [0001](0001-record-architecture-decisions.md) | Ghi lại quyết định kiến trúc bằng ADR                           | Accepted   |
| [0002](0002-modular-monolith.md)              | Modular monolith trong monorepo, chưa microservices             | Accepted   |
| [0003](0003-frontend-react-vite-spa.md)       | Frontend là React + Vite SPA (PWA)                              | Accepted   |
| [0004](0004-hybrid-dynamic-catalog.md)        | Catalog động theo mô hình lai (cột + JSONB có schema)           | Accepted   |
| [0005](0005-ledger-pattern.md)                | Tồn kho, điểm, ví dùng sổ cái bất biến                          | Accepted   |
| [0006](0006-multi-branch-scoping.md)          | Đa chi nhánh bằng `branch_id`, RBAC theo permission có phạm vi  | Accepted   |
| [0007](0007-owner-mobile-app-expo.md)         | App native cho chủ/quản lý bằng React Native (Expo)             | Accepted   |
| [0008](0008-auth-session-tokens.md)           | Phiên đăng nhập: access JWT ngắn hạn, refresh xoay vòng lưu băm | Accepted   |

Quy trình: copy mẫu, đánh số tiếp theo, mở PR, merge khi được duyệt. ADR không sửa nội dung sau khi Accepted; thay đổi quyết định bằng ADR mới và đánh dấu ADR cũ là `Superseded`.
