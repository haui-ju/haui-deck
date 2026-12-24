import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const ALIASES = ['core', 'store', 'lib', 'hooks', 'components', 'views'];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: Object.fromEntries(ALIASES.map(name => [`@${name}`, path.resolve(__dirname, 'src', name)])),
  },
  test: { include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'] },
});
