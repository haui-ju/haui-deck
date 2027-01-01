import { createI18nProxy } from '@haui-ju/i18n/next/proxy';

export const proxy = createI18nProxy({
  locales: ['es', 'en'],
  defaultLocale: 'es',
  persist: 'cookie',
});

export const config = {
  matcher: [
    '/((?!_next|api|\\.well-known|.*\\.(?:ico|png|jpg|jpeg|gif|svg|webp|avif|bmp|css|js|mjs|map|json|txt|xml|webmanifest|woff|woff2|ttf|otf|eot|mp3|mp4|webm|ogg|wav|pdf|zip|gz|wasm|html|htm|csv|rss|atom)$).*)',
  ],
};
