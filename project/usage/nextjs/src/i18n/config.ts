import type { Config } from '@haui-ju/i18n';
import { getMe } from '@lib/fakeBackend';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => (await getMe())?.locale,
  persist: { storage: 'cookie', save: saveLocale },
} as const satisfies Config;
