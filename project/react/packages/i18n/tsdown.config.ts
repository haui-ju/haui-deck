import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    react: 'src/react/index.ts',
  },
  format: 'esm',
  dts: true,
  clean: true,
  banner: ({ fileName }) => {
    if (!fileName.startsWith('react')) return undefined;
    return "'use client';";
  },
});
