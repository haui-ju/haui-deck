import { createI18nProxy } from '@haui-ju/i18n/next/proxy';

export const proxy = createI18nProxy({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  persist: 'cookie',
});

export const config = {
  matcher: ['/((?!_next|api|.*\\..*).*)'],
};
