import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vitest/config';

// Runners CI có ít core và turbo chạy nhiều task song song, nên test render UI đầu tiên của
// mỗi file có thể chậm hơn nhiều lần so với máy dev. Giữ biên đủ rộng để không flaky.
const TEST_TIMEOUT_MS = 15_000;

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    testTimeout: TEST_TIMEOUT_MS,
  },
});
