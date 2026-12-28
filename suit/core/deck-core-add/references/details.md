# Detalle de deck-core-add

## Catálogo

El catálogo es el mini repo `project/libs/` del repositorio del deck, con un manifiesto `catalog/<nombre>.json` por librería de dos tipos:

- **Paquete** (`"kind": "package"`): se instala `@haui-ju/<lib>` desde GitHub Packages con versión exacta; el código vive en `packages/<lib>/`.
- **Copia**: archivos reales bajo `src/` que se copian al proyecto, con las versiones de su `package.json`.

La skill no lleva archivos de librerías: los trae de GitHub al momento (solo `project/libs`) o de una carpeta local con `--source`.

## Paquetes y `.npmrc`

`plan` devuelve `npmrc.missing`: las líneas que `apply --install` agrega al `.npmrc` del proyecto (el registro del scope y `//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}`, que lee la variable y nunca guarda un token). Si `npmrc.tokenSet` es `false`, el usuario debe exportar `GITHUB_TOKEN` (permiso `read:packages`) antes de instalar; nunca pidas ni escribas el valor del token.

`--install` escribe esas líneas y ejecuta `pnpm add --save-exact @haui-ju/<lib>@<versión>` (o su equivalente en yarn, bun o npm).

## Opciones

- `--source <carpeta | url | github:dueño/repo>` y `--ref <rama o tag>`: por defecto `github:haui-ju/haui-deck` en `main`. También se pueden fijar en `.haui-deck/config.yaml` (`catalog:` con `source` y `ref`); para un repositorio privado usa su URL SSH.
- Los destinos salen de `paths`: `src/lib/x` del catálogo va a `paths.lib`, `src/hooks` a `paths.hooks`, y así `components`, `core`, `views` y `store`; lo demás (`tests/…`) conserva su ruta. Para otra carpeta se edita el config, no hay opción.
- Lo copiado se registra en `.haui-deck/libs.lock.json` (hash por archivo) para no pisar ediciones.
