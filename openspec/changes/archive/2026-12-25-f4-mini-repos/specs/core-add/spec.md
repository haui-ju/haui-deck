## MODIFIED Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías como archivos reales en el mini repo `project/libs/` (bajo `src/`, con su `package.json`) y un manifiesto `project/libs/catalog/<nombre>.json` (versión, descripción, `dependencies`/`devDependencies` como nombres de paquete, `files` como rutas dentro del mini repo, `requires`, `needs`, `notes`), y `deck-core-add list` SHALL mostrarlas con su descripción.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre el catálogo
- **THEN** muestra `api`, `arrow` e `i18n` con su descripción

### Requirement: Manifiesto válido
El sistema MUST rechazar un manifiesto con archivos que no existen, rutas absolutas o con `..`, o dependencias que no sean una lista de nombres presentes en el `package.json` del catálogo, con un mensaje que indique el problema; una librería inexistente SHALL listar las disponibles.

#### Scenario: Destino fuera del proyecto
- **WHEN** un archivo es `../fuera.ts`
- **THEN** el comando falla con «ruta inválida»

#### Scenario: Dependencia sin versión
- **WHEN** el manifiesto lista `zzz` y el `package.json` del catálogo no la tiene
- **THEN** el comando falla con «zzz no está en el package.json»

### Requirement: Catálogo traído bajo demanda
El catálogo SHALL traerse de un repositorio git con clon parcial de solo `project/libs` (por defecto `github:haui-ju/haui-deck` en `main`, configurable con `--source`, `--ref` o `catalog` en el config), o de una carpeta local, y SHALL limpiar la carpeta temporal; si no puede traerlo SHALL indicar el repositorio y sugerir `--source` local.

#### Scenario: Repositorio git
- **WHEN** `--source` es una URL git con `project/libs/src/lib/x/a.ts` y su manifiesto
- **THEN** `apply x` copia sus archivos y no deja carpetas temporales

#### Scenario: Repositorio inalcanzable
- **WHEN** la URL no existe
- **THEN** el error nombra la URL y la rama y sugiere `--source <carpeta local>`

### Requirement: Destinos desde las rutas aprobadas
`plan` y `apply` SHALL exigir las rutas aprobadas de `.haui-deck/config.yaml` y SHALL resolver cada destino por su carpeta: `src/lib/…` en `paths.lib`, `src/hooks/…` en `paths.hooks`, y así `components`, `core`, `views` y `store`; otra carpeta de `src` va bajo `paths.src` y lo que no está en `src` conserva su ruta; `list` SHALL funcionar sin las rutas aprobadas. No SHALL existir una opción `--src`.

#### Scenario: Rutas sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `plan x` o `apply x`
- **THEN** termina con error que pide aprobar las rutas y no crea archivos

#### Scenario: Carpeta de libs distinta
- **WHEN** `paths.lib` es `app/libs` y una librería incluye `src/lib/x/a.ts`
- **THEN** se copia a `app/libs/x/a.ts`

#### Scenario: Sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** `plan` falla pidiendo `/deck-core-init`

## ADDED Requirements

### Requirement: Librerías probadas en su mini repo
Todo archivo del catálogo SHALL pasar tipos, lint, formato y pruebas en `project/libs` (`pnpm check`), y `tests/architecture/support.ts` de ese mini repo SHALL ser copia de la plantilla de `deck-front-tooling`.

#### Scenario: Manifiestos reales válidos
- **WHEN** se ejecuta `plan` de cada librería real
- **THEN** ninguna falla por archivos o dependencias inexistentes

#### Scenario: support.ts desfasado
- **WHEN** `project/libs/tests/architecture/support.ts` difiere de la plantilla de tooling
- **THEN** `tests/core-add/add.test.mjs` falla
