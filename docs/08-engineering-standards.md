# Áp dụng engineering-standards

Dự án tuân theo [HoaiNam071001/engineering-standards](https://github.com/HoaiNam071001/engineering-standards). Thứ tự ưu tiên khi mâu thuẫn: quyết định có ADR của dự án > `stacks/<stack>/` > `core/` > thói quen cá nhân.

## 1. Stack chuẩn áp dụng

| Phần                      | Stack chuẩn                                                                                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/*`, mọi code    | [javascript](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/javascript), [typescript](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/typescript) |
| `apps/web`                | [react](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/react) (Vite SPA)                                                                                                  |
| `apps/api`, `apps/worker` | [nodejs](https://github.com/HoaiNam071001/engineering-standards/tree/main/stacks/nodejs) (NestJS)                                                                                                  |
| `apps/mobile`             | Chưa có stack riêng: dùng `core`, `typescript`, phần hook/data/form của `react`; tạo stack `react-native` bằng `scripts/new-stack.sh` ([10-owner-app.md](10-owner-app.md#9-chuẩn-kỹ-thuật))        |

Bản luật cứng (`core` + 4 stack trên) đã được nhúng vào [AGENTS.md](../AGENTS.md) bằng `scripts/setup-ai.sh`.

## 2. Luật cứng tóm tắt (core)

- File ≤ 300 dòng, component ≤ 250 (mục tiêu 150), hàm ≤ 50, tham số ≤ 4, lồng ≤ 3.
- Không hardcode: hằng số, route (`ROUTES`), endpoint, text (i18n), màu (design token). Env đọc qua một module config có validate.
- Không nuốt lỗi, lỗi có `code` ổn định, không `console.log`, không log secret/PII.
- Validate mọi input ở biên bằng schema. Mọi endpoint kiểm tra authn + authz + quyền sở hữu.
- Tiền là số nguyên hoặc decimal, không float. Thời gian lưu UTC.
- Test qua public API, sửa bug viết test đỏ trước. Chưa xong nếu lint, typecheck, test chưa xanh.
- Conventional Commits, PR nhỏ, refactor tách PR riêng.

## 3. Quy tắc riêng của ShopFlow (bổ sung)

| Quy tắc                                        | Lý do                                         |
| ---------------------------------------------- | --------------------------------------------- |
| Số dư (kho, điểm, ví) chỉ thông qua sổ cái     | Truy vết, không mất dữ liệu khi lỗi đồng thời |
| Snapshot giá, thuế, khuyến mãi vào đơn         | Hóa đơn cũ không đổi khi sửa cấu hình         |
| Mọi truy vấn có phạm vi chi nhánh              | Ngăn rò dữ liệu giữa chi nhánh                |
| Dữ liệu động phải có định nghĩa và JSON Schema | Dữ liệu sạch, form tự sinh                    |
| Endpoint ghi và webhook hỗ trợ idempotency     | Mạng chập chờn, gửi lại, offline sync         |
| Engine khuyến mãi là hàm thuần có test dày     | Phần dễ sai nhất, ảnh hưởng tiền              |

## 4. Tooling

Copy từ `templates/tooling/` (đã có trong repo): `eslint.config.js`, `.prettierrc`, `.editorconfig`, `tsconfig.json`, `commitlint.config.js`, husky (`pre-commit`, `commit-msg`).

Cần làm khi khởi tạo code:

- [x] Cài package theo [templates/tooling/README.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/templates/tooling/README.md), husky chạy lint-staged và commitlint.
- [x] Thêm script `verify` (typecheck + lint + test qua turbo) và `verify:quick` vào `package.json`.
- [ ] ESLint boundaries/dependency-cruiser để ép luật phụ thuộc giữa `apps` và `packages`.
- [ ] `size-limit` và Lighthouse CI cho `apps/web` khi có ngân sách hiệu năng.

## 5. Git và PR

Theo [core/git.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/git.md):

- Trunk-based, `main` luôn deploy được, branch ngắn hạn `<type>/<issue>-<mô-tả>`.
- Conventional Commits, squash merge dùng tiêu đề PR.
- Branch protection cho `main`: PR bắt buộc, CI xanh, ≥ 1 approve, CODEOWNERS ([process/code-ownership.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/process/code-ownership.md)).
- Đã có `.github/CODEOWNERS`, PR template, issue template (tính năng, lỗi).

## 6. CI/CD

Theo [process/ci-cd.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/process/ci-cd.md):

```
PR: install (frozen lockfile) → song song [format, lint, typecheck, test, build]
    → audit + secret scan → preview deploy (FE) → E2E luồng chính
main: chạy lại check → build image (tag = SHA) → deploy staging + migration
      → smoke test → deploy production (duyệt) → theo dõi 15-30 phút
```

- Turborepo chỉ chạy phần bị ảnh hưởng, mục tiêu CI < 10 phút.
- Build một lần, deploy cùng artifact lên staging rồi production.
- hadolint cho Dockerfile, dotenv-linter cho `.env.example`.
- Secret chỉ trong GitHub Secrets/Environments.
- Rollback code < 5 phút (redeploy artifact trước). Migration tương thích ngược.

## 7. Chiến lược test

Theo [core/testing.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/testing.md) (Testing Trophy):

| Loại              | Công cụ                           | Phạm vi bắt buộc                                                                             |
| ----------------- | --------------------------------- | -------------------------------------------------------------------------------------------- |
| Unit              | Vitest                            | `promotion-engine`, tính tiền, quy đổi đơn vị, state machine đơn, quy tắc lên hạng           |
| Integration (BE)  | Vitest + Testcontainers (DB thật) | Mỗi module: nghiệp vụ, transaction, phân quyền, truy cập chéo chi nhánh bị chặn, idempotency |
| Component (FE)    | Testing Library                   | Form động, giỏ hàng, bảng, trạng thái loading/error/empty                                    |
| E2E               | Playwright                        | Mở bàn → gọi món → bếp → thanh toán → báo cáo; QR; đăng nhập theo role                       |
| Kiểm tra tiền/kho | Test dữ liệu, property-based      | Tổng đơn khớp tổng dòng và giảm giá, tồn = tổng sổ cái                                       |

Dùng factory để tạo dữ liệu test, mock chỉ ở biên ngoài (HTTP bên thứ ba, email), không `sleep` cố định.

## 8. Definition of Done

Theo [process/definition-of-done.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/process/definition-of-done.md). Một issue chỉ Done khi:

- [ ] Đủ tiêu chí chấp nhận, theo chuẩn core + stack
- [ ] Không còn `console.log`, code comment-out, `TODO` không có issue
- [ ] Lint, format, typecheck, test, build xanh
- [ ] Có test cho logic mới/bug fix (bug: test đỏ trước, xanh sau)
- [ ] Đã tự kiểm tra luồng chính và trạng thái loading/error/empty
- [ ] PR có ≥ 1 approve, đã merge vào `main`
- [ ] Đã deploy và kiểm tra trên staging, migration tương thích ngược
- [ ] Env mới đã thêm vào mọi môi trường và `.env.example`
- [ ] Cập nhật README, OpenAPI, ADR, `docs/` nếu có thay đổi tương ứng
- [ ] Có log/metric/alert cho tính năng quan trọng
- [ ] Text qua i18n, đạt accessibility cơ bản cho UI mới

## 9. Làm việc cùng AI

Theo [ai/README.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/ai/README.md), mức trưởng thành mục tiêu:

| Mức                                                                                | Trạng thái                                                           |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1. Nền móng: `AGENTS.md` + `CLAUDE.md`, lệnh `pnpm verify`                         | Đã có file, cần thêm script khi có code                              |
| 2. Rào chắn: hook format/lint, chặn file nhạy cảm và lệnh nguy hiểm, `permissions` | Đã cài `.claude/` (hooks, settings, rules theo đường dẫn monorepo)   |
| 3. Quy trình: subagent `code-reviewer`, `test-writer`, skill cho việc lặp lại      | Subagent đã cài; thêm skill `/new-module` khi có mẫu module đầu tiên |
| 4. Kết nối: MCP (GitHub, Sentry, DB chỉ đọc)                                       | Làm khi cần                                                          |

Việc cần làm sau khi có code: kiểm tra `.claude/hooks/protect-files.sh` khớp cấu trúc dự án, cài `jq`, giữ `AGENTS.md` ≤ 200 dòng.

## 10. Tài liệu và ADR

- Quyết định kiến trúc quan trọng đều có ADR ([adr/](adr/)).
- `docs/` là nguồn sự thật cho kế hoạch, cập nhật cùng PR đổi hành vi.
- API có OpenAPI, README mỗi `apps/*` và `packages/*` ghi mục đích, cách chạy, ranh giới.
