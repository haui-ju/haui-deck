## 1. Especificación

- [x] 1.1 Fila F4.70 en `docs/ROADMAP.md` y este change (verificación: `openspec validate f4-i18n-arquitectura-carpetas`)

## 2. Reorganización

- [x] 2.1 Línea base: `pnpm -C project/libs/packages/i18n build` y copia de `dist/*.d.mts`
- [x] 2.2 `git mv` de piezas según la tabla de `design.md`; borrar `lib/i18n/__test__/node_modules/`
- [x] 2.3 Imports con alias (`@lib/...`, `@typings/*`) y `./` dentro de la pieza; alias `@typings` en `tsconfig.json` y `vitest.config.ts` (verificación: `tsc --noEmit`)
- [x] 2.3b `isPlainObject` sube de `lib/validation/` a `lib/isPlainObject.ts` (lo usan 3 grupos); imports `@lib/isPlainObject`; `lib/` queda en 10 (aviso, no fallo)
- [x] 2.4 Comparar `dist/*.d.mts` con la línea base, `exports` y entradas de tsdown sin cambios

## 3. Cierre

- [x] 3.1 Actualizar el árbol de `docs/usage/i18n.usage.md`
- [x] 3.2 `pnpm -C project/libs check` (i18n 499 pruebas), `pnpm test` y `openspec validate f4-i18n-arquitectura-carpetas`
