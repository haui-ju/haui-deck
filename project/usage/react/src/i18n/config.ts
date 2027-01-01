import { createI18n } from '@haui-ju/i18n';
import { loaders } from './generated';
import { meFetch } from './meApi';

export const i18n = createI18n({
  locales: ['es', 'en', 'it', 'ja'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async ({ signal }) => {
    const response = await meFetch('/v1/me', { signal });
    if (!response.ok) throw new Error(`GET /v1/me respondió ${response.status}`);
    const me = (await response.json()) as { locale: string | null };
    return me.locale ?? undefined;
  },
  persist: {
    storage: 'cookie',
    save: async locale => {
      const response = await meFetch('/v1/me/locale', {
        method: 'PATCH',
        body: JSON.stringify({ locale }),
      });
      if (!response.ok) throw new Error(`PATCH /v1/me/locale respondió ${response.status}`);
    },
  },
  detect: false,
  htmlLang: true,
});
