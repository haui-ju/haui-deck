## 1. Especificación

- [x] 1.1 Delta `i18n-package` de F4.86 (verificación: `openspec validate f4-i18n-system-clock`)

## 2. Librería

- [x] 2.1 `LocaleClock` con `Date.now()`, cota relativa, guarda de desbordamiento y validación de `tab` (verificación: `pnpm -C project/libs/packages/i18n test`; las pruebas nuevas fallan contra el código anterior)
- [x] 2.2 Id de pestaña perezoso y prueba de `renderToString` del provider de Next sin `crypto.randomUUID` (verificación: `pnpm -C project/libs/packages/i18n test`)
- [x] 2.3 `SaveQueue.isBusy/onIdle` y `wanted`/`target` sin caducar con un guardado en curso (verificación: `pnpm -C project/libs/packages/i18n test`)

## 3. Documento y cierre

- [x] 3.1 `docs/usage/i18n.usage.md`: contrato, limitación en `vite dev` y plantilla de `locale.map.ts`
- [x] 3.2 `openspec validate f4-i18n-system-clock` y `pnpm -C project/libs check`
