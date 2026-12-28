## 1. Librería y estándar (F4.36)

- [x] 1.1 `useT` y `getT` con `scope?: P | null` (por defecto `''`), `ScopeMessages<''>` sin raíz registrada, pruebas — verificar con `pnpm -C project/libs check`
- [x] 1.2 Changeset de F4.35, `i18n.md`, `i18n.usage.md`, reglas en `usage` — verificar con `pnpm test`
- [x] 1.3 `usage/react` y `usage/nextjs` sin `useT('')` — criterio de salida: typecheck de ambos y `useT()` con clave completa que no compila

## 2. Cierre

- [x] 2.1 `pnpm test` en verde; ROADMAP F4.36 ✅; archivar el change
