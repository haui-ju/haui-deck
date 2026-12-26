## 1. Piezas compartidas (F4.15)

- [x] 1.1 Contrato `I18nInstance`; `useI18n`, `I18nContext` y `I18nProvider` lo usan — verificar con los 39 tests y `pnpm typecheck`
- [x] 1.2 Extraer `withTimeout`, `matchLocale`, `loadLocale` y `cookieOf` sin cambiar comportamiento — verificar con los tests existentes

## 2. Entradas de Next (F4.15)

- [x] 2.1 `next/loadI18n.ts` y `next/getT.ts` (entrada `/next`) — verificar con tests que simulan `next/headers`: cada escenario de «Idioma por petición en Next» y «Traducción en server components»
- [x] 2.2 `components/NextI18nProvider` y entrada `/next/client` — verificar con tests que simulan `next/navigation`: los tres escenarios de «Provider de Next»
- [x] 2.3 `tsdown.config.ts`, `exports`, `peerDependencies` (`next` 16.5.3 opcional) — verificar con `pnpm build` y la primera línea de `dist/react.mjs`, `dist/next-client.mjs` y `dist/next.mjs`
- [x] 2.4 `pnpm check` de `project/react` en verde

## 3. Validación en `usage/nextjs` (F4.15)

- [x] 3.1 App mínima con App Router creada con `/deck-front-i18n init --next` y `generate` — verificar con `pnpm typecheck`, `pnpm lint` y `pnpm build`
- [x] 3.2 Probar en navegador: primer render en el idioma de la cookie, cambio de idioma (`save`, cookie y `router.refresh()` re-ejecuta el layout), `resolve` que devuelve otro idioma — anotar los supuestos comprobados en `i18n.usage.md` sección 8
- [x] 3.3 Cerrar: F4.15 ✅ en `docs/ROADMAP.md`, `pnpm test` de la raíz en verde, reinstalar skills si cambió algo
