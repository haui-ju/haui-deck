## Why

F4.50. En Next, el idioma por cookie/`Accept-Language` obliga a leer `cookies()`/`headers()`: toda página es dinámica (sin caché de CDN, el servidor llama a `resolve` en cada petición) y Google solo ve un idioma por URL (no envía cookies ni `Accept-Language`), así que los demás idiomas no se indexan. Con el idioma en la URL (`/es/…`, `/en/…`) cada idioma tiene su dirección, las páginas se generan estáticas por idioma y se pueden declarar `hreflang` y `x-default`. Decisión de Fer: prefijo siempre, modo opcional.

## What Changes

- Nueva opción de `NextConfig`: `routing?: { url: () => Promise<string | undefined> }` (pasar `lang` de `next/root-params`). Sin ella todo funciona como hoy (modo cookie).
- `@haui-ju/i18n/next/proxy` (entrada nueva): `createI18nProxy(config)` devuelve el `proxy` de Next 16: si la ruta ya empieza con un idioma válido continúa; si no, redirige (307) a `/<idioma><ruta><query>` con el idioma de la cookie de `persist`, luego `Accept-Language` (`matchLocale`, ignora `q=0`) y por último `defaultLocale`. No llama a `resolve`. Evita redirecciones abiertas (`//host`) y omite `_next`, `api` y archivos con extensión mediante el `matcher` que se documenta.
- `loadI18n(config)` y `getT(config)` en modo URL toman el idioma de `routing.url()`, validado contra `locales` (si no es válido, `notFound()`), y no leen cookies ni headers: la página puede ser estática. `generateStaticParams` se escribe con `localeParams(config)` → `[{ lang: 'es' }, …]` (el nombre de la clave lo da `param` en la config: `routing: { url: lang, param: 'lang' }`).
- Cliente: `setLocale` guarda (`save`), escribe la cookie (para el `/` siguiente) y navega a la misma ruta con el idioma nuevo (`router.replace`, conservando query y hash) en vez de `router.refresh()`.
- `Link` de `@haui-ju/i18n/next/client` (envuelve `next/link` y antepone el idioma actual; acepta `locale`), `localePath(locale, path)` y `alternates(config, path)` (`canonical` y `languages` con `x-default`) para `generateMetadata`. `loadI18n` devuelve `dir` (F4.49) para `<html lang dir>`.
- Ejemplo: `project/usage/nextjs-url` (app nueva y mínima; `usage/nextjs` no se toca).

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`next/proxy` nuevo, `next/loadI18n.ts`, `next/getT.ts`, `next/next.type.ts`, `lib/createNextInstance`, `components/NextI18nProvider`, `next/client`, `package.json` exports, `tsdown.config.ts`), `i18n.md`, `project/usage/nextjs-url` (nuevo), `project/usage/e2e` (pruebas del ejemplo), changeset. Depende de `f4-i18n-robustez-seguridad` y `f4-i18n-dir-claves`.
