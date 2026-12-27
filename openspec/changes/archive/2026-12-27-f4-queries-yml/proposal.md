## Why

F4.24: `endpoint-core` reusa carpetas y `core.usage.md` define un `queries.yml` por carpeta del core como traza. `endpoint-index` solo escribe `index.yml` y `pending.yml`.

## What Changes

- `buildQueries(root)` y `dumpQueries` en `scan.mjs`; `index-endpoints.mjs` escribe un `queries.yml` en la carpeta padre de cada carpeta de endpoint del core (`*.get|post|put|patch|delete|head`), también con `--check`.
- Campos: `endpoint` (el path con los nombres reales: `{companyId}`), `service` (la primera carpeta del core), `core`, `invalidates` (solo si hay: los `invalidate.ts` que importa) y `usedBy` (arreglo vacío si no hay; archivos fuera de `core/` que usan sus hooks, options o invalidate).
- `endpoint-trace.md` menciona el `queries.yml`; los `queries.yml` de `usage/react` y `usage/nextjs` se regeneran con el script.

## Capabilities

### Modified Capabilities
- `endpoint-index`: salida por carpeta

## Impact

`suit/front/deck-front-endpoint-index/scripts/{scan,index-endpoints}.mjs`, `tests/front-rules/endpoint-index.test.mjs`, regla `endpoint-trace.md`, `project/usage/*/src/core/**/queries.yml`, `docs/ROADMAP.md` (F4.24).

## Out of scope

- `endpoint-find` sigue leyendo `index.yml` (el mismo script lo genera en la misma pasada); leer los `queries.yml` es una mejora posterior.
- Borrar `queries.yml` de carpetas que dejaron de tener endpoints.
- Test de que cada `core:` existe.
