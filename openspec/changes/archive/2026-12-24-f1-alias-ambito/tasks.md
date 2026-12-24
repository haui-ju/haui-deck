## 1. Reglas

- [x] 1.1 `architecture.md`: 6 alias por ámbito, ejemplos, árbol de ejemplo con `__test__/` y `styles/` (F1.2). Verificar: lectura y que no queden `@/`.
- [x] 1.2 `code-quality.md`: pruebas en `__test__/` por carpeta y libs de piezas independientes. Verificar: coherencia con `tests-exist`.

## 2. Tooling

- [x] 2.1 `support.ts` resuelve los 6 alias; `tests-exist` usa `__test__/`; `apply-tooling` avisa de los alias que faltan (F1.13). Verificar: fixture con imports por alias, mapper y lib sin prueba.

## 3. Integración

- [x] 3.1 App de ejemplo: alias en tsconfig, vite y vitest; pruebas movidas a `__test__/`; `vitest run` sin recoger `e2e/`. Verificar: tsc, oxlint, prettier, vitest y Playwright en verde.
