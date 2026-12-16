# 0007. App native cho chủ/quản lý bằng React Native (Expo)

- **Trạng thái**: Accepted
- **Ngày**: 2026-12-16
- **Người quyết định**: @HoaiNam071001

## Bối cảnh

Chủ và quản lý cần theo dõi nhiều chi nhánh từ xa, nhận cảnh báo kịp thời và duyệt yêu cầu ngay trên điện thoại. Thu ngân, bếp, khách đã có PWA. Push notification đáng tin cậy và đăng nhập sinh trắc học là yêu cầu quan trọng cho nhóm này.

## Các lựa chọn đã cân nhắc

1. **PWA dùng chung `apps/web`**: một codebase, không qua cửa hàng ứng dụng, nhưng push trên iOS chỉ hoạt động khi cài lên màn hình chính, trải nghiệm native hạn chế.
2. **React Native + Expo**: push và sinh trắc học ổn định, dùng TypeScript, dùng chung `contracts` và logic với web, có EAS Build/Update. Thêm một app để bảo trì.
3. **Native thuần (Swift/Kotlin)**: tốt nhất về trải nghiệm, nhưng hai codebase và chi phí cao với đội nhỏ.
4. **Flutter**: tốt, nhưng khác ngôn ngữ, không dùng chung code TS.

## Quyết định

Chọn **React Native + Expo** (`apps/mobile`) cho app chủ/quản lý. Thu ngân, bếp, khách tiếp tục dùng PWA. App dùng chung `packages/contracts`, `packages/utils` và `packages/api-client` mới; không dùng chung `packages/ui` (chỉ dùng chung design token).

## Hệ quả

- **Tích cực**: push và sinh trắc học đáng tin, học thêm React Native, tái sử dụng schema và client API.
- **Tiêu cực / đánh đổi**: thêm app cần bảo trì, quy trình phát hành qua cửa hàng ứng dụng, cần tài khoản Apple Developer và Google Play.
- **Việc cần làm tiếp**: tạo stack `react-native` trong engineering-standards, thêm module `approval`, `alert`, bảng `device_tokens`, cấu hình EAS và CI cho mobile.
