# Bản đồ học tập và tham khảo hệ thống khác

## 1. Kỹ thuật FE và BE sẽ học qua từng tính năng

### Frontend

| Kỹ thuật                                                                                             | Tính năng gắn với         |
| ---------------------------------------------------------------------------------------------------- | ------------------------- |
| Monorepo, component dùng chung, design tokens                                                        | `packages/ui`, theme động |
| Data fetching, cache, optimistic update (TanStack Query)                                             | POS, danh sách đơn        |
| Form phức tạp và form động từ schema (RHF + Zod + JSON Schema)                                       | Catalog động, cấu hình    |
| Quản lý state cục bộ và toàn cục (Zustand)                                                           | Giỏ hàng, phiên ca        |
| Realtime UI (WebSocket/SSE)                                                                          | KDS, thông báo            |
| PWA, Service Worker, IndexedDB, offline sync                                                         | Offline mode              |
| Kéo thả, canvas/SVG                                                                                  | Sơ đồ bàn (floor plan)    |
| Bảng dữ liệu lớn, ảo hóa danh sách                                                                   | Báo cáo, lịch sử đơn      |
| Biểu đồ, dashboard                                                                                   | Báo cáo                   |
| i18n, định dạng tiền và ngày theo locale                                                             | Toàn app                  |
| Accessibility, bàn phím nhanh cho thu ngân                                                           | POS                       |
| React Native + Expo, điều hướng, push notification, sinh trắc học, lưu trữ an toàn, EAS Build/Update | App cho chủ               |
| Hiệu năng: code splitting, size-limit, Lighthouse                                                    | `apps/web`                |
| Test: Testing Library, Playwright                                                                    | Mọi luồng chính           |

### Backend

| Kỹ thuật                                                      | Tính năng gắn với              |
| ------------------------------------------------------------- | ------------------------------ |
| Modular monolith, DI, domain event                            | Cấu trúc `apps/api`            |
| Auth: JWT, refresh, RBAC theo permission, phạm vi dữ liệu     | Role, chi nhánh                |
| Thiết kế schema, JSONB, GIN index, `ltree`, migration an toàn | Catalog động                   |
| Transaction, khóa, xử lý đồng thời                            | Thanh toán, kho                |
| Ledger pattern, Outbox pattern                                | Kho, điểm, ví                  |
| Idempotency, webhook có chữ ký                                | Thanh toán, VietQR             |
| State machine                                                 | Vòng đời đơn                   |
| Rule engine, hàm thuần, property-based test                   | Khuyến mãi                     |
| Job nền, cron, retry (BullMQ)                                 | Cảnh báo, báo cáo, nhắc        |
| Cache (Redis), pub/sub, rate limit                            | Cấu hình, realtime             |
| Realtime gateway, rooms                                       | KDS                            |
| Báo cáo: SQL tổng hợp, bảng tóm tắt, window function          | Báo cáo                        |
| Row Level Security, audit log                                 | Đa chi nhánh                   |
| Upload file, object storage, xuất Excel/PDF                   | Ảnh, báo cáo, hóa đơn          |
| Observability: log JSON, metrics, tracing, Sentry             | Vận hành                       |
| Docker, CI/CD, deploy, rollback                               | Hạ tầng                        |
| Tích hợp bên thứ ba, OAuth, AI/LLM                            | App giao hàng, hỏi đáp báo cáo |
| Hàng chờ duyệt, luật cảnh báo, push notification              | App cho chủ                    |

## 2. Học từ các hệ thống khác

### 2.1 Việt Nam

- **KiotViet, iPOS, Sapo FnB, Polaris FnB**: quản lý bàn/phòng, trạng thái món theo bàn, gọi món QR, kho nguyên liệu và cảnh báo sắp hết, nhân sự, hóa đơn điện tử, app cho chủ quản lý từ xa. Học luồng thao tác thu ngân và cách chia module (POS, KDS, kho, nhân sự).
- Bài học đưa vào kế hoạch: màn hình trạng thái món theo bàn cho phục vụ, định tuyến lệnh in/KDS theo danh mục, cổng nhà cung cấp, hóa đơn điện tử, app chủ.

### 2.2 Quốc tế

- **Toast, Square, Lightspeed**: tách bill, quản lý thứ tự ra món (course), chế độ offline, báo cáo thành insight, trợ lý AI trong báo cáo, tích hợp thanh toán. Square hợp quán nhỏ nhờ luồng nhanh và ít ràng buộc.
- Bài học: luồng gọi món ít bước cho quán nhỏ, offline là yêu cầu thực tế, báo cáo hỏi đáp bằng AI là điểm khác biệt.

### 2.3 Mã nguồn mở: Odoo POS

- Gom đơn từ nhiều kênh, in lệnh theo danh mục, nhiều màn hình bếp/bar, sơ đồ bàn, chuyển bàn, thanh toán offline đồng bộ lại, loyalty.
- **Đọc mã nguồn** (module `point_of_sale`, `pos_restaurant`, `loyalty`) để đối chiếu thiết kế bảng sản phẩm, khuyến mãi, phiên thu ngân với mô hình của ShopFlow.

### 2.4 Cách học

1. Đọc mã nguồn Odoo, ghi lại điểm hay và điểm khác vào ADR hoặc `docs/`.
2. Dùng thử bản miễn phí của các hệ thống để quan sát luồng thao tác, ghi điểm chậm hoặc rườm rà.
3. Đọc tài liệu API công khai (Square, Toast, Odoo) để học đặt tên resource, phân trang, webhook, idempotency.

### 2.5 Nguồn

- [KiotViet Nhân viên Nhà hàng](https://apps.apple.com/ng/app/kiotviet-nh%C3%A2n-vi%C3%AAn-nh%C3%A0-h%C3%A0ng/id1320788126)
- [iPOS FABi](https://ipos.vn/en/san-pham/phan-mem-quan-ly-ban-hang-ipos-fabi/), [iPOS Inventory](https://ipos.vn/en/san-pham/phan-mem-quan-ly-kho-ipos-inventory/), [iPOS Inventory docs](https://iposvn.gitbook.io/ipos-inventory)
- [Viettel Store: app quản lý quán cafe (Polaris FnB)](https://viettelstore.vn/tin-tuc/app-quan-ly-quan-cafe)
- [Toast vs Square](https://pos.toasttab.com/compare/toast-vs-square), [NerdWallet: Toast vs Square](https://nerdwallet.com/article/small-business/toast-vs-square)
- [Odoo POS Restaurant](https://odoo.com/app/point-of-sale-restaurant-features), [Odoo POS features](https://ODOO.com/app/point-of-sale-features)

## 3. Tính năng rút ra từ các hệ thống khác và vị trí trong kế hoạch

| Tính năng                                              | Giai đoạn         |
| ------------------------------------------------------ | ----------------- |
| Định tuyến in/KDS theo danh mục/trạm                   | MVP               |
| Sơ đồ bàn kéo thả, chuyển bàn                          | MVP, V2           |
| Ghi chú cho bếp, dị ứng, thứ tự ra món (course)        | V2                |
| Offline mode có đồng bộ lại                            | V2                |
| Chia thanh toán nhiều phương thức, tip, đối soát ca    | MVP               |
| Cảnh báo sắp hết nguyên liệu, cổng nhà cung cấp        | MVP, V2           |
| Hóa đơn điện tử                                        | V3                |
| Gom đơn kênh ngoài (GrabFood, ShopeeFood)              | V3                |
| App mobile cho chủ: dashboard, duyệt yêu cầu, cảnh báo | V4 (làm sau cùng) |
| Hỏi đáp báo cáo bằng AI, dự báo nhập hàng              | V3                |
| API và webhook mở                                      | V3                |
