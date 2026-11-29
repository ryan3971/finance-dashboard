import { defineConfig } from 'vitest/config';
import * as dotenv from 'dotenv';
import path from 'path';

// Committed, non-secret test values (both DB URLs → finance_test). Loaded here, in the main process,
// so globalSetup and every worker inherit them before lib/config reads apps/api/.env. dotenv never
// overrides a variable that is already set, so CI's env block wins.
dotenv.config({ path: path.resolve(__dirname, 'test.env') });

export default defineConfig({
  // resolve.alias applies to both the main vite-node process (globalSetup) and
  // all test workers. test.alias only applies to workers.
  resolve: {
    alias: [
      {
        find: /^@finance\/shared(\/.*)?$/,
        replacement: path.resolve(__dirname, '../../packages/shared/src') + '$1',
      },
      { find: '@', replacement: path.resolve(__dirname, './src') },
    ],
  },
  test: {
    globals: true,
    globalSetup: ['./src/testing/global-setup.ts'],
    setupFiles: ['./src/testing/setup.ts'],
    fileParallelism: true,
    env: { BCRYPT_ROUNDS: '4', ENABLE_AI_CATEGORIZATION: 'false' },
    exclude: [
      '**/node_modules/**',
    ],
  },
});