## 1. Especificación

- [x] 1.1 Deltas en `specs/i18n-package/spec.md`: ADDED "Idioma en la URL (Next)", "Proxy de idioma", "Enlaces y metadatos por idioma"; MODIFIED solo donde un requisito existente lo contradiga (copiar completo con todos sus escenarios)

## 2. Paquete

- [x] 2.1 Tipos: `routing` en `NextConfig` (`url`, `param`) con JSDoc `@default`; `LoadedI18n` con `routing`
- [x] 2.2 `lib/localePath` (`localePath`, `stripLocale`, `swapLocale`), sin dependencias de Next
- [x] 2.3 `next/proxy/createI18nProxy.ts` + entrada `@haui-ju/i18n/next/proxy` (`package.json` exports y `tsdown.config.ts`); redirección 307 con cookie → `Accept-Language` → `defaultLocale`, sin redirección abierta
- [x] 2.4 `loadI18n` y `getT` en modo URL (idioma de `routing.url()`, validado; `notFound()` si no existe; sin cookies ni headers); `localeParams(config)`
- [x] 2.5 Cliente: `createNextInstance`/`NextI18nProvider` navegan con `router.replace` en modo URL; `Link` y `useLocalePath` en `next/client`; `alternates(config, path)` en `next`
- [x] 2.6 Pruebas unitarias: `localePath`/`stripLocale`/`swapLocale` (raíz, query, hash, `//evil.com`), el proxy con `NextRequest` (con prefijo continúa; sin prefijo redirige por cookie, por `Accept-Language`, por defecto; `_next` y archivos no), `alternates`, `localeParams`, idioma inválido → `notFound`

## 3. Ejemplo y e2e

- [x] 3.1 `project/usage/nextjs-url` (Next, `app/[lang]/layout.tsx` con `<html lang dir>`, `app/[lang]/page.tsx`, `app/[lang]/about/page.tsx`, `proxy.ts`, `generateStaticParams`, metadata con `alternates`, `LocaleSwitch`, `Link`), `README.md` con comandos, puerto 5196, config de i18n con dos idiomas; instalar dependencias con `pnpm install` y construir `pnpm -C project/libs build` antes
- [x] 3.2 `pnpm build` del ejemplo: las rutas `/es`, `/en`, `/es/about`, `/en/about` salen estáticas (`●`/`○`, no `ƒ`); pegar el extracto en el reporte
- [x] 3.3 e2e del ejemplo en `project/usage/e2e/tests/i18n-url.spec.ts` con su proyecto en `playwright.i18n.config.ts` (servidor propio en 5196 con `webServer` y `reuseExistingServer`; no tocar 5198/5199): `/` redirige a `/es` o `/en` por `Accept-Language`; la cookie recuerda el último; `/en/about` tiene `lang="en"` y `hreflang` en el `<head>`; cambiar de idioma cambia la URL y conserva la ruta; idioma inválido (`/xx`) es 404; `/es//evil.com` no redirige fuera

## 4. Regla y cierre

- [x] 4.1 `i18n.md`: sección "Idioma en la URL" (cuándo usarla, config, archivos, SEO, límites); README del catálogo si cita las entradas del paquete
- [x] 4.2 Changeset (minor), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-url-idioma`
