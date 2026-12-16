# 0002. Modular monolith trong monorepo, chưa microservices

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

ShopFlow có nhiều module (bán hàng, kho, khuyến mãi, loyalty, báo cáo...) và nhiều client (POS, KDS, QR, mobile). Đội nhỏ, cần tiến nhanh và học nhiều kỹ thuật. Một số luồng (thanh toán, kho) cần transaction nhất quán.

## Các lựa chọn đã cân nhắc

1. **Next.js full-stack**: ít file nhất, nhưng khó cho nhiều client, realtime và worker.
2. **Modular monolith (NestJS) trong monorepo**: một deploy, module rõ ranh giới, transaction đơn giản, sẵn sàng tách sau. Cần kỷ luật ranh giới.
3. **Microservices**: scale độc lập, nhưng giải bài toán nhiều team, chi phí vận hành và nhất quán dữ liệu cao.

## Quyết định

Chọn **modular monolith** (`apps/api`) cùng `apps/worker` và `apps/web`, quản lý bằng pnpm workspace và Turborepo. Module giao tiếp qua `index.ts` và domain event, ép ranh giới bằng ESLint. Không dùng microservices và microfrontend.

## Hệ quả

- **Tích cực**: đơn giản vận hành, transaction dễ, dùng chung `packages/contracts` giữa FE và BE.
- **Tiêu cực / đánh đổi**: scale theo cả khối, cần kỷ luật để không phá ranh giới.
- **Việc cần làm tiếp**: cấu hình ESLint boundaries, tách module thành service khi có lý do rõ (tải, team) và viết ADR mới.
