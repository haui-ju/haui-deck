## 1. Especificación

- [x] 1.1 Delta `web-package` de F4.85 (verificación: `openspec validate f4-web-system-clock`)

## 2. Librería

- [x] 2.1 Hora física `Date.now()` y cota relativa a la mayor hora aceptada (`lib/clock`) (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.2 Reinicio versionado aplicado con el `initial` local, sin validar (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.3 Tope de 64 caracteres para `tab` (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.4 Id de pestaña perezoso (`getTabId`) (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.5 Pruebas de regresión que fallan contra el código anterior (verificación: `Broadcast.round3.test.ts` y `lib/clock/__test__/clock.test.ts`)

## 3. Documento y cierre

- [x] 3.1 `docs/usage/web/broadcast-channel.usage.md` con el contrato y los riesgos aceptados
- [x] 3.2 `openspec validate f4-web-system-clock` y `pnpm -C project/libs check`
