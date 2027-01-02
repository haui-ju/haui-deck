## 1. Config y validación

- [x] 1.1 `resolveApp` valida `workspace.apps.<n>` y `requireApproved` (copias idénticas de `haui-config.mjs`) (verificación: `node tests/config/yaml.test.mjs`)
- [x] 1.2 `add.mjs`: nombre de librería, `--manager`, candado `installed: false`, notas condicionales, errores JSON; `catalog/i18n.json` y `catalog/web.json` (verificación: `node tests/core-add/add.test.mjs`)
- [x] 1.3 `ensure-haui-deck.mjs`: `set` seguro, `--check` con claves ausentes, errores JSON (verificación: `node tests/deck-core-init/ensure-haui-deck.test.mjs`)

## 2. Skills que escriben

- [x] 2.1 `apply-tooling.mjs` y los dos `apply-rules.mjs` exigen rutas aprobadas; error de escritura con manifiesto coherente; SKILL.md y README (verificación: `node tests/core-rules/apply-rules.test.mjs` y `node tests/front-rules/apply-rules.test.mjs`)
- [x] 2.2 `web.mjs`: guía con `--app`, tipo antes que paquete, errores JSON (verificación: `node tests/front-web/web.test.mjs`)

## 3. Cierre

- [x] 3.1 `openspec validate f4-core-skills-hardening` y pruebas de `tests/config`, `tests/turborepo` (verificación: `node tests/turborepo/skills.test.mjs`)
