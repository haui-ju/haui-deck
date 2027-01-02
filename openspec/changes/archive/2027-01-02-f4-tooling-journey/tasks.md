## 1. Especificación

- [x] 1.1 Delta `tooling-journey` y filas F4.88 en `docs/ROADMAP.md` (verificación: `openspec validate f4-tooling-journey`)

## 2. Tests de arquitectura y plantillas

- [x] 2.1 Alias del deck, cabecera `// Generado por`, excepciones de `one-main-symbol` y de consumidor, capa `app` de Next (verificación: `node tests/front-tooling/tooling.test.mjs`)
- [x] 2.2 Plantillas compilan con `strict` + `noUncheckedIndexedAccess` + `noImplicitAny` (verificación: la misma prueba compila las plantillas con el `typescript` del repo)

## 3. Tooling y guías

- [x] 3.1 Aviso de Turborepo con `--app` y `missingByApp`; aviso de `.oxlintrc.json` existente (verificación: `node tests/front-tooling/tooling.test.mjs`)
- [x] 3.2 Alias unificados y solution-style en tooling, `deck-front-web`, `web.md` y `architecture.md` (verificación: `node tests/front-tooling/tooling.test.mjs` y `node tests/front-web/web.test.mjs`)
- [x] 3.3 Mensaje de aprobación en todas las copias de `haui-config.mjs` (verificación: `node tests/config/yaml.test.mjs`, `node tests/core-rules/apply-rules.test.mjs` y `node tests/front-rules/apply-rules.test.mjs`)

## 4. Catálogo y documentación

- [x] 4.1 `{app}` en las notas de `deck-core-add`, `catalog/i18n.json` y `catalog/web.json` (verificación: `node tests/turborepo/skills.test.mjs`)
- [x] 4.2 README, doc de broadcast (`cartState` con un solo símbolo, implementado) y `web.md` (verificación: `node tests/front-tooling/tooling.test.mjs`)

## 5. Cierre

- [x] 5.1 `openspec validate f4-tooling-journey` y las pruebas de los archivos tocados sin `not ok`
