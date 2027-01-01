import type { NextConfig } from '@haui-ju/i18n/next';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => undefined,
  persist: { storage: { type: 'cookie' }, save: saveLocale },
} as const satisfies NextConfig;
