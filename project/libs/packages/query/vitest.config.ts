import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@lib': path.resolve(import.meta.dirname, 'src/lib'),
      '@hooks': path.resolve(import.meta.dirname, 'src/hooks'),
      '@components': path.resolve(import.meta.dirname, 'src/components'),
    },
  },
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
