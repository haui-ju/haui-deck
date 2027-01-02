import { createI18n } from '@haui-ju/i18n';
import { resolveLocale } from './actions/resolveLocale';
import { saveLocale } from './actions/saveLocale';
import { loaders } from './generated';
import { Broadcast } from '@haui-ju/web/broadcast-channel';

export const i18n = createI18n({
  locales: ['es', 'en', 'it', 'ja'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: resolveLocale,
  dev: true,
  persist: { storage: { type: 'cookie', sameSite: 'none' }, save: saveLocale },
  detect: false,
  htmlLang: true,
  broadcast: Broadcast,
});
