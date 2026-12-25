## 1. Reglas

- [x] 1.1 `architecture.md` (§ `views/`, árbol de ejemplo) e `i18n.md` con vistas anidadas hasta 4 niveles (F1.2, F2.10). Verificar: lectura.

## 2. Test de arquitectura

- [x] 2.1 `viewChain` y `viewOf` en `support.ts`; `app-components` cuenta vistas reales; `views-nesting`; `i18n-scope` con vistas anidadas (F1.13). Verificar: fixture con dominio de 2 vistas, 4 niveles válidos y 5.º nivel e i18n en carpeta de dominio inválidos.
- [x] 2.2 `.prettierignore` con `tests/architecture/`. Verificar: la app de ejemplo se actualiza sin `skipped`.

## 3. Integración

- [x] 3.1 App de ejemplo con el tooling actualizado. Verificar: tsc, oxlint, prettier, vitest y Playwright en verde.
