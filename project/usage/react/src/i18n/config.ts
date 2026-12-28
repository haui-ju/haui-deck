import { createI18n } from '@haui-ju/i18n';
import { loaders } from './generated';

export const i18n = createI18n({
  locales: ['es', 'en', 'it', 'ja'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: async () => undefined, // TODO: leer el idioma del usuario en tu backend
  persist: {
    storage: 'cookie',
    save: async () => {}, // TODO: guardar el idioma en tu backend
  },
  detect: false,
  htmlLang: true,
});
