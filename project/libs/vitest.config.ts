import path from 'node:path';
import { defineConfig } from 'vitest/config';

const ALIASES = ['core', 'store', 'lib', 'hooks', 'components', 'views'];

export default defineConfig({
  resolve: {
    alias: Object.fromEntries(ALIASES.map(name => [`@${name}`, path.resolve(__dirname, 'src', name)])),
  },
  test: { include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}', 'packages/*/src/**/*.test.ts'] },
});
