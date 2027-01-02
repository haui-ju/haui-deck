import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@lib': path.resolve(import.meta.dirname, 'src/lib'),
      '@hooks': path.resolve(import.meta.dirname, 'src/hooks'),
      '@store': path.resolve(import.meta.dirname, 'src/store'),
      '@components': path.resolve(import.meta.dirname, 'src/components'),
      '@typings': path.resolve(import.meta.dirname, 'src/types'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['src/__test__/setup.ts'],
  },
});
