# Detalle de deck-core-add

## Catálogo

El catálogo es el mini repo `project/libs/` del repositorio del deck, con un manifiesto `catalog/<nombre>.json` por librería de dos tipos:

- **Paquete** (`"kind": "package"`): se instala `@haui-ju/<lib>` desde GitHub Packages con versión exacta; el código vive en `packages/<lib>/`.
- **Copia**: archivos reales bajo `src/` que se copian al proyecto, con las versiones de su `package.json`.

La skill no lleva archivos de librerías: los trae de GitHub al momento (solo `project/libs`) o de una carpeta local con `--source`.

## Paquetes y `.npmrc`

`plan` devuelve `npmrc.missing`: las líneas que `apply --install` agrega al `.npmrc` del proyecto (el registro del scope y `//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}`, que lee la variable y nunca guarda un token). `tokenSet` es `true` si `GITHUB_TOKEN` existe o si el `.npmrc` del proyecto o `~/.npmrc` ya traen un `_authToken` de ese registro (solo se mira que exista; el valor no se lee ni se muestra); en ese caso `npmrc.missing` no incluye la línea `${GITHUB_TOKEN}` (con la variable sin definir, pnpm avisa en cada comando). Si es `false`, el usuario debe exportar `GITHUB_TOKEN` (permiso `read:packages`) antes de instalar; nunca pidas ni escribas el valor del token.

Los `peerDependencies` no opcionales del paquete que la app no declara salen en `peers` del plan; `apply --install` los instala con la versión que declara el paquete (`--no-install` los deja en `pendingDependencies`).

`--install` escribe esas líneas y ejecuta `pnpm add --save-exact @haui-ju/<lib>@<versión>` (o su equivalente en yarn, bun o npm).

## Opciones

- `--source <carpeta | url | github:dueño/repo>` y `--ref <rama o tag>`: por defecto `github:haui-ju/haui-deck` en `main`. También se pueden fijar en `.haui-deck/config.yaml` (`catalog:` con `source` y `ref`); para un repositorio privado usa su URL SSH.
- Los destinos salen de `paths`: `src/lib/x` del catálogo va a `paths.lib`, `src/hooks` a `paths.hooks`, y así `components`, `core`, `views` y `store`; lo demás (`tests/…`) conserva su ruta. Para otra carpeta se edita el config, no hay opción.
- Lo copiado se registra en `.haui-deck/libs.lock.json` (hash por archivo) para no pisar ediciones. Con `--no-install` y dependencias pendientes la entrada lleva `"installed": false` (se limpia al instalar).
- Una nota del manifiesto puede ser un texto o `{ "text", "unlessExists": "<ruta relativa a la app>", "unlessSkill": "<skill>" }`: `plan` y `apply` ocultan la que ya no aplica (la ruta existe, o la skill está en `.claude/skills/` del proyecto, de la app o de `~/.claude/skills/`). El texto de una nota puede llevar `{app}`: se escribe ` --app <nombre>` cuando hay una app resuelta en un Turborepo y nada en los demás casos (para los comandos que la nota manda ejecutar).
- El nombre de la librería debe cumplir `^[a-z][a-z0-9-]*$` y `--manager` ser `pnpm`, `yarn`, `bun` o `npm`; los errores salen como JSON `{ "ok": false, "errors": [...] }`.

## Turborepo

Con `workspace` en el config, `plan` y `apply` trabajan sobre **una app**: `--app <nombre>` o la carpeta donde se ejecuta (sin ninguna, el script falla listando las apps).

- Las dependencias se instalan con el directorio de la app (`pnpm add …` dentro de `apps/<app>`, que en un workspace equivale a `--filter <app>`); `npmrc`, el gestor (lockfile) y `.haui-deck/libs.lock.json` son de la raíz. El candado guarda cada librería por app (`<app>:<lib>`).
- Los archivos de copia van a `<app>/src/lib`, `src/hooks`, `src/components`, `src/views` y `src/store` (las carpetas estándar de la app); los de `core` van a `packages.core/src` (requiere `packages.approved: true`; si falta `packages.core`, el script imprime `{ missing, suggestion }`). El código siempre va en `src/`: si la app tiene `app/` en su raíz y no `src/`, el script se niega (en una app normal y en una de Turborepo, para `plan` y `apply`) y explica el paso (mover `app/` a `src/app/` y ajustar los alias del `tsconfig`); no mueve archivos.
- `needs` (p. ej. los tests de `/deck-front-tooling`) se comprueba en la app.
- La salida incluye `app`.
