## Why

F4.24 dejó `index.yml` y `pending.yml` junto a los `queries.yml` para no romper `endpoint-find`. `core.usage.md` define la traza solo con `queries.yml` por carpeta, y las skills existentes debían quedar reemplazadas por ese diseño.

## What Changes

- `index-endpoints.mjs` escribe solo los `queries.yml`; deja de escribir `index.yml` y `pending.yml` (y `scan.mjs` pierde `buildIndex`, `dumpIndex`, `dumpPending` y `parseIndex`).
- `endpoint-find.mjs` lee los `queries.yml` del core y los nombres de los `.md` de `docs/endpoints`; `--pending` (en el core sin doc) y `--uncovered` (doc sin core) se calculan al vuelo.
- Reglas y docs: `endpoint-trace.md`, `SKILL.md` de `endpoint-index` y `endpoint-doc`, `core.usage.md`.
- Los tests de `endpoint-index` y de escenarios cambian a la API nueva.

## Capabilities

### Modified Capabilities
- `endpoint-index`: sin `index.yml` ni `pending.yml`; consulta desde `queries.yml`

## Impact

`suit/front/deck-front-endpoint-index/scripts/{scan,index-endpoints,endpoint-find}.mjs`, `tests/front-rules/{endpoint-index,scenarios}.test.mjs`, regla `endpoint-trace.md`, `docs/usage/core.usage.md`, copias en `.claude/skills/`.

## Out of scope

- Mover el instalador del hook (`install-hook.mjs`) a otra skill: pendiente de decidir.
- Borrar `index.yml`/`pending.yml` ya generados en proyectos existentes.
