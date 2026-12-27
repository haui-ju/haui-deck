## Why

El meta-review marcó que `deck-front-endpoint-index` mezcla dos trabajos: trazar y instalar un hook. El instalador es setup, igual que `endpoint-init`.

## What Changes

- `install-hook.mjs` y `assets/hooks/refresh-index.mjs` pasan de `endpoint-index` a `endpoint-init` (`/deck-front-endpoint-init hook`).
- `install-hook.mjs` trae su propio `resolveRoot` y avisa si `endpoint-index` no está instalada.
- `endpoint-index` pierde la fila `hook` y su `allowed-tools`.

## Capabilities

### Modified Capabilities
- `endpoint-index`: ya no instala el hook; el hook sigue regenerando al editar `core/`
- `endpoint-init`: instala el hook de refresco

## Impact

`suit/front/deck-front-endpoint-{index,init}`, `tests/front-rules/scenarios.test.mjs`, regla `endpoint-trace.md`, README, `core.usage.md`, ROADMAP F4.26.
