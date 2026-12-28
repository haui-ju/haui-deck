import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@lib': path.resolve(import.meta.dirname, 'src/lib'),
      '@interceptors': path.resolve(import.meta.dirname, 'src/interceptors'),
      '@test': path.resolve(import.meta.dirname, 'src/__test__'),
    },
  },
  test: { include: ['src/**/*.test.{ts,tsx}'] },
});
