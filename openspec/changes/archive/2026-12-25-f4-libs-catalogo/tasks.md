## 1. Catálogo y skill

- [x] 1.1 `suit/libs/api` (con su prueba) y `suit/libs/i18n` con sus `lib.json` (F4.6). Verificar: `deck-core-add list` y `plan` sobre ambos.
- [x] 1.2 `deck-core-add`: `list`, `plan`, `apply --install|--no-install`, lock, `requires`, validación, origen git o local (F4.6). Verificar: `tests/core-add/add.test.mjs` (15 pruebas, con un repositorio git de verdad).
- [x] 1.3 Probar con `pnpm` real en un proyecto vacío. Verificar: instala `zustand`, `react` y `react-dom` y copia los 7 archivos de i18n.

## 2. Migración de las skills

- [x] 2.1 `deck-front-core-make` pide `/deck-core-add api`; `deck-front-i18n install` solo genera `locales.ts` y reporta `missingLib`. Verificar: `tests/front-rules/i18n.test.mjs`.
- [x] 2.2 App de ejemplo con `deck-core-add`: los archivos de `api` e `i18n` coinciden con el catálogo y el lock los adopta. Verificar: tsc, prettier y vitest en verde.

## 3. Documentación

- [x] 3.1 `docs/avances.md`, `ROADMAP.md`, `SOLUTIONS.md`, `README.md` y `CLAUDE.md` con el catálogo. Verificar: `tests/docs/avances.test.mjs`.
