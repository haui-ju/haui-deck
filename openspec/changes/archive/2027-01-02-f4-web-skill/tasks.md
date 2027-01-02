## 1. Especificación

- [x] 1.1 Fila F4.73 en `docs/ROADMAP.md` y delta `web-skill` (verificación: `openspec validate f4-web-skill`)

## 2. Skill

- [x] 2.1 `suit/front/deck-front-web` (SKILL.md, `scripts/web.mjs`, plantillas `.tmpl`, copia idéntica de `haui-config.mjs`) (verificación: `node tests/front-web/web.test.mjs`)
- [x] 2.2 Pruebas en `tests/front-web` (Vite, Next, Turborepo, guía, sin `src/`, idempotencia, archivos editados, códigos de salida) y en `pnpm test` (verificación: `pnpm test`)

## 3. Catálogo, reglas y autoría

- [x] 3.1 `project/libs/catalog/web.json` y prueba de `plan web` (verificación: `node tests/core-add/add.test.mjs`)
- [x] 3.2 `architecture.md` y `web.md` (verificación: `node tests/front-rules/apply-rules.test.mjs`)
- [x] 3.3 Regla de autoría en `CLAUDE.md` y criterios J6 y J7 en la rúbrica; `README.md` (verificación: revisión con `deck-meta-review-skill`)

## 4. Cierre

- [x] 4.1 `openspec validate f4-web-skill`, `pnpm test` y `pnpm -C project/libs check`
