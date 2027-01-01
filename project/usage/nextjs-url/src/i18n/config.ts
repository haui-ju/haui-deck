import type { NextConfig } from '@haui-ju/i18n/next';
import { lang } from 'next/root-params';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  persist: 'cookie',
  routing: { url: lang, param: 'lang' },
} as const satisfies NextConfig;
