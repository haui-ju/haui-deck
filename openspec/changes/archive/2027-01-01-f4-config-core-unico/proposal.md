## Why

F4.44. En `project/usage/react/.haui-deck/config.yaml` la carpeta del core aparece dos veces: `paths.core` (lo escribe `/deck-core-init`) y `core:` en la raíz (lo escribe `/deck-front-endpoint init`). Son el mismo dato; dos fuentes pueden desfasarse.

## What Changes

- `/deck-front-endpoint init` deja de escribir `core:` en la raíz de `config.yaml`: la carpeta del core es `paths.core`. En un monorepo (hoy `core: null`) el alias/servicio sigue resolviéndose como ahora, pero sin clave duplicada.
- Las skills y scripts que leen `config.core` leen `paths.core`; si un proyecto viejo aún tiene `core:` en la raíz, se usa como respaldo y `init` lo elimina al reescribir (migración sin perder datos).
- Los `config.yaml` de `project/usage/*` se migran y la documentación (`SKILL.md`, referencias de `deck-front-endpoint`, README) deja de mencionar `core:` de raíz.

## Capabilities

### Modified Capabilities
- `endpoint-init` (y `endpoint-skill`/`core-usage` si describen la clave `core:`)

## Impact

`suit/front/deck-front-endpoint` (`scripts/init-services.mjs`, `scan.mjs`, `plan-folder.mjs`, `make-endpoint-doc.mjs`, SKILL y `references/`), `project/usage/*/.haui-deck/config.yaml`, pruebas de la skill, specs.
