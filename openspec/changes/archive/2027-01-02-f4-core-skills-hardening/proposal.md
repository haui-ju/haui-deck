## Why

F4.77. La fase de ruptura de las skills core y `deck-front-web` encontró escrituras fuera del repo (`workspace.apps` con `..`), guías sin `--app`, notas del catálogo que contradicen el estado real, un candado que marca como instalado lo que no se instaló, argumentos sin validar, skills que escriben sin rutas aprobadas y errores en texto plano.

## What Changes

- `workspace.apps.<n>` se valida como `paths.*` (relativa, dentro del repo, sin `..`).
- `deck-front-web`: la guía fija lleva `--app <nombre>` en un Turborepo y el tipo de app se comprueba antes que el paquete.
- Notas del catálogo condicionales (`unlessExists`, `unlessSkill`); `i18n.json` y `web.json` las usan.
- `add.mjs apply --no-install` deja `"installed": false` en el candado; valida el nombre de librería y `--manager`.
- `ensure-haui-deck.mjs set` rechaza caracteres de control, `packages.*` sin `workspace` y nunca aprueba; `--check` trata `design`/`product` ausentes como no configurados (aviso).
- `apply-tooling.mjs` y los dos `apply-rules.mjs` exigen rutas aprobadas (guía fija `/deck-core-init` y `/deck-core-init approve`).
- `apply-rules` con un archivo de solo lectura informa un error JSON con lo escrito y deja el manifiesto coherente.
- Errores en JSON (`{ "ok": false, "errors": [...] }`) en `ensure-haui-deck`, `apply-rules`, `apply-tooling`, `add` y `web`.

## Capabilities

### Modified Capabilities
- `config-yaml`, `core-add`, `deck-init`, `core-rules`, `front-rules`, `front-tooling`, `web-skill`

## Impact

`haui-config.mjs` (todas las copias), `suit/core/deck-core-add`, `suit/core/deck-core-init`, `suit/core/deck-core-rules`, `suit/front/deck-front-rules`, `suit/front/deck-front-tooling`, `suit/front/deck-front-web`, `project/libs/catalog/{i18n,web}.json`, `README.md`, `tests/`. Fuera de alcance: las skills `deck-front-i18n`, `deck-front-endpoint` y `deck-front-view-dictionary` (sus scripts), y el lock de `--no-install` como archivo aparte.
