import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const ALIASES = ['components', 'views', 'core', 'i18n', 'i18n-app', 'providers', 'web', 'broadcast-state'];

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', '@tanstack/react-query'],
    alias: Object.fromEntries(
      ALIASES.map(name => [`@${name}`, path.resolve(import.meta.dirname, 'src', name)])
    ),
  },
});
