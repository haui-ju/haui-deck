import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    react: 'src/react/index.ts',
    next: 'src/next/index.ts',
    'next-client': 'src/next/client/index.ts',
    'next-proxy': 'src/next/proxy/index.ts',
  },
  format: 'esm',
  dts: true,
  clean: true,
  banner: ({ fileName }) => {
    if (fileName.startsWith('react') || fileName.startsWith('next-client')) return "'use client';";
    return undefined;
  },
});
