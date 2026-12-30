import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 60000,
    pool: 'forks',
    env: {
      NODE_ENV: 'test',
      JWT_ACCESS_SECRET: 'test-access-secret-minimum-32-chars-long-abc',
      JWT_REFRESH_SECRET: 'test-refresh-secret-minimum-32-chars-long-xyz',
      EMAIL_PROVIDER: 'console',
      STORAGE_PROVIDER: 'local',
    },
  },
});
