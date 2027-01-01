import type { NextConfig } from '@haui-ju/i18n/next';
import { getMe } from '@lib/fakeBackend';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => {
    console.log('petición backend simulado 10 segundos');
    await new Promise(resolve => setTimeout(resolve, 10_000));
    console.log('respondió después de 10 segundos');
    return 'en';
  },
  resolveTimeout: 1_000,
  persist: { storage: { type: 'cookie', maxAge: 20_000 }, save: saveLocale },
} as const satisfies NextConfig;
