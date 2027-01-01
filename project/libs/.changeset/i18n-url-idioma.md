---
'@haui-ju/i18n': minor
---

Idioma en la URL para Next (`/es/…`, `/en/…`): nueva opción `routing: { url: lang, param: 'lang' }` (`lang` de `next/root-params`). Con ella `loadI18n` y `getT` toman el idioma de la URL, no leen cookies ni cabeceras y las páginas pueden ser estáticas por idioma (`generateStaticParams` con `localeParams(config)`). Entrada nueva `@haui-ju/i18n/next/proxy` con `createI18nProxy` (redirige `/` y rutas sin idioma por cookie, `Accept-Language` y `defaultLocale`, sin redirecciones abiertas) e `i18nMatcher`; `Link` y `useLocalePath` en `@haui-ju/i18n/next/client`; `alternates(config, path)` para `hreflang` y `x-default`. `setLocale` navega a la misma ruta con el idioma nuevo. Sin `routing` todo sigue como antes.
