# App cho chủ và quản lý (mobile)

Ứng dụng native trên iOS và Android cho **Chủ** và **Quản lý**, để theo dõi và xử lý việc từ xa. Quyết định công nghệ: [ADR-0007](adr/0007-owner-mobile-app-expo.md).

> Thu ngân, bếp và khách vẫn dùng PWA của `apps/web`. App này chỉ dành cho người quản lý.

**Thứ tự làm: sau cùng (giai đoạn V4)**, khi MVP, V2 và V3 đã ổn định. Lý do: app chỉ là một client mới đọc dữ liệu và gọi API đã có, nên làm khi API và dữ liệu báo cáo đã chắc, tránh sửa đi sửa lại. Phần backend dùng chung (hàng chờ duyệt, luật cảnh báo) được làm sớm hơn ở V2 và hiển thị trên web admin.

## 1. Mục tiêu

- Chủ biết tình hình các chi nhánh bất cứ lúc nào mà không cần ở quán.
- Nhận cảnh báo sớm khi có bất thường, không phải chờ báo cáo cuối ngày.
- Duyệt nhanh các yêu cầu cần quyền quản lý (hoàn tiền, hủy món, giảm giá vượt mức) ngay trên điện thoại.

## 2. Chức năng

### Bản đầu (V4)

| Nhóm            | Chức năng                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| Đăng nhập       | Email/mật khẩu, sinh trắc học (Face ID/vân tay), phiên lưu an toàn (Keychain/Keystore)                |
| Tổng quan       | Doanh thu hôm nay, số đơn, giá trị đơn trung bình, so với hôm qua/tuần trước, theo chi nhánh          |
| Chi nhánh       | Chọn một hoặc tất cả chi nhánh, trạng thái ca đang mở, doanh thu theo giờ                             |
| Duyệt yêu cầu   | Danh sách chờ duyệt (hoàn tiền, hủy món đã chế biến, giảm giá vượt mức), duyệt hoặc từ chối kèm lý do |
| Cảnh báo (push) | Hủy món nhiều bất thường, chênh lệch két cuối ca, nguyên liệu sắp hết, doanh thu thấp bất thường      |
| Kho nhanh       | Xem tồn thấp theo chi nhánh                                                                           |

### Bản nâng cao (sau bản đầu)

| Nhóm                                | Chức năng                                            |
| ----------------------------------- | ---------------------------------------------------- |
| Hỏi đáp báo cáo bằng AI             | "Doanh thu chi nhánh Q1 tuần này so với tuần trước?" |
| Khuyến mãi nhanh                    | Bật/tắt khuyến mãi, tạo voucher                      |
| Nhân sự                             | Xem ca, chấm công, duyệt đổi ca/nghỉ phép            |
| Xem sổ cái                          | Tra cứu hóa đơn, lịch sử thao tác nhạy cảm (audit)   |
| Widget, thông báo tóm tắt cuối ngày | Doanh thu và cảnh báo trong ngày                     |

## 3. Quyền

- Dùng đúng hệ thống role/permission hiện có ([01-roles-permissions.md](01-roles-permissions.md)). Màn hình nào hiện được quyết định bởi permission trong token, không phải do app tự quyết.
- Quản lý chỉ thấy chi nhánh được gán. Chủ thấy toàn chuỗi.
- Mọi hành động duyệt ghi `audit_logs` kèm thiết bị và người duyệt.

## 4. Backend cần thêm

Phần `approval_requests`, `alert_rules`, `alerts`, module `approval`, `alert` và endpoint dashboard làm ở V2 cho web admin. Phần dành riêng cho mobile (`device_tokens`, gửi Expo Push) làm ở V4.

| Thành phần            | Mô tả                                                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `approval_requests`   | resource, resource_id, type, status, requested_by, decided_by, reason, branch_id. Hàng chờ duyệt dùng chung cho web và mobile |
| `alert_rules`         | key, scope, params jsonb, enabled. Ví dụ: tỷ lệ hủy món > ngưỡng, chênh két > ngưỡng                                          |
| `alerts`              | rule_id, branch_id, severity, payload jsonb, status, created_at                                                               |
| `device_tokens`       | user_id, platform, push_token, last_seen_at, revoked_at                                                                       |
| Module `alert`        | Worker đánh giá luật định kỳ và theo sự kiện, tạo cảnh báo                                                                    |
| Module `approval`     | Tạo, duyệt, từ chối yêu cầu, phát sự kiện để luồng gốc tiếp tục                                                               |
| Module `notification` | Gửi push qua Expo Push (FCM/APNs), tôn trọng cài đặt tắt/bật theo người dùng                                                  |
| Endpoint tổng hợp     | `/api/v1/dashboard/*` đọc từ bảng tóm tắt, không quét `orders`                                                                |

Luồng duyệt: thu ngân yêu cầu hoàn tiền → tạo `approval_requests` → push cho quản lý chi nhánh → duyệt trên app → luồng hoàn tiền chạy tiếp. Yêu cầu quá hạn tự chuyển lên cấp trên theo cấu hình.

## 5. Kỹ thuật app

| Mục                | Lựa chọn                                                                           |
| ------------------ | ---------------------------------------------------------------------------------- |
| Framework          | React Native + Expo (TypeScript)                                                   |
| Điều hướng         | Expo Router                                                                        |
| Dữ liệu            | TanStack Query, dùng chung client và schema từ `packages/contracts`                |
| Lưu trữ an toàn    | `expo-secure-store` cho token                                                      |
| Sinh trắc học      | `expo-local-authentication`                                                        |
| Push               | `expo-notifications`, đăng ký `device_tokens` lúc đăng nhập, thu hồi khi đăng xuất |
| Biểu đồ            | Thư viện biểu đồ RN (ví dụ Victory Native hoặc react-native-gifted-charts)         |
| Build và phát hành | EAS Build, EAS Update (cập nhật JS qua mạng), TestFlight/Play internal testing     |
| Test               | Jest + React Native Testing Library, Maestro hoặc Detox cho E2E                    |

## 6. Dùng chung code trong monorepo

```
apps/mobile/           # Expo app
packages/contracts/    # dùng chung schema, error code với web và api
packages/utils/        # format tiền, ngày
packages/api-client/   # (mới) client gọi API có type, dùng chung web và mobile
```

- `packages/ui` là component web, **không dùng chung** với mobile. Mobile có UI riêng nhưng dùng chung design token (xuất token ra JSON dùng cho cả hai).
- `packages/*` dùng chung phải không chứa API chỉ có trên trình duyệt (`window`, `localStorage`).

## 7. Bảo mật

- Token trong Keychain/Keystore, không lưu AsyncStorage. Access token ngắn hạn, refresh xoay vòng, thu hồi theo thiết bị.
- Khóa app bằng sinh trắc học khi quay lại sau thời gian cấu hình.
- Push không chứa dữ liệu nhạy cảm (số tiền cụ thể, tên khách), chỉ báo có cảnh báo; chi tiết lấy sau khi mở app đã xác thực.
- Đăng xuất từ xa: Admin thu hồi `device_tokens` và refresh token của thiết bị.
- Chặn chụp màn hình ở màn hình nhạy cảm nếu cần.
- Tuân thủ [core/security.md](https://github.com/HoaiNam071001/engineering-standards/blob/main/core/security.md).

## 8. Lộ trình (toàn bộ nằm ở giai đoạn V4)

| Bước | Nội dung                                                             |
| ---- | -------------------------------------------------------------------- |
| 1    | Khung `apps/mobile`, đăng nhập, sinh trắc học, `packages/api-client` |
| 2    | Dashboard tổng quan và theo chi nhánh                                |
| 3    | `approval_requests` + màn hình duyệt (cả web)                        |
| 4    | `alert_rules`, worker cảnh báo, push                                 |
| 5    | Phát hành thử nội bộ (TestFlight, Play internal)                     |
| 6    | Bản nâng cao: AI hỏi đáp, khuyến mãi nhanh, nhân sự                  |

## 9. Chuẩn kỹ thuật

engineering-standards chưa có stack React Native. Dự án áp dụng `core`, `typescript`, `react` (phần hook, data, form) và **tạo stack mới** bằng `scripts/new-stack.sh react-native` trong engineering-standards khi bắt đầu làm app, rồi chạy lại `setup-ai.sh --stack react-native` cho repo này.
