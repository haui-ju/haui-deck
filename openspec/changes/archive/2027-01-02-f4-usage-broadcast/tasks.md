## 1. Especificación

- [x] 1.1 Fila F4.75 en `docs/ROADMAP.md` y deltas `core-usage` y `usage-turbo` (verificación: `openspec validate f4-usage-broadcast`)

## 2. Apps

- [x] 2.1 `react`: dependencia, `I18nAppProvider`, `init broadcast-channel`, `add-broadcast-channel`, carrito y textos es, en, it, ja (verificación: `pnpm typecheck`)
- [x] 2.2 `nextjs` (cookie sin backend): mismo recorrido y textos es, en (verificación: `pnpm typecheck`)
- [x] 2.3 `nextjs-url`: provider, `init`, `add-broadcast-channel` con el texto fijo de URL, carrito (verificación: `pnpm typecheck`)
- [x] 2.4 `turbo/apps/web` (cookie) y `turbo/apps/docs` (URL): provider, `init`, `add-broadcast-channel` y carrito en web (verificación: `pnpm check-types` en `project/usage/turbo`)

## 3. Pruebas de navegador

- [x] 3.1 `tests/broadcast.spec.ts` y `playwright.broadcast.config.ts` (carrito, hidratación, idioma por broadcast, modo URL, bfcache) y README del e2e (verificación: `npx playwright test -c playwright.broadcast.config.ts --repeat-each 3`)
- [x] 3.2 Pruebas existentes de pestañas al contrato nuevo (verificación: `playwright.i18n.config.ts` y `playwright.final.config.ts`)

## 4. Cierre

- [x] 4.1 `openspec validate f4-usage-broadcast`, `pnpm test` y `pnpm -C project/libs check`
