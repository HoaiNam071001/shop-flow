# AGENTS.md

## Project

ShopFlow: nền tảng bán hàng và quản lý cho cửa hàng bất kỳ (F&B, bán lẻ, dịch vụ), một chủ nhiều chi nhánh. Lõi dùng chung gồm bán hàng, kho, khuyến mãi, khách hàng thân thiết, báo cáo, phân quyền; các module ngành (bàn/bếp, mã vạch, lô/hạn dùng...) bật tắt theo cấu hình.
Stack: TypeScript + React (Vite, PWA) + React Native/Expo (app chủ) + NestJS + PostgreSQL (Prisma) + Redis + BullMQ, monorepo pnpm + Turborepo.
Kế hoạch đầy đủ: `docs/README.md`. Quyết định kiến trúc: `docs/adr/`.

## Most important rule

Mọi thứ "động" (loại mặt hàng, thuộc tính, khuyến mãi, cấu hình, theme) là DỮ LIỆU có schema định nghĩa, không phải code. Thêm một loại mặt hàng, một luật khuyến mãi hay một cấu hình mới = thêm dòng định nghĩa, không sửa `if (industry === ...)`.
Dấu hiệu làm sai: bạn đang sửa code chung để phục vụ riêng một ngành, hoặc thêm cột mới cho một thuộc tính chỉ một ngành dùng.

## Commands

```bash
cp .env.example .env && docker compose up -d   # PostgreSQL + Redis
pnpm install
pnpm dev                                       # web :5173, api :3000, worker
pnpm --filter <package> exec vitest run <path> # test hẹp, ưu tiên dùng
pnpm verify                                    # typecheck + lint + test (turbo)
pnpm build                                     # build mọi app/package
pnpm db:migrate                                # tạo migration sau khi đổi schema
pnpm --filter @shopflow/ui tokens:build        # sinh lại tokens.css sau khi sửa tokens.json
```

### Traps

- `apps/api` báo thiếu kiểu `PrismaClient` → chạy `pnpm db:generate` (turbo tự chạy trước typecheck/lint/test của api; cần mạng tới binaries.prisma.sh).
- Sửa `packages/ui/src/tokens/tokens.json` mà không chạy `tokens:build` → test `tokens.test.ts` đỏ vì `tokens.css` lệch.
- Package trong `packages/*` được dùng qua `dist/`: đổi code package rồi chạy app thì cần `pnpm build` (hoặc `pnpm dev`, turbo build trước).

### Done means

Chưa xong cho đến khi `pnpm lint`, `pnpm typecheck`, test liên quan và `pnpm build` đều xanh. Lệnh nào không chạy được (thiếu Docker, thiếu secret) thì nói rõ.

Xong một việc (mock được duyệt, màn được code, bước lộ trình xong, PR merge) thì **cập nhật kế hoạch trong cùng thay đổi**:

- `docs/design/screen-plan.md`: cột Mock / Code / Bước và ngày "Cập nhật".
- `docs/design/plan/data.js`: trang theo dõi `docs/design/plan/index.html` đọc file này (trạng thái mock/code của màn, `status` của bước, `routes` của màn thật, `mocks` khi thêm file mock, tuần trong `WEEKS`, `UPDATED`).
- Mock mới trong `docs/design/mockups/`: thêm thẻ vào `index.html` và `<script src="back-to-index.js"></script>` trước `</body>` (nút nổi quay về danh sách mockup).
- `docs/README.md` mục Trạng thái và checklist `docs/02-features-roadmap.md` khi xong một chức năng.

## Structure and main flow

```
apps/web/        # React + Vite: POS, bếp (KDS), quản trị, trang gọi món QR (src/features/<x>, src/i18n)
apps/api/        # NestJS modular monolith
apps/worker/     # BullMQ: email, cron, webhook, báo cáo
apps/mobile/     # Expo (React Native): app cho chủ/quản lý
packages/contracts/  # Zod schema + type dùng chung FE/BE/mobile, error code
packages/api-client/ # client API có type, dùng chung web và mobile
packages/ui/         # component + design tokens (src/tokens/tokens.json là nguồn sự thật)
packages/utils/      # tiền (số nguyên), helper thuần
packages/tsconfig/   # base.json, react.json, nest.json
eslint.config.js     # một cấu hình ESLint ở gốc cho cả repo
docs/            # kế hoạch, kiến trúc, ADR
```

Luật phụ thuộc: `apps/*` không import lẫn nhau; `packages/*` không import từ `apps/*`; module chỉ gọi nhau qua `index.ts`.

## Select controls

Mọi ô chọn một giá trị trong danh sách đều dùng `Dropdown` của `@shopflow/ui` (hộp chọn do design system vẽ), KHÔNG dùng `<select>` native của trình duyệt (ESLint chặn). Trong form react-hook-form dùng `FormDropdown` (`apps/web/src/components/FormDropdown.tsx`); `nullable` khi ô trống lưu `null`. Nhãn luôn có (`hideLabel` nếu chỉ ẩn về mặt hiển thị). Chọn nhiều giá trị: `CheckboxGroup`.

## Non-goals

- Không microservices, không microfrontend (xem ADR-0002).
- Không GraphQL ở MVP.
- Chưa multi-tenant nhiều chủ (chỉ một tổ chức nhiều chi nhánh). Vẫn giữ `organization_id` để mở rộng sau.

## Project-specific notes

- Tiền là số nguyên đơn vị nhỏ nhất (VND không có phần lẻ), không dùng float. Múi giờ hiển thị `Asia/Ho_Chi_Minh`, lưu UTC.
- Tồn kho, điểm thưởng, ví là SỔ CÁI bất biến (`*_movements`/`*_ledger`), không ghi đè số dư.
- Hóa đơn/giá/khuyến mãi phải được CHỤP LẠI (snapshot) vào đơn tại thời điểm bán.
- Mọi bảng nghiệp vụ có `branch_id`; mọi truy vấn lọc theo phạm vi của người dùng.
- Không sửa file sinh tự động (`src/generated/`, Prisma client).

## Standards

Hard rules from engineering-standards (`https://github.com/HoaiNam071001/engineering-standards`). Read the full file named in a section only when a rule is unclear.

### Core hard rules

Digest of `core/*.md` and `architecture/*.md`. Apply to every stack. Full rationale: `https://github.com/HoaiNam071001/engineering-standards/core/`.

#### Size and structure

- File ≤ 300 lines, component ≤ 250, function ≤ 50, params ≤ 4 (more → object), nesting ≤ 3. Hitting a limit → split by responsibility, do not suppress the rule.
- One responsibility per file. A name that needs "and" (`validateAndSave`) is two functions.
- Used in one place → keep next to it. Used by 2+ features → move to shared. UI repeated a 2nd time → extract a component now.
- Shared code contains no feature business logic and no `if (feature === ...)`.
- Search for an existing shared component/hook/util BEFORE writing a new one.

#### No hardcoding

- Numbers, durations, routes, endpoints, storage keys, statuses, error codes, user-facing text, colors → named constants, `ROUTES`, i18n, design tokens.
- Read env only through one validated config module, never `process.env` scattered.

#### Errors and logging

- Never swallow errors (`catch {}`). Handle once: either return/throw with context, or log, not both.
- Throw typed errors with a stable `code`. User-facing messages never leak internals.
- No `console.log` in committed code; use the logger. Never log secrets or PII.

#### Security

- Validate all external input at the boundary (body, query, params, headers, env, storage) with a schema.
- Every endpoint/action checks authentication AND authorization AND resource ownership.
- No secrets in code, logs or client bundles. Parameterized queries only.

#### Data

- Money: integer minor units or decimal, never float. Time: store UTC, convert at the edge.
- User-visible strings go through i18n; never build sentences by concatenation.

#### Testing and done

- Test behavior through the public API. Bug fix → write the failing test first.
- Mock only external boundaries. No fixed `sleep`; wait on a condition.
- Not "done" until lint, typecheck and the relevant tests pass. If something was not run, say which.

#### Git

- Conventional Commits: `type(scope): subject`. Small PRs; refactors in separate PRs.

#### Working with AI

- Lint error → fix the code. Never disable the rule, add `eslint-disable` / `@ts-ignore` (exception: ask first, give the reason).
- Search by grep/symbol, read only the needed lines. Skip `node_modules/`, `dist/`, `.next/`, lockfiles, generated files.
- Do not invent business content or data. Missing information → ask.
- Before reporting done, re-check for `TODO`, placeholders, empty sections, or a description promising more than was done.

### JavaScript hard rules

Digest of `stacks/javascript/`. Full: `https://github.com/HoaiNam071001/engineering-standards/stacks/javascript/`.

- `const` by default, `let` only when reassigned, never `var`. Compare with `===` / `!==`.
- `async/await`, not `.then()` chains. Never leave a floating Promise: `await` it or handle it.
- ES Modules; prefer named exports over default (except where a framework requires default).
- Do not mutate parameters; use spread / `structuredClone`.
- `?.` and `??` for null handling, not `&&` / `||`.
- No nested ternaries, no implicit coercion, always braces for `if`/`for`.
- No `console.log` in committed code (`warn`/`error` allowed); use the logger.
- No `../` imports; use the `@/` alias (or `./` within the same folder).
- Every `eslint-disable` needs a reason: `// eslint-disable-next-line rule -- reason`.
- Prettier + ESLint run in pre-commit and CI; `eslint --max-warnings 0`.

### TypeScript hard rules

Digest of `stacks/typescript/`. Full: `https://github.com/HoaiNam071001/engineering-standards/stacks/typescript/`.

- tsconfig: `strict: true` + `noUncheckedIndexedAccess`. Do not loosen it to silence an error.
- Never `any`: use `unknown`, then narrow.
- No `as` casts to force a type that was not checked; no casual non-null `!`.
- Data from outside (API, form, env, storage) → validate with Zod; derive types with `z.infer`.
- No `enum`: use a string-literal union or `as const`.
- `type` over `interface` unless declaration merging is needed; no `I` prefix, no `Type` suffix.
- Explicit return types on exported / public functions.
- `import type` (or inline `type`) for type-only imports.
- Switch over a union must be exhaustive (`never` check).
- Never `@ts-ignore`; `@ts-expect-error` only with a reason and as a last resort.
- Handle every Promise (`no-floating-promises`).

### React hard rules

Digest of `stacks/react/`. Full: `https://github.com/HoaiNam071001/engineering-standards/stacks/react/` (`components.md`, `async-data.md`, `forms.md`, `styling.md`).

#### Components

- Function components + hooks only. One component per file, `PascalCase`, named export, ≤ 150 lines (max 250).
- Props typed explicitly; > ~7 props means split. Do not store state that can be derived from props/state.
- Stable `key` (id, not index, when the list changes).
- ≥ 3 related `useState`, or logic mixed with render → extract a `useXxx` hook.
- `.map` item body > ~10 lines → its own `XxxItem` component.
- Every screen handles loading, error and empty states.
- Shared components (`src/components/`) have no business logic, no API calls, never import from `features/`. Features never import each other.

#### Data

- Server data via TanStack Query; never hand-rolled `useEffect` + `fetch`.
- Query keys include every parameter. Debounce search input, abort stale requests, disable submit while pending (no double submit, no race).
- `useEffect` is for syncing with external systems only (see react.dev "You Might Not Need an Effect").

#### Forms

- React Hook Form + Zod schema shared with the API contract. Show errors next to the field; validate on blur/submit.

#### Styling

- Colors, spacing, radius come from design tokens. No arbitrary Tailwind values (`w-[37px]`).
- Semantic HTML, labels on inputs, keyboard operable, visible focus.

#### Rendering

- With SSR/SSG: no `Date.now()`, `Math.random()`, `window` during render.
- Routes from `ROUTES`, text from i18n, numbers from constants.

### Node.js backend hard rules

Digest of `stacks/nodejs/`, `architecture/backend.md`, `architecture/api-design.md`. Full: `https://github.com/HoaiNam071001/engineering-standards/stacks/nodejs/`.

- Organize by business module. Controller is thin (parse, call service, map response); logic in services; data access in repositories.
- Validate every input at the boundary (body, query, params, headers) with strict schemas. Return DTOs, never ORM entities.
- Central error handler; error shape `{ error: { code, message, details, requestId } }`. Throw `AppError` with a `code`.
- Config read and validated once at startup (Zod). No scattered `process.env`.
- Structured logging (pino) with `requestId`. No `console.log`. No secrets/PII in logs.
- Never block the event loop: CPU-heavy work goes to a worker thread or queue.
- Multi-table writes use a transaction. Lists are always paginated (max page size 100).
- Check authentication, authorization and resource ownership on every endpoint (IDOR).
- Graceful shutdown on SIGTERM (close HTTP server, DB, queues). `/health` and `/health/ready`.
- Integration tests run against a real DB (Testcontainers); mock only external HTTP/email.
- Schema changes: never edit a committed migration; use expand → migrate → contract.
