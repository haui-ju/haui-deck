## 1. Especificación

- [x] 1.1 Fila F4.74 en `docs/ROADMAP.md` y deltas de `i18n-package` y `front-i18n`

## 2. Librería @haui-ju/i18n 3.0.0

- [x] 2.1 Opción `broadcast` con tipo estructural y `lib/sync/localeBroadcast` (reemplaza `localeChannel`) en `I18n` y `NextSync`; validación y JSDoc (verificación: `pnpm -C project/libs test i18n`)
- [x] 2.2 Pruebas con red de pestañas de mentira (`__test__/fakeBroadcast.ts`), prueba con la clase real y pruebas de tipos con `tsc` (con y sin `Channels`/`Namespaces`, y fixtures negativos)
- [x] 2.3 Changeset `major`, `docs/usage/i18n.usage.md` y regla `i18n.md`

## 3. Skill deck-front-i18n

- [x] 3.1 `init` crea `I18nAppProvider` (React y Next) y sus pasos usan `@providers/*`
- [x] 3.2 `add-broadcast-channel` con los textos fijos en el script, SKILL.md y `argument-hint`
- [x] 3.3 Pruebas en `tests/front-rules/i18n.test.mjs` (cada rama, Turborepo)

## 4. Cierre

- [x] 4.1 `pnpm -C project/libs check`, `pnpm test` y `openspec validate f4-i18n-broadcast`
