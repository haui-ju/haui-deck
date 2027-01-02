import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    'broadcast-channel': 'src/broadcast-channel/index.ts',
    'broadcast-channel-react': 'src/broadcast-channel/react/index.ts',
  },
  format: 'esm',
  dts: true,
  clean: true,
  banner: ({ fileName }) => {
    if (fileName.startsWith('broadcast-channel-react')) return "'use client';";
    return undefined;
  },
});
