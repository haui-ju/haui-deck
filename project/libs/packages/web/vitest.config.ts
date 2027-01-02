import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@broadcast': path.resolve(import.meta.dirname, 'src/broadcast-channel'),
      '@lib': path.resolve(import.meta.dirname, 'src/broadcast-channel/lib'),
      '@test': path.resolve(import.meta.dirname, 'src/__test__'),
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['src/__test__/setup.ts'],
  },
});
