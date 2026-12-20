# Tính năng và lộ trình

## 1. Module và mức ưu tiên

Ký hiệu: **L** = lõi dùng chung, **M** = module bật tắt theo ngành. Giai đoạn: MVP, V2, V3, V4 (app cho chủ, làm sau cùng).

| Module                     | Loại | Nội dung chính                                                                         | Giai đoạn         |
| -------------------------- | ---- | -------------------------------------------------------------------------------------- | ----------------- |
| Auth và phân quyền         | L    | Đăng nhập, RBAC theo permission và chi nhánh, audit log                                | MVP               |
| Tổ chức và chi nhánh       | L    | Organization, branch, cấu hình theo chi nhánh                                          | MVP               |
| Catalog động               | L    | Loại mặt hàng, thuộc tính, danh mục, sản phẩm, biến thể, tùy chọn, topping             | MVP               |
| Giá                        | L    | Giá chung, giá theo chi nhánh, hiệu lực theo thời gian                                 | MVP               |
| Bán hàng (POS)             | L    | Đơn, thanh toán nhiều phương thức, ca, in hóa đơn                                      | MVP               |
| Kho                        | L    | Sổ cái tồn kho, nhập, xuất, kiểm kê, cảnh báo sắp hết                                  | MVP               |
| Báo cáo                    | L    | Doanh thu, lãi gộp, theo món, theo ca, theo chi nhánh                                  | MVP, V2           |
| Gọi món QR                 | M    | Khách tự gọi, token phiên bàn                                                          | MVP               |
| Bàn và sơ đồ               | M    | Floor plan, chuyển bàn, gộp, tách bill                                                 | MVP, V2           |
| Màn hình chế biến (KDS)    | M    | Đơn realtime, định tuyến theo trạm/danh mục                                            | MVP               |
| Định mức / công thức       | M    | Nguyên liệu mỗi món, trừ kho tự động, giá vốn                                          | MVP               |
| Khuyến mãi                 | L    | Engine luật, đợt, voucher, lịch áp dụng                                                | V2                |
| Loyalty                    | L    | Hạng, điểm, quà, ví, giới thiệu                                                        | V2, V3            |
| Nhà cung cấp, phiếu nhập   | L    | Công nợ, đặt hàng                                                                      | V2                |
| Chuyển kho liên chi nhánh  | L    | Xuất ở A, nhập ở B                                                                     | V2                |
| Nhân sự                    | L    | Ca làm, chấm công, lương, thưởng phạt                                                  | V2                |
| Lô, hạn dùng, serial       | M    | Theo dõi theo lô cho thực phẩm, thuốc, hàng điện tử                                    | V2                |
| Mã vạch, đổi trả, bảo hành | M    | Bán lẻ                                                                                 | V2                |
| Config và theme động       | L    | Setting definition, kế thừa phạm vi, theme tokens, feature flag                        | V2                |
| Offline mode               | L    | PWA, hàng đợi đồng bộ                                                                  | V2                |
| Hóa đơn điện tử            | L    | Xuất qua nhà cung cấp HĐĐT                                                             | V3                |
| Gom đơn kênh ngoài         | L    | GrabFood, ShopeeFood, website                                                          | V3                |
| Duyệt yêu cầu, cảnh báo    | L    | `approval_requests`, `alert_rules`, hiển thị trên web admin và thông báo trong app web | V2                |
| App cho chủ (mobile, Expo) | L    | Dashboard, duyệt yêu cầu, cảnh báo push ([10-owner-app.md](10-owner-app.md))           | V4 (làm sau cùng) |
| AI                         | L    | Hỏi đáp báo cáo, gợi ý nhập hàng, OCR hóa đơn nhập                                     | V3                |
| API và webhook mở          | L    | Tích hợp bên ngoài                                                                     | V3                |

## 2. Danh sách chức năng theo giai đoạn

### MVP: một chi nhánh chạy được, schema sẵn cho nhiều chi nhánh

- [x] Monorepo, CI, Docker Compose, cấu hình chuẩn ([08-engineering-standards.md](08-engineering-standards.md))
- [x] Auth, role, permission, phạm vi chi nhánh, audit log ([14-auth.md](14-auth.md)). Còn: giới hạn đăng nhập sai, ép phạm vi chi nhánh trong repository, test tích hợp DB
- [ ] Catalog động: loại mặt hàng, thuộc tính (JSONB + định nghĩa), danh mục cây, sản phẩm, biến thể, nhóm tùy chọn
  - [x] Màn web A10 quản lý loại mặt hàng và định nghĩa thuộc tính.
  - [x] 10 kiểu thuộc tính dùng chung cho API, A10 và form sản phẩm A13.
  - [x] API cấu hình và lọc phạm vi bán theo chi nhánh, POS kiểm tra khi thêm món.
  - [x] Giao diện cấu hình phạm vi bán A12/A13.
- [ ] Giá theo chi nhánh có hiệu lực thời gian
- [x] Bàn, đơn hàng (tại chỗ, mang về), vòng đời đơn (state machine), gộp/tách bill, chuyển bàn, optimistic locking
- [x] Role Phục vụ: gọi món trên điện thoại, trạng thái món theo bàn (theo đơn; theo từng món cùng màn bếp tuần 4)
- [x] Cấu hình bước bếp, bước phục vụ và quản lý tiền theo ca ở form chi nhánh. Màn Chờ bưng áp dụng luồng đơn của chi nhánh.
- [ ] Gọi món QR cho khách
- [ ] KDS realtime, định tuyến theo trạm
- [ ] Thanh toán: tiền mặt, chuyển khoản, VietQR, nhiều phương thức, hoàn tiền có duyệt
- [ ] Ca: mở, chốt, đối soát tiền
- [ ] Kho: nguyên liệu, đơn vị quy đổi, định mức, sổ cái, trừ kho tự động, nhập/xuất/kiểm kê
- [ ] Báo cáo: doanh thu theo ngày/ca/món, lãi gộp, tồn kho
- [ ] In bill, xuất Excel

### V2: nhiều chi nhánh và logic nghiệp vụ sâu

- [ ] Khuyến mãi: engine luật, đợt, voucher, happy hour, combo, mua X tặng Y
- [ ] Món riêng chi nhánh: quản lý tạo nháp, Admin duyệt, nâng lên toàn chuỗi (bật bằng cấu hình)
- [ ] Loyalty: hạng, tích điểm, đổi quà, hạn điểm
- [ ] Nhiều chi nhánh đầy đủ: giá riêng, menu riêng, chuyển kho, báo cáo so sánh
- [ ] Config và theme động, feature flag
- [ ] Offline mode (PWA)
- [ ] Nhà cung cấp, đặt hàng, công nợ
- [ ] Nhân sự: ca, chấm công
- [ ] Module bán lẻ: mã vạch, đổi trả, lô, hạn dùng
- [ ] Row Level Security cho dữ liệu chi nhánh
- [ ] Hàng chờ duyệt (`approval_requests`) và luật cảnh báo (`alert_rules`, module `approval`, `alert`) trên web admin

### V3: mở rộng và thông minh

- [ ] Ví nạp tiền, thẻ quà tặng, giới thiệu bạn bè
- [ ] Hóa đơn điện tử
- [ ] Gom đơn từ app giao hàng
- [ ] AI: hỏi đáp báo cáo, dự báo nhập hàng, OCR phiếu nhập
- [ ] API và webhook mở, Zalo/SMS chiến dịch, phân khúc khách (RFM)

### V4: App cho chủ/quản lý (làm sau cùng)

Chỉ bắt đầu khi MVP, V2, V3 đã ổn định và API đã đủ dùng.

- [ ] Khung `apps/mobile`, `packages/api-client`, đăng nhập sinh trắc học
- [ ] Dashboard tổng quan và theo chi nhánh
- [ ] Duyệt yêu cầu trên mobile
- [ ] Cảnh báo push (`device_tokens`, Expo Push)
- [ ] Phát hành thử nội bộ (TestFlight, Play internal)
- [ ] Nâng cao: AI hỏi đáp, khuyến mãi nhanh, nhân sự, xem audit

## 3. Lộ trình 8 tuần cho MVP

Mỗi tuần kết thúc bằng thứ chạy được, merge vào `main`, có test và tài liệu cập nhật. Mỗi giai đoạn gắn tag.

| Tuần | Mục tiêu                                                                                       | Kỹ thuật học được                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1    | Nền móng: monorepo, Docker Compose, CI, auth, role/permission, branch scoping, audit log       | pnpm workspace, Turborepo, NestJS module, Prisma, JWT/refresh, RBAC, Zod contracts, GitHub Actions |
| 2    | Catalog động: loại mặt hàng, thuộc tính, danh mục, sản phẩm, biến thể, tùy chọn, giá chi nhánh | JSONB + JSON Schema, GIN index, form động, cây danh mục                                            |
| 3    | POS: bàn, đơn, vòng đời đơn, gộp/tách bill, giao diện thu ngân                                 | State machine, TanStack Query, optimistic update, UI nhanh cho tablet                              |
| 4    | QR và KDS realtime, định tuyến trạm                                                            | WebSocket/SSE, rooms theo chi nhánh, token phiên, chống spam                                       |
| 5    | Thanh toán: nhiều phương thức, VietQR, webhook, ca, hoàn tiền                                  | Idempotency, transaction, webhook ký, đối soát                                                     |
| 6    | Kho và định mức: sổ cái, trừ kho tự động, nhập, kiểm kê, cảnh báo                              | Ledger pattern, đơn vị quy đổi, job nền BullMQ, cron                                               |
| 7    | Báo cáo, dashboard, xuất Excel, app xem nhanh cho chủ                                          | SQL tổng hợp, bảng tóm tắt theo ngày, biểu đồ, streaming export                                    |
| 8    | Chất lượng: E2E, tối ưu, observability, deploy, tài liệu                                       | Playwright, Testcontainers, Sentry, OpenTelemetry, Docker, deploy VPS                              |

### Định nghĩa xong mỗi tuần

Đạt [Definition of Done](https://github.com/HoaiNam071001/engineering-standards/blob/main/process/definition-of-done.md): lint, typecheck, test xanh, migration an toàn, `.env.example` cập nhật, ADR nếu có quyết định kiến trúc, tài liệu `docs/` khớp với code.

## 4. Quản lý công việc

- Mỗi chức năng trong danh sách trên là một issue GitHub, gắn nhãn `module:<tên>`, `phase:mvp|v2|v3`, `type:feat|fix|chore`.
- Nhánh ngắn hạn `<type>/<issue>-<mô-tả>`, PR nhỏ, Conventional Commits (xem [core/git.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/git.md)).
- Tag phát hành theo SemVer khi xong mỗi giai đoạn (`v0.1.0` cho MVP).
