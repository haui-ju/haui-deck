## Why

F4.12 y F4.13: las librerías del catálogo eran plantillas `.tmpl` que solo se probaban copiándolas a una app de ejemplo y devolviendo a mano lo formateado. Un mini repo real (`project/libs`) las prueba donde viven, y lo que `/deck-core-add` copia ya está verificado. La app y el backend de la validación del MVP1 salen de `project/pruebas` (no versionado) a mini repos versionados.

## What Changes

- **BREAKING**: `suit/libs/<nombre>/{lib.json,files/}` desaparece; las librerías son archivos reales en `project/libs/src/` con su `package.json`, tsconfig, lint, formato y vitest, y un manifiesto `project/libs/catalog/<nombre>.json` (lista de rutas y nombres de dependencias; la versión sale del `package.json`).
- `add.mjs` lee el nuevo manifiesto, asigna destinos por carpeta (`src/lib` → `paths.lib`, `src/hooks` → `paths.hooks`…) y trae por git solo `project/libs`.
- `project/pruebas/mvp1/app` → `project/react`; `backend` → `project/backend`; el informe → `docs/playwright-mvp1.md`. `project/example` queda como espacio ignorado por git.

## Capabilities

### Modified Capabilities
- `core-add`

## Impact

`suit/libs/` (borrado), `project/libs/` (nuevo), `suit/core/deck-core-add`, `tests/core-add`, `tests/config`, README/CLAUDE/SOLUTIONS/ROADMAP/avances.
