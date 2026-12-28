## 1. Skill y script (F4.33)

- [x] 1.1 `i18n.mjs`: comando `init` (plantillas y validación movidas desde `init.mjs`, antes de validar el config) y mensaje de «sin config.ts» con `/deck-front-i18n init` — verificar con `node tests/front-rules/i18n.test.mjs`
- [x] 1.2 Borrar `suit/front/deck-front-i18n-init/`; pruebas de `init` sobre `i18n.mjs` y `tests/config/yaml.test.mjs` sin esa copia — verificar con `pnpm test`
- [x] 1.3 `SKILL.md`: `argument-hint: "[init | sync]"`, paso `init`, sin `generate` como argumento — verificar con `/deck-meta-review-skill`

## 2. Docs e instalación (F4.33)

- [x] 2.1 README (una fila), `docs/usage/i18n.usage.md`, regla `i18n.md` si nombra la skill de `init` — verificar con `pnpm test`
- [x] 2.2 Reinstalar `deck-front-i18n` y `deck-front-rules`, quitar `deck-front-i18n-init` de la raíz y de `usage/react` — criterio de salida: `/deck-front-i18n init` y `sync` en un proyecto limpio

## 3. Cierre

- [x] 3.1 `pnpm test` en verde; ROADMAP F4.33 ✅; archivar el change (sincroniza el spec)
