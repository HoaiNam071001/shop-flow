# ShopFlow

Nền tảng bán hàng và quản lý cho cửa hàng bất kỳ (F&B, bán lẻ, dịch vụ), một chủ nhiều chi nhánh. Lõi dùng chung, khác biệt theo ngành là cấu hình và module bật tắt.

## Điểm chính

- Catalog động: nhiều loại mặt hàng, thuộc tính, biến thể, kích thước, tùy chọn, nguyên liệu, định mức.
- Đa chi nhánh: kho, đơn, ca riêng; menu và khuyến mãi dùng chung hoặc ghi đè theo chi nhánh.
- Khuyến mãi theo sản phẩm, danh mục, đợt, thời gian, voucher. Khách thân thiết: hạng, điểm, ví.
- Phân quyền RBAC theo permission và phạm vi chi nhánh.
- Cấu hình, theme, feature flag chỉnh động bởi quản lý.
- Realtime (màn hình bếp), gọi món QR, PWA có offline.
- App mobile (React Native/Expo) cho chủ và quản lý: dashboard, duyệt yêu cầu, cảnh báo push.

## Stack dự kiến

TypeScript, React + Vite (PWA), React Native + Expo (app chủ), NestJS, PostgreSQL + Prisma, Redis + BullMQ, pnpm + Turborepo.

## Tài liệu

Xem [docs/README.md](docs/README.md): vision, role/use case, lộ trình, kiến trúc, mô hình dữ liệu, khuyến mãi/loyalty, cấu hình/theme, module ngành, chuẩn kỹ thuật, ADR.

## Chuẩn kỹ thuật

Dự án tuân theo [engineering-standards](https://github.com/HoaiNam071001/engineering-standards). Luật cứng nằm trong [AGENTS.md](AGENTS.md), cấu hình AI trong [.claude/](.claude/). Cách áp dụng: [docs/08-engineering-standards.md](docs/08-engineering-standards.md).

## Chạy local

Cần Node 22, pnpm 10, Docker.

```bash
cp .env.example .env
docker compose up -d        # PostgreSQL 17 + Redis 7
pnpm install
pnpm db:migrate             # tạo bảng
pnpm dev                    # web http://localhost:5173, api http://localhost:3000/health
```

Kiểm tra trước khi mở PR: `pnpm verify` và `pnpm build`.

## Cấu trúc

| Thư mục              | Nội dung                                                        |
| -------------------- | --------------------------------------------------------------- |
| `apps/web`           | React + Vite (POS, bếp, quản trị, trang QR)                     |
| `apps/api`           | NestJS + Prisma, `/health`, `/health/ready`, API dưới `/api/v1` |
| `apps/worker`        | BullMQ: job nền                                                 |
| `packages/contracts` | Zod schema và mã lỗi dùng chung FE/BE                           |
| `packages/ui`        | Component và design tokens sáng/tối                             |
| `packages/utils`     | Tiền tệ (số nguyên VND) và helper                               |
| `packages/tsconfig`  | Cấu hình TypeScript dùng chung                                  |

## Trạng thái

Tuần 1 của MVP: khung monorepo, CI, nền UI. Tiếp theo: auth, phân quyền theo chi nhánh, audit log.
