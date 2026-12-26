## Why

F4.14: instalar un paquete versionado es más sostenible que copiar código a cada proyecto: una sola fuente, actualización con un cambio de versión exacta y pruebas una sola vez en el repo del deck. Se pilota con `arrow`, que no depende de la estructura del proyecto.

## What Changes

- `project/libs` pasa a workspace pnpm; `arrow` es el paquete `@haui-ju/arrow` (`packages/arrow`, compilado con tsdown, versión exacta de `apache-arrow`, `publishConfig` de GitHub Packages) con changesets y el workflow `publish-libs`.
- El manifiesto `catalog/<lib>.json` admite `"kind": "package"`; la versión sale del `package.json` del paquete.
- `/deck-core-add` para un paquete: muestra versión y líneas faltantes del `.npmrc`, con `--install` las escribe (usa `${GITHUB_TOKEN}`, nunca un token) y ejecuta el gestor con versión exacta; no exige rutas aprobadas.
- `project/react` y `project/backend` pasan a `project/usage/react-app` y `project/usage/backend`; `project/libs/src/lib/arrow` desaparece.

## Capabilities

### Modified Capabilities
- `core-add`

## Impact

`suit/core/deck-core-add`, `project/libs`, `project/usage`, `.github/workflows`, `tests/core-add`, docs.
