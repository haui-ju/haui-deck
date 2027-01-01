## Why

F4.52. Fer usa Turborepo con un estándar único para todas las apps y una sola config del deck en la raíz. En un monorepo las piezas compartidas viven en `packages/` (hoy solo `core`) y las apps (`apps/web`, `apps/comercial`) importan de ahí como paquetes del workspace (`@repo/core`). El bloque `paths` de una app normal no describe eso.

## What Changes

- **Turborepo** (`turbo.json` en la raíz): `/deck-core-init` escribe `workspace: { tool: turborepo, apps: { <nombre>: apps/<nombre> } }` (apps = carpetas de `apps/*` con `next` o con `react` + `vite` en su `package.json`; las demás se omiten con aviso) y `packages: { approved: false, core: packages/core }` en lugar de `paths`. Solo se soporta Turborepo.
- **`docs.endpoints`** reemplaza a `paths.endpointDocs` en todos los proyectos (relativo a la raíz); `init` migra el valor viejo conservando los comentarios.
- **`haui-config.mjs`** (y sus copias): `resolveApp(root, { cwd, app })` (app por `--app` o por el directorio actual; error que lista las apps si no se puede decidir), `requirePath(root, key, { app })` (ruta resuelta de `paths` en una app normal o de `packages` en Turborepo; si la clave no existe lanza un error con `missing` y la ruta sugerida) y `endpointDocs(root)`.
- **`ensure-haui-deck.mjs set <clave> <ruta>`**: guarda una ruta que el usuario confirmó (`packages.core`, `paths.core`…) conservando comentarios. Las skills a las que les falte una ruta la preguntan al usuario y usan este comando.
- Las skills todavía no usan `resolveApp`/`requirePath` (eso es F4.53); este change deja la config, la detección, la migración y los helpers con pruebas.

## Capabilities

### Modified Capabilities
- `deck-init`, `config-yaml`

## Impact

`suit/core/deck-core-init/scripts/{ensure-haui-deck.mjs,haui-config.mjs}` y las copias idénticas de `haui-config.mjs` (el test de sincronía las verifica), `SKILL.md` de `deck-core-init`, `tests/deck-core-init`, `tests/config`, specs.
