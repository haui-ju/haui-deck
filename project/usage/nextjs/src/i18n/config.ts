import type { NextConfig } from '@haui-ju/i18n/next';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';
import { meFetch } from './meApi';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async ({ signal }) => {
    const response = await meFetch('/v1/me', { signal });
    if (!response) return undefined;
    if (!response.ok) throw new Error(`GET /v1/me respondió ${response.status}`);
    const me = (await response.json()) as { locale: string | null };
    return me.locale ?? undefined;
  },
  resolveTimeout: 1_000,
  persist: { storage: { type: 'cookie', maxAge: 20_000 }, save: saveLocale },
} as const satisfies NextConfig;
