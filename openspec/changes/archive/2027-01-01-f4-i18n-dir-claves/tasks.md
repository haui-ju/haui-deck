## 1. Especificación

- [x] 1.1 Deltas en `specs/i18n-package/spec.md`: ADDED "Dirección del texto" y "Claves faltantes"; MODIFIED solo donde contradiga un requisito existente (`<html lang>`: copiar completo con todos sus escenarios)

## 2. Dirección

- [x] 2.1 `lib/direction/index.ts` (`directionOf`), `I18n.syncHtmlLang` fija `dir`, `useLocale` devuelve `dir`, `loadI18n` devuelve `dir` en `LoadedI18n`
- [x] 2.2 Pruebas: ar, he, fa, ur → rtl; es, en, ja, zh → ltr; `ku-Arab` → rtl; `htmlLang: false` no toca `dir`; `useLocale().dir` cambia con el idioma

## 3. Claves faltantes

- [x] 3.1 `onMissingKey` en `Config`/`NextConfig` con JSDoc (`@default`); aviso único por clave en desarrollo y callback en toda configuración
- [x] 3.2 Pruebas: clave inexistente avisa una vez aunque se llame cinco veces; distinto idioma vuelve a avisar; `onMissingKey` recibe `(key, locale)` en producción (`vi.stubEnv('NODE_ENV','production')`); una clave existente no avisa; el retorno sigue siendo la clave

## 4. Regla, usage y cierre

- [x] 4.1 `i18n.md`: `dir`, `onMissingKey` (y `<html lang={locale} dir={dir}>` en el layout de Next); `project/usage/nextjs/src/app/layout.tsx` y `project/usage/react` no cambian salvo el layout de Next (`dir={i18n.dir}`)
- [x] 4.2 Changeset (minor), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-dir-claves`
