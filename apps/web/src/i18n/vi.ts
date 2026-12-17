/** Vietnamese UI strings. Every user-visible text goes through `t()`. */
export const vi = {
  'app.name': 'ShopFlow',
  'app.tagline': 'Nền tảng bán hàng và quản lý cho cửa hàng nhiều chi nhánh.',
  'health.label': 'Máy chủ',
  'health.checking': 'Đang kiểm tra',
  'health.ok': 'Đang kết nối',
  'health.down': 'Mất kết nối',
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
