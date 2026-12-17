/** Vietnamese UI strings. Every user-visible text goes through `t()`. */
export const vi = {
  'app.name': 'ShopFlow',
  'app.tagline': 'Nền tảng bán hàng và quản lý cho cửa hàng nhiều chi nhánh.',
  'health.label': 'Máy chủ',
  'health.checking': 'Đang kiểm tra',
  'health.ok': 'Đang kết nối',
  'health.down': 'Mất kết nối',
  'auth.title': 'Đăng nhập',
  'auth.subtitle': 'Dùng tài khoản nhân viên của bạn.',
  'auth.email': 'Email',
  'auth.password': 'Mật khẩu',
  'auth.submit': 'Đăng nhập',
  'auth.restoring': 'Đang khôi phục phiên đăng nhập',
  'auth.logout': 'Đăng xuất',
  'auth.error.emailInvalid': 'Nhập một địa chỉ email hợp lệ',
  'auth.error.passwordInvalid': 'Mật khẩu chưa hợp lệ',
  'auth.error.invalidCredentials': 'Email hoặc mật khẩu không đúng',
  'auth.error.rateLimited': 'Bạn thử quá nhiều lần. Vui lòng đợi một lúc rồi thử lại',
  'auth.error.network': 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại',
  'auth.error.generic': 'Đã có lỗi xảy ra. Vui lòng thử lại',
  'theme.toLight': 'Giao diện sáng',
  'theme.toDark': 'Giao diện tối',
  'demo.title': 'Bộ khung đã sẵn sàng',
  'demo.description':
    'Các màn POS, bếp và quản trị sẽ được dựng trên các component của packages/ui.',
  'demo.primary': 'Thanh toán',
  'demo.secondary': 'Lưu nháp',
  'demo.kitchen': 'Gửi bếp',
  'demo.badge': 'Đã gửi bếp',
} as const;

export type MessageKey = keyof typeof vi;
