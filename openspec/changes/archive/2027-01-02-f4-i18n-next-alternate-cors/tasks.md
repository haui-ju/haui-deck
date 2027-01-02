## 1. Biblioteca

- [x] 1.1 `NextSync`: idioma al que va la página (`wanted`) para los mensajes y `reconcile`; `createNextInstance` pasa el idioma a `onChoose` (verificación: `pnpm -C project/libs/packages/i18n test`)
- [x] 1.2 Pruebas que fallaban antes: ráfaga alternada con repintado, elección como destino y `reconcile` en tránsito (verificación: `pnpm -C project/libs/packages/i18n test NextSync`)

## 2. Backend de pruebas y e2e

- [x] 2.1 CORS del backend admite `http://localhost:5291` (verificación: preflight con `curl`)
- [x] 2.2 Caso e2e de ráfaga alternada con dos pestañas en `tests/broadcast.spec.ts` (verificación: `--repeat-each 20` en nextjs, turbo-web y react)
