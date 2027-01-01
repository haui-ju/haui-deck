## Why

F4.53. Con la config de Turborepo (F4.52) las skills deben trabajar sobre la app resuelta (`--app` o el directorio actual) y escribir lo compartido en `packages`. Hoy asumen una sola app con `paths`.

## What Changes

- `/deck-front-endpoint`: `core` escribe en `packages.core` en Turborepo (en `paths.core` en una app normal); el código que usa las vistas importa `@repo/core/…` (el paquete del workspace) en Turborepo y `@core/…` en una app normal; `index` y el hook `refresh-index` trazan las vistas de todas las apps (`apps/*/src/views`); `doc` usa `docs.endpoints` de la raíz.
- `/deck-front-rules` y `/deck-core-rules`: en Turborepo los `paths:` de las reglas se escriben con el prefijo de las apps (`apps/*/src/**`) y de `packages/core/**` donde aplique.
- Hooks `domain-first`: funcionan con rutas de cualquier app.
- `/deck-core-add`: en Turborepo instala el paquete en la app resuelta (`pnpm add --filter <app>` o con `cwd` en la app); las librerías de copia escriben en las rutas de esa app.
- `/deck-front-domain-doc`, `/deck-front-view-dictionary`, `/deck-front-tooling`: operan sobre la app resuelta (tooling instala los tests de arquitectura en cada app).
- Ruta que falta (`MissingPathError`): cada skill imprime `{ missing, suggestion }`; su `SKILL.md` indica preguntar al usuario y guardar con `ensure-haui-deck.mjs set`.
- `packages/core` se crea como paquete `@repo/core` (con `package.json` mínimo y `exports`) la primera vez que `core` escribe en él, si no existe, y la app que lo usa lo declara como dependencia `workspace:*` (se pide aprobación antes de editar `package.json`).

## Capabilities

### Modified Capabilities
- `endpoint-core`, `endpoint-index`, `endpoint-doc`, `front-rules`, `core-rules`, `core-add`, `domain-doc`, `view-dictionary`, `front-tooling`

## Impact

`suit/core/deck-core-add`, `suit/core/deck-core-rules`, `suit/core/deck-core-init/assets/hooks` (domain-first), `suit/front/{deck-front-endpoint,deck-front-rules,deck-front-domain-doc,deck-front-view-dictionary,deck-front-tooling}` y sus pruebas. No toca `deck-front-i18n` (F4.54).
