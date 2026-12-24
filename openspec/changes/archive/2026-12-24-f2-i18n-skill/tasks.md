## 1. Librería y hook

- [x] 1.1 Plantillas `lib/i18n` (clase `I18n`, tipos) y `hooks/useT` con tipado de claves, variables y selección (F2.12). Verificar: `tsc` con `@ts-expect-error` en la prueba y `vitest` en la app de ejemplo.

## 2. Skill

- [x] 2.1 `scripts/i18n.mjs`: validación previa, `install`, `status`, `apply` con lock incremental (F2.11). Verificar: `tests/front-rules/i18n.test.mjs` (13 pruebas).
- [x] 2.2 `SKILL.md` con el flujo (validar → instalar → sincronizar → conflictos). Verificar: lectura.

## 3. Integración

- [x] 3.1 App de ejemplo con `libs.i18n` (es/en), diccionarios por ámbito, `useT` en los componentes y cambio de idioma. Verificar: tsc, oxlint, prettier, vitest y Playwright (11/11) en verde.
