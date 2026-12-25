## Why

F4.2: la librería `arrow` de rupert (filas ↔ buffer Arrow IPC) debe poder moverse a cualquier proyecto con `/deck-core-add arrow`, ya como clase estática con el estándar del deck.

## What Changes

- Nueva librería `suit/libs/arrow/` (`lib.json`, `Arrow` estática, tipos y 6 pruebas) con `apache-arrow` como dependencia.
- Los campos ausentes se rellenan con `null` (antes `undefined` volvía `NaN` en columnas numéricas).

## Capabilities

### Modified Capabilities
- `core-add`: el catálogo incluye `arrow`.

## Impact

`suit/libs/arrow/`, `tests/core-add/add.test.mjs`, `docs/ROADMAP.md` (F4.2), `docs/avances.md`.
