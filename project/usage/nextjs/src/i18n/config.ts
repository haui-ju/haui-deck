import type { NextConfig } from '@haui-ju/i18n/next';
import { getMe } from '@lib/fakeBackend';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => {},
  persist: { storage: { type: 'cookie', maxAge: 20 }, save: saveLocale },
} as const satisfies NextConfig;
