## 1. Librería (F4.35)

- [x] 1.1 `lib/scopedTranslator/` (`t` y `t.rich` con prefijo) y pruebas — verificar con `pnpm -C project/libs test i18n`
- [x] 1.2 Tipos `ScopeName` y `ScopeMessages`, `useT(ámbito)` y `getT(config, ámbito)` con sobrecargas, pruebas de tipos — verificar con `pnpm -C project/libs check`
- [x] 1.3 Changeset minor de `@haui-ju/i18n`

## 2. Estándar, docs y usage (F4.35)

- [x] 2.1 `i18n.md` y `i18n.usage.md`, reinstalar reglas en `usage/react` y `usage/nextjs` — verificar con `pnpm test`
- [x] 2.2 Una vista de `usage/react` y una de `usage/nextjs` con `useT('ámbito')`/`getT(config, 'ámbito')` — criterio de salida: `typecheck` de ambas y ámbito inexistente que no compila

## 3. Cierre

- [x] 3.1 `pnpm test` en verde; ROADMAP F4.35 ✅; archivar el change
