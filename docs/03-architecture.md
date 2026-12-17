# Kiến trúc

Áp dụng [architecture/](https://github.com/HoaiNam071001/engineering-standards/tree/main/architecture) của engineering-standards. Mọi quyết định lớn có ADR trong [adr/](adr/).

## 1. Chọn mô hình

Theo bảng chọn theo quy mô: sản phẩm thật, có nhiều client (POS, bếp, QR, mobile), một team nhỏ, nên chọn **FE riêng + BE riêng, monorepo, modular monolith** ([ADR-0002](adr/0002-modular-monolith.md)).

```
                 ┌────────────┐
   Người dùng →  │ CDN / WAF  │
                 └─────┬──────┘
        ┌──────────────┴───────────────┐
        ▼                              ▼
 ┌──────────────┐   HTTPS/WS    ┌───────────────┐
 │  apps/web    │ ────────────► │   apps/api    │  NestJS, modular monolith
 │ React + Vite │               │ REST + Socket │
 │ PWA, offline │               └──┬────┬────┬──┘
 └──────────────┘                  │    │    │
                ┌──────────────────┘    │    └──────────────┐
                ▼                       ▼                   ▼
         ┌────────────┐         ┌────────────┐      ┌──────────────┐
         │ PostgreSQL │         │   Redis    │      │ apps/worker  │ BullMQ
         │  (Prisma)  │         │ cache, pub │      │ cron, email, │
         └────────────┘         │ sub, queue │      │ webhook, báo │
                                └────────────┘      │ cáo          │
   Object storage (S3/R2): ảnh sản phẩm, file xuất  └──────────────┘
   Observability: log JSON, metrics, tracing, Sentry
```

## 2. Stack

| Lớp                  | Công nghệ                                                                          | Lý do                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Ngôn ngữ             | TypeScript `strict` + `noUncheckedIndexedAccess`                                   | Dùng chung FE/BE, theo [stacks/typescript](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/typescript)            |
| FE                   | React + Vite, TanStack Query, React Hook Form + Zod, Tailwind + design tokens, PWA | POS/KDS/Admin không cần SEO, cần offline và tương tác nhanh ([ADR-0003](adr/0003-frontend-react-vite-spa.md))                             |
| BE                   | NestJS (Express adapter), Zod validation                                           | Module hóa rõ, DI, hợp modular monolith ([stacks/nodejs](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/nodejs)) |
| DB                   | PostgreSQL + Prisma                                                                | JSONB, transaction, Row Level Security, ràng buộc toàn vẹn                                                                                |
| Cache, queue         | Redis + BullMQ                                                                     | Cache cấu hình, pub/sub realtime, hàng đợi job                                                                                            |
| Realtime             | Socket.IO (hoặc SSE)                                                               | Rooms theo chi nhánh/trạm                                                                                                                 |
| Mobile (chủ/quản lý) | React Native + Expo, Expo Router, expo-notifications, EAS                          | Push, sinh trắc học, dùng chung `contracts` ([ADR-0007](adr/0007-owner-mobile-app-expo.md), [10-owner-app.md](10-owner-app.md))           |
| Test                 | Vitest, Testing Library, Playwright, Testcontainers                                | Theo [core/testing.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/testing.md)                                  |
| Hạ tầng              | Docker, docker-compose, GitHub Actions, VPS hoặc Fly.io/Railway                    | Bắt đầu rẻ, dễ học                                                                                                                        |
| Observability        | pino, OpenTelemetry, Sentry, health check                                          | Theo [system-overview.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/architecture/system-overview.md)               |

## 3. Cấu trúc monorepo

```
shop-flow/
├── apps/
│   ├── web/              # React + Vite: POS, KDS, admin, trang QR
│   ├── api/              # NestJS: modular monolith
│   ├── worker/           # BullMQ consumers, cron
│   └── mobile/           # Expo (React Native): app cho chủ/quản lý
├── packages/
│   ├── contracts/        # Zod schema + type + error code dùng chung FE/BE/mobile
│   ├── api-client/       # Client gọi API có type, dùng chung web và mobile
│   ├── ui/               # Component dùng chung
│   ├── utils/            # Hàm thuần: tiền, ngày, đơn vị
│   ├── promotion-engine/ # Engine khuyến mãi thuần (không phụ thuộc framework)
│   ├── eslint-config/
│   └── tsconfig/
├── docs/                 # Kế hoạch, kiến trúc, ADR
├── .claude/  AGENTS.md  CLAUDE.md
├── package.json  pnpm-workspace.yaml  turbo.json
└── .github/workflows/
```

Luật phụ thuộc (ép bằng ESLint boundaries hoặc dependency-cruiser):

- `apps/*` không import lẫn nhau, `packages/*` không import từ `apps/*`.
- `packages/contracts` chỉ phụ thuộc `zod`.
- `packages/promotion-engine` chỉ phụ thuộc `packages/utils` và `contracts`, thuần hàm, dễ test.

## 4. Module backend

Mỗi module theo layered (`controller → service → repository`). Module phức tạp (khuyến mãi, kho, thanh toán) nâng lên Clean/Hexagonal ([backend.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/architecture/backend.md)).

```
apps/api/src/modules/
├── auth/            # đăng nhập, token, phiên QR
├── access/          # role, permission, user_roles, phạm vi chi nhánh
├── organization/    # organization, branch
├── catalog/         # product_types, attributes, categories, products, variants, options
├── pricing/         # price books, giá chi nhánh
├── ordering/        # đơn, bàn, vòng đời đơn, gộp/tách
├── payment/         # phương thức, giao dịch, webhook ngân hàng, hoàn tiền
├── shift/           # ca, đối soát tiền
├── kitchen/         # trạm, KDS, định tuyến
├── inventory/       # stock items, sổ cái, nhập/xuất/kiểm kê, chuyển kho
├── recipe/          # định mức, quy đổi đơn vị
├── promotion/       # promotions, campaigns, coupons (dùng promotion-engine)
├── loyalty/         # hạng, điểm, ví, quà
├── customer/        # hồ sơ khách
├── supplier/        # nhà cung cấp, phiếu nhập, công nợ
├── staff/           # ca làm, chấm công
├── config/          # setting definitions, settings, themes, feature flags
├── reporting/       # truy vấn tổng hợp, bảng tóm tắt
├── realtime/        # gateway, rooms
├── audit/           # audit log
├── approval/        # yêu cầu cần duyệt (hoàn tiền, hủy, giảm giá)
├── alert/           # luật cảnh báo, đánh giá, tạo cảnh báo
└── notification/    # email, SMS/Zalo, push (Expo Push)
```

Quy tắc giao tiếp:

- Module chỉ gọi module khác qua `index.ts` (service public). Không truy cập repository hay bảng của module khác, không join chéo module.
- Tác vụ phụ (cộng điểm, trừ kho, gửi thông báo sau khi thanh toán) dùng **domain event**. Sự kiện cần chắc chắn (thanh toán, kho) dùng **Outbox pattern**.
- Transaction ở tầng service/use case.

## 5. Chiến lược đa chi nhánh

Chi tiết: [ADR-0006](adr/0006-multi-branch-scoping.md).

- Cấu trúc `organization → branch`. Bảng nghiệp vụ có `branch_id` (và `organization_id` để mở rộng).
- Ngữ cảnh hiện tại (user, role, branch được phép) được guard đọc từ DB mỗi request và gắn vào `request.auth` (`@CurrentUser()`); chưa dùng `AsyncLocalStorage`.
- Repository nhận phạm vi bắt buộc; truy vấn không có phạm vi bị chặn bằng kiểu dữ liệu. **Mục tiêu, chưa làm:** hiện mới có helper `branchScopeFor` / `isBranchInScope` ([14-auth.md](14-auth.md)), việc ép bằng kiểu sẽ làm cùng truy vấn nghiệp vụ đầu tiên.
- V2: Row Level Security trong PostgreSQL như lớp bảo vệ thứ hai.
- Realtime theo rooms `branch:{id}:kitchen`, `branch:{id}:pos`, `org:{id}`.
- Mã đơn có tiền tố chi nhánh, đánh số riêng: `HN01-20261216-0042`.

## 6. Realtime và offline

- **Realtime:** gateway xác thực bằng token, vào room theo chi nhánh và trạm. Redis pub/sub để chạy nhiều instance API.
- **Offline (V2):** PWA + Service Worker cache shell, IndexedDB lưu menu và đơn chưa đồng bộ, hàng đợi gửi lại có idempotency key. Xung đột giải quyết bằng quy tắc rõ (đơn tạo offline mang `client_id` duy nhất, server nhận một lần).

## 7. Xử lý tiền, thời gian, thuế

Theo [core/datetime-money.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/datetime-money.md):

- Tiền là số nguyên đơn vị nhỏ nhất. Mọi phép tính qua helper trong `packages/utils`, quy tắc làm tròn ghi rõ và có test.
- Thời gian lưu UTC (`timestamptz`), hiển thị theo múi giờ chi nhánh. "Ngày kinh doanh" tính theo ca, không theo 0h.
- Thuế (VAT) là cấu hình theo mặt hàng/chi nhánh, snapshot vào dòng đơn.

## 8. API

Theo [api-design.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/architecture/api-design.md):

- REST/JSON, tiền tố `/api/v1`, tài nguyên số nhiều, phân trang (cursor cho danh sách lớn, tối đa 100/trang).
- Lỗi: `{ error: { code, message, details, requestId } }`, code ổn định định nghĩa trong `packages/contracts`.
- OpenAPI sinh từ schema, client FE sinh hoặc dùng chung `contracts`.
- Mọi endpoint ghi (đặc biệt thanh toán, webhook) hỗ trợ `Idempotency-Key`.

## 9. Bảo mật

Theo [core/security.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/security.md):

- Hash mật khẩu argon2id, JWT ngắn hạn + refresh token xoay vòng ([ADR-0008](adr/0008-auth-session-tokens.md)). Mục tiêu: cookie `httpOnly` cho refresh; **hiện web lưu refresh token ở `localStorage`**, cần chuyển trước khi lên production.
- Validate input ở biên bằng Zod `.strict()`. Truy vấn tham số hóa.
- Rate limit theo IP và theo tài khoản (đặc biệt endpoint QR công khai, đăng nhập, đổi điểm).
- Webhook ngân hàng: xác thực chữ ký, kiểm tra idempotency, so khớp số tiền và mã đơn.
- Không có secret trong code/log. Env đọc qua một module config có validate.
- Dữ liệu cá nhân: tối thiểu hóa, đồng ý khi thu thập, quyền xóa/ẩn danh.

## 10. Môi trường và vận hành

- `local → dev → staging → production`, cấu hình qua biến môi trường, fail fast nếu thiếu.
- Migration chạy trong pipeline, tương thích ngược, theo expand → migrate → contract.
- `GET /health` và `GET /health/ready` (DB, Redis).
- Log JSON có `requestId`, `branchId`, `userId` (không PII), metrics p50/p95/p99, Sentry cho FE và BE.
- Runbook và quy trình sự cố theo [process/incidents.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/process/incidents.md).
