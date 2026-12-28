import type { Config } from '@haui-ju/i18n';
import { getMe } from '@lib/fakeBackend';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';

export const i18nConfig = {
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => {},
  persist: { storage: { type: 'localStorage' }, save: () => {} },
} as const satisfies Config;
