import { API_PREFIX } from '@/config/constants';

export const DEV_TOOLS_ROUTE = 'dev';
export const MIGRATIONS_ROUTE = 'migrations';
export const MIGRATIONS_JSON_ROUTE = 'migrations.json';
export const MIGRATIONS_PAGE_PATH = `/${API_PREFIX}/${DEV_TOOLS_ROUTE}/${MIGRATIONS_ROUTE}`;

export const MIGRATION_STATUS = {
  upToDate: 'up_to_date',
  pending: 'pending',
  problem: 'problem',
} as const;

export const MIGRATION_STATE = {
  applied: 'applied',
  pending: 'pending',
  failed: 'failed',
  rolledBack: 'rolled_back',
  databaseOnly: 'database_only',
} as const;

export const MIGRATION_TEXT = {
  title: 'Trạng thái migration',
  refresh: 'Làm mới',
  upToDate: 'Database đã cập nhật',
  pending: (count: number): string => `Database thiếu ${String(count)} migration`,
  problem: 'Database có bất thường về migration',
  missingDirectory: 'Không tìm thấy thư mục migration trong code',
  unreadableDirectory: 'Không đọc được thư mục migration trong code',
  databaseUnavailable: 'Không kết nối được database',
  migrate: 'Chạy lệnh sau cho database phát triển mới.',
  deploy: 'Với database đã có dữ liệu, dùng lệnh sau.',
  restart: 'Sau đó khởi động lại API.',
  migrationName: 'Tên migration',
  state: 'Trạng thái',
  appliedAt: 'Thời điểm áp',
  empty: 'Không có migration để hiển thị.',
  unknownTime: '—',
  failureLogs: 'Chi tiết lỗi',
  states: {
    [MIGRATION_STATE.applied]: 'Đã áp',
    [MIGRATION_STATE.pending]: 'Chưa áp',
    [MIGRATION_STATE.failed]: 'Lỗi giữa chừng',
    [MIGRATION_STATE.rolledBack]: 'Đã rollback',
    [MIGRATION_STATE.databaseOnly]: 'Có trong DB nhưng không có trong code',
  },
} as const;

export const MIGRATION_COMMANDS = {
  migrate: 'pnpm db:migrate',
  deploy: 'pnpm --filter @shopflow/api exec dotenv -e ../../.env -- prisma migrate deploy',
} as const;

export const MIGRATION_TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const MIGRATION_LOCALE = 'vi-VN';
export const MIGRATION_LOG_LIMIT = 500;
