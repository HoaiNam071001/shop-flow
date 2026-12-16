# 0003. Frontend là React + Vite SPA (PWA)

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Giao diện chính là POS, KDS, quản trị và trang gọi món QR. Cần thao tác nhanh trên tablet, realtime, và chạy được khi mất mạng. Không phụ thuộc SEO.

## Các lựa chọn đã cân nhắc

1. **Next.js App Router**: SSR/SSG, SEO tốt, nhưng phức tạp thêm (server/client component, cache) mà ít lợi với ứng dụng nội bộ cần offline.
2. **React + Vite SPA + PWA**: đơn giản, offline-first dễ hơn, build nhanh.
3. **Vue/Svelte**: phù hợp, nhưng chuẩn nội bộ của dự án đã có stack React.

## Quyết định

Chọn **React + Vite SPA** với TanStack Query, React Hook Form + Zod, Tailwind + design tokens, PWA. Theo [stacks/react](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/react). Nếu sau này cần trang marketing hoặc SEO thì tách app riêng bằng Next.js.

## Hệ quả

- **Tích cực**: offline và PWA đơn giản, dùng chung component, bundle nhẹ.
- **Tiêu cực / đánh đổi**: không có SSR, trang QR công khai tải lần đầu chậm hơn (giảm bằng code splitting, preload).
- **Việc cần làm tiếp**: đặt ngân sách hiệu năng (size-limit, Lighthouse CI) cho trang QR.
