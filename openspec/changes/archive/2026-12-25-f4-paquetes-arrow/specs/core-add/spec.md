## MODIFIED Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías en el workspace `project/libs/` con un manifiesto `catalog/<nombre>.json` por librería, de tipo copia (archivos reales bajo `src/`, con `dependencies`/`devDependencies` como nombres de paquete cuya versión sale de su `package.json`, `files`, `requires`, `needs`, `notes`) o de tipo paquete (`"kind": "package"` con el nombre del paquete de `packages/<nombre>/`, cuya versión sale de su `package.json`), y `deck-core-add list` SHALL mostrarlas con su descripción.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre el catálogo
- **THEN** muestra `api`, `arrow` e `i18n` con su descripción

### Requirement: Destinos desde las rutas aprobadas
`plan` y `apply` de una librería de copia SHALL exigir las rutas aprobadas de `.haui-deck/config.yaml` y SHALL resolver cada destino por su carpeta: `src/lib/…` en `paths.lib`, `src/hooks/…` en `paths.hooks`, y así `components`, `core`, `views` y `store`; otra carpeta de `src` va bajo `paths.src` y lo que no está en `src` conserva su ruta; `list` y las librerías de tipo paquete SHALL funcionar sin las rutas aprobadas. No SHALL existir una opción `--src`.

#### Scenario: Rutas sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `plan x` o `apply x` de una librería de copia
- **THEN** termina con error que pide aprobar las rutas y no crea archivos

#### Scenario: Carpeta de libs distinta
- **WHEN** `paths.lib` es `app/libs` y una librería incluye `src/lib/x/a.ts`
- **THEN** se copia a `app/libs/x/a.ts`

#### Scenario: Sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** `plan` de una librería de copia falla pidiendo `/deck-core-init`

## ADDED Requirements

### Requirement: Librerías como paquete
Para una librería de tipo paquete, `plan` SHALL informar el paquete, su versión exacta, el registro, las líneas que faltan en el `.npmrc` del proyecto (el registro del scope y `_authToken=${GITHUB_TOKEN}`) y si `GITHUB_TOKEN` está definido, sin leer ni mostrar su valor; `apply` SHALL negarse sin `--install` o `--no-install`; con `--install` SHALL agregar solo las líneas faltantes del `.npmrc` y ejecutar el gestor con versión exacta (`--save-exact` en pnpm y npm, `--exact` en yarn y bun); con `--no-install` no SHALL tocar el `.npmrc` y SHALL dejar el paquete en `pendingDependencies`. Un paquete ya declarado con la misma versión no SHALL volver a pedirse; con otra, SHALL proponerse. Un manifiesto cuyo `package` no coincide con `packages/<nombre>/package.json` MUST rechazarse.

#### Scenario: Plan de un paquete
- **WHEN** el proyecto no tiene `.npmrc` y se ejecuta `plan arrow`
- **THEN** informa `@haui-ju/arrow` en su versión exacta, las dos líneas faltantes del `.npmrc` y no pide rutas aprobadas

#### Scenario: Instalación con versión exacta
- **WHEN** se ejecuta `apply arrow --install` con pnpm
- **THEN** ejecuta `pnpm add --save-exact @haui-ju/arrow@<versión>` y el `.npmrc` queda con el registro y `${GITHUB_TOKEN}`

#### Scenario: Repetir
- **WHEN** se repite `apply --install`
- **THEN** no vuelve a escribir líneas del `.npmrc`

#### Scenario: Paquete inconsistente
- **WHEN** el manifiesto dice `@haui-ju/otro` y `packages/p/package.json` se llama `@haui-ju/p`
- **THEN** el comando falla indicando ambos nombres
