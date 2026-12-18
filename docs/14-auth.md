# Đăng nhập, phân quyền và audit (tuần 1)

Mô tả những gì **đã có trong code**. Kế hoạch và ma trận quyền: [01-roles-permissions.md](01-roles-permissions.md). Quyết định: [ADR-0008](adr/0008-auth-session-tokens.md).

## 1. Luồng đăng nhập

| Endpoint (prefix `/api/v1`) | Công khai | Việc làm                                                                                                                              |
| --------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/login`          | có        | Email + mật khẩu, trả `accessToken`, `refreshToken`, `expiresIn` (giây), `user`                                                       |
| `POST /auth/refresh`        | có        | Đổi refresh token lấy cặp token mới (xoay vòng)                                                                                       |
| `POST /auth/logout`         | có        | Thu hồi cả chuỗi đăng nhập của refresh token đó, trả 204, gọi lại không lỗi                                                           |
| `GET /auth/me`              | không     | Người đang gọi (`id`, `email`, `displayName`, `grants`). Mỗi grant kèm `permissions` để web ẩn/hiện màn; API vẫn kiểm tra mọi request |

Schema request/response ở `packages/contracts` (`auth.ts`), mã lỗi ở `errors.ts`.

- **Access token:** JWT HS256, mặc định 15 phút. Chứa `sub` (user), `org`, `typ: access`. Không chứa quyền.
- **Refresh token:** chuỗi ngẫu nhiên 48 byte, mặc định 30 ngày. DB chỉ lưu SHA-256 của nó (`refresh_tokens.token_hash`).
- **Xoay vòng:** mỗi lần refresh thu hồi token cũ và cấp token mới cùng `family_id`.
- **Phát hiện đánh cắp:** token đã thu hồi mà bị dùng lại thì thu hồi cả chuỗi, ghi audit `auth.refresh_reuse`, trả `AUTH_TOKEN_REVOKED`.
- **Cửa sổ ân hạn (30 giây):** token vừa xoay mà bị gửi lại ngay (tab thứ hai, hoặc phản hồi bị mất trên mạng yếu) **không** bị coi là đánh cắp. Chuỗi còn sống thì cấp một token mới cho chuỗi đó, ghi audit `auth.refresh_grace`. Chuỗi đã bị thu hồi (đăng xuất, đã phát hiện đánh cắp) thì không bao giờ được ân hạn. Hệ quả: trong 30 giây đó chuỗi có thể có hai token còn dùng được; cả hai chết khi chuỗi bị thu hồi. Hằng số: `REFRESH_REUSE_GRACE_SECONDS`.
- **Không lộ tài khoản:** sai mật khẩu, email lạ, tài khoản bị khóa đều trả `AUTH_INVALID_CREDENTIALS`. Email lạ vẫn tốn thời gian băm như thật, để thời gian phản hồi không tiết lộ email nào tồn tại.
- Mật khẩu băm argon2id. Email không phân biệt hoa thường, tra bằng `lower(email) = lower($1)` (không dùng `mode: 'insensitive'` của Prisma, vì nó sinh `ILIKE` và `_`, `%` trong email thành ký tự đại diện).
- **Giới hạn tần suất** (`common/rate-limit`, đếm trong bộ nhớ một tiến trình): đăng nhập tối đa 30 lần / 5 phút theo IP và 8 lần / 5 phút theo cặp IP + email; refresh 60 lần / phút theo IP. Quá giới hạn trả 429 `RATE_LIMITED` kèm `Retry-After`. Cặp IP + email (không chỉ email) để người lạ không khóa được tài khoản của người khác bằng cách spam email đó. Chạy nhiều instance API thì mỗi instance đếm riêng, cần thay bằng Redis (cùng interface `RateLimiter`); sau reverse proxy cần cấu hình `trust proxy` để `req.ip` đúng.
- Độ dài mật khẩu tối thiểu chỉ áp khi **đặt** mật khẩu, không áp khi đăng nhập (login chỉ kiểm tra 1–128 ký tự).

## 2. Phân quyền

Mọi route **mặc định cần đăng nhập** (`JwtAuthGuard` toàn cục). Route công khai phải đánh dấu `@Public()` (health, auth).

```ts
@RequirePermission(PERMISSIONS.ORDER_VOID)   // cần có permission này ở bất kỳ chi nhánh nào
@Post(':id/void')
voidOrder(@CurrentUser() auth: AuthContext, @Param('id') id: string) {}
```

- Ngữ cảnh người gọi (`AuthContext`: user, role, permission, chi nhánh) **đọc lại từ DB mỗi request**. Đổi role hoặc khóa tài khoản có hiệu lực ngay, không đợi token hết hạn.
- Permission là **dữ liệu** (bảng `permissions`, `role_permissions`). Khóa lạ không có trong `PERMISSIONS` bị bỏ qua, không bao giờ được cấp.
- `@RequirePermission` chỉ kiểm tra "có quyền ở đâu đó". **Phạm vi chi nhánh do handler/service tự áp dụng** bằng helper trong `modules/auth`:

| Helper                                | Dùng khi                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| `hasPermission(auth, key, branchId?)` | Kiểm tra một hành động trên một chi nhánh cụ thể                                   |
| `branchScopeFor(auth, key)`           | Lấy `{kind:'all'}` hoặc danh sách chi nhánh để dựng điều kiện `branch_id` truy vấn |
| `isBranchInScope(scope, branchId)`    | Kiểm tra bản ghi lấy ra có thuộc phạm vi không (chống IDOR)                        |

> **Chưa được ép bởi kiểu dữ liệu.** ADR-0006 dự kiến repository bắt buộc nhận phạm vi; hiện mới có helper và test của helper. Mọi truy vấn bảng nghiệp vụ đầu tiên (tuần 2 trở đi) phải dùng `branchScopeFor`, và cần test truy cập chéo chi nhánh trong CI.

### Role mặc định (seed)

Định nghĩa như **dữ liệu** trong `apps/api/src/seed/role-definitions.ts`, theo ma trận ở tài liệu 01: `waiter`, `cashier`, `kitchen`, `stock_keeper`, `branch_manager`, `owner`. Kế thừa khai báo bằng `inherits`. Quyền "có điều kiện" (🔒) được cấp; giới hạn (mức giảm giá, ca của mình, phạm vi chi nhánh) do service của hành động đó kiểm tra. `catalog.branch_create` chỉ của `owner` cho tới V2.

Thêm permission mới: thêm vào `PERMISSIONS` (`packages/contracts`), gán vào role trong `ROLE_DEFINITIONS`, chạy lại seed. Test đảm bảo `owner` luôn có mọi permission. Role đã tồn tại chỉ nhận **permission mới tạo trong lần chạy đó**; quyền mặc định mà Admin đã gỡ khỏi một role không bị cấp lại.

## 3. Audit log

`AuditService.record({...})` ghi một dòng `audit_logs`: ai làm (`actorId`), việc gì (`action` dạng `<resource>.<event>`), trên cái gì, trước/sau, `requestId`.

- Action hiện có: `auth.login`, `auth.login_failed`, `auth.refresh_reuse`. Đăng nhập với email không tồn tại **không** ghi, vì chưa biết thuộc tổ chức nào.
- **Làm sạch trước khi lưu:** giá trị của khóa có dạng `password`, `secret`, `token`, `authorization`, `cookie`, `apiKey` bị thay bằng `[REDACTED]` ở mọi độ sâu.
- **Chỉ thêm:** trigger trong DB chặn `UPDATE`, `DELETE`, `TRUNCATE` trên `audit_logs`. Test tích hợp **không được** `TRUNCATE` bảng này để dọn dẹp; dùng DB mới cho mỗi lần chạy.
- Màn xem audit log (`audit.view`) thuộc V2.

## 4. Biến môi trường

| Biến                        | Bắt buộc | Mặc định | Ghi chú                                                       |
| --------------------------- | -------- | -------- | ------------------------------------------------------------- |
| `JWT_ACCESS_SECRET`         | có       |          | Từ 32 ký tự. Đổi giá trị làm mọi access token hiện có vô hiệu |
| `ACCESS_TOKEN_TTL_SECONDS`  | không    | 900      |                                                               |
| `REFRESH_TOKEN_TTL_SECONDS` | không    | 2592000  | 30 ngày                                                       |

Biến cho lệnh seed (chỉ đọc khi chạy seed, API không cần):

| Biến                                        | Bắt buộc | Mặc định              |
| ------------------------------------------- | -------- | --------------------- |
| `SEED_OWNER_EMAIL`                          | có       |                       |
| `SEED_OWNER_PASSWORD`                       | có       | không có, từ 12 ký tự |
| `SEED_OWNER_NAME`, `SEED_ORGANIZATION_NAME` | không    | `Owner`, `ShopFlow`   |
| `SEED_BRANCH_CODE`, `SEED_BRANCH_NAME`      | không    | `MAIN`, `Main branch` |

## 5. Seed

```bash
pnpm db:migrate   # tạo bảng
pnpm db:seed      # permission, role mặc định, một tổ chức, một chi nhánh, tài khoản chủ
```

An toàn khi chạy nhiều lần: **chỉ thêm**, không xóa hay ghi đè. Role đã bị Admin sửa giữ nguyên (quyền đã gỡ không được cấp lại); tài khoản chủ đã có không bị đổi mật khẩu. Mật khẩu chủ cố ý không có mặc định.

## 6. Phía web

`apps/web/src/features/auth`: `AuthProvider` + `AuthGate` (chưa đăng nhập thì chỉ thấy form), `UserMenu` (tên + đăng xuất).

- Access token chỉ ở **bộ nhớ**. Refresh token ở `localStorage` (khóa `shopflow.refreshToken`) để giữ phiên sau khi tải lại trang. Đánh đổi và kế hoạch chuyển sang cookie: [ADR-0008](adr/0008-auth-session-tokens.md).
- Tải lại trang: đổi refresh token lấy phiên mới. Tự gia hạn access token trước khi hết hạn 60 giây.
- **Refresh chỉ được gọi một lần tại một thời điểm** (`renewSession`) trong một tab, và giữa các tab nhờ Web Locks (`navigator.locks`, khóa `shopflow.session-renew`); trình duyệt không có Web Locks dựa vào cửa sổ ân hạn của API.
- Gia hạn lỗi vì mạng hoặc 5xx thì **giữ phiên** và thử lại với thời gian chờ tăng dần (5 s, nhân đôi, tối đa 60 s). Chỉ đăng xuất khi API từ chối token (401, token bị xóa).
- Cache TanStack Query được xóa mỗi khi chuyển sang chưa đăng nhập (đăng xuất, token bị từ chối, khôi phục phiên thất bại), không chỉ khi bấm Đăng xuất.
- Đăng xuất xóa token trên máy ngay rồi gọi API thu hồi.
- Contracts: schema **request** nghiêm ngặt (field lạ bị từ chối), schema **response** không nghiêm ngặt (server thêm field thì client cũ vẫn chạy).

## 7. Điểm dễ sai trong DB

- Email duy nhất là **index SQL** `uq_users_organization_id_email` trên `(organization_id, lower(email)) WHERE deleted_at IS NULL`, **không khai báo trong `schema.prisma`** (khai báo thì `migrate dev` đòi thay index mỗi lần). Tìm user bằng `findFirst`, không dùng `findUnique`.
- `user_roles` dùng `NULLS NOT DISTINCT` (PostgreSQL 15+), để một role toàn chuỗi (`branch_id` rỗng) không cấp được hai lần.
- Không sửa migration đã commit; thêm migration mới.

## 8. Chưa làm

- Giới hạn tần suất dùng Redis khi chạy nhiều instance API.
- Dọn `refresh_tokens` hết hạn (cron ở `apps/worker`).
- Lưu `storage` event để các tab cùng đăng xuất khi một tab đăng xuất.
- Test tích hợp với DB thật trong CI (migration, seed, trigger audit, truy cập chéo chi nhánh).
- Refresh token trong cookie `httpOnly`.
- Đăng nhập bằng SĐT, PIN, OTP, sinh trắc học (xem [12-screens.md](12-screens.md)).
