## 1. Reglas

- [x] 1.1 `architecture.md`: layout con `src/hooks/`, capa `hooks`, sección «Ámbito» (regla única, anatomía, escalera, árbol de ejemplo, límite de 10), vistas sin reglas sueltas de ≥2 consumidores y con `lib/` en vez de `utils/` (F1.2). Verificar: lectura de `architecture.md`.
- [x] 1.2 `state-and-data.md` (reset de todo store no global) y `code-quality.md` §5 (ámbito de las libs). Verificar: sin reglas contradictorias.

## 2. Test de arquitectura

- [x] 2.1 Capa `hooks` en `support.ts` (F1.13). Verificar: imports permitidos y rechazados.
- [x] 2.2 Pruebas `folder-size`, `block-rules` y `scope-placement` (F1.13). Verificar: fixture con casos buenos y malos.

## 3. Integración

- [x] 3.1 Reinstalar en `project/pruebas/mvp1/app`, mover `useUsersView` y el store a su sección, agregar un bloque de ejemplo y repetir lint, prettier, arquitectura y Playwright. Verificar: todo en verde.
