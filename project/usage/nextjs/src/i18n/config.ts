import type { NextConfig } from '@haui-ju/i18n/next';
import { resolveLocale } from './actions/resolveLocale';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: resolveLocale,
  revalidate: false,
  dev: true,
  persist: { storage: { type: 'cookie', sameSite: 'none' }, save: saveLocale },
} as const satisfies NextConfig;
