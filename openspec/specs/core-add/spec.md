# core-add Specification

## Purpose

Mover una librería del catálogo del deck a un proyecto: proponer las dependencias que faltan, instalarlas con aprobación y copiar los archivos sin pisar ediciones (F4.6).

## Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías como archivos reales en el mini repo `project/libs/` (bajo `src/`, con su `package.json`) y un manifiesto `project/libs/catalog/<nombre>.json` (versión, descripción, `dependencies`/`devDependencies` como nombres de paquete, `files` como rutas dentro del mini repo, `requires`, `needs`, `notes`), y `deck-core-add list` SHALL mostrarlas con su descripción.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre el catálogo
- **THEN** muestra `api`, `arrow` e `i18n` con su descripción

### Requirement: Plan sin escribir
`plan <lib>` SHALL informar los archivos de destino con su estado (`new`, `same`, `update`, `edited`, `exists`), las dependencias que faltan según `package.json`, los archivos de otras skills que se necesitan, las notas y el gestor detectado, sin escribir nada.

#### Scenario: Librería con dependencias
- **WHEN** `package.json` no declara `zustand` ni `react-dom`
- **THEN** `plan i18n` los lista con su versión y no crea archivos

### Requirement: Aprobación antes de instalar
`apply` SHALL negarse, sin escribir nada, si faltan dependencias y no se indica `--install` o `--no-install`; con `--install` SHALL ejecutar el gestor del proyecto (pnpm, yarn, bun o npm) con las dependencias y las de desarrollo por separado, y con `--no-install` SHALL copiar los archivos y devolver `pendingDependencies`.

#### Scenario: Sin decisión
- **WHEN** se ejecuta `apply i18n` sin opción y faltan dependencias
- **THEN** termina con error que pide la aprobación del usuario y no crea archivos

#### Scenario: Gestor detectado
- **WHEN** existe `pnpm-lock.yaml` y se aplica con `--install`
- **THEN** el comando de instalación empieza por `pnpm add`

### Requirement: No pisar ediciones
`apply` SHALL registrar el hash de lo copiado en `.haui-deck/libs.lock.json`, actualizar los archivos que el usuario no editó, omitir los editados (`skipped`) salvo con `--force` y dejar `unchanged` lo que ya coincide.

#### Scenario: Archivo editado
- **WHEN** el usuario editó un archivo copiado y el catálogo cambió
- **THEN** `apply` lo omite y `--force` lo reemplaza

### Requirement: Librerías que dependen de otras
`requires` SHALL resolverse planificando primero las librerías requeridas, sin ciclos.

#### Scenario: Dependencia entre librerías
- **WHEN** `x` requiere `y` y `y` requiere `x`
- **THEN** `plan x` devuelve `y` y luego `x`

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

### Requirement: Librerías probadas en su mini repo
Todo archivo del catálogo SHALL pasar tipos, lint, formato y pruebas en `project/libs` (`pnpm check`), y `tests/architecture/support.ts` de ese mini repo SHALL ser copia de la plantilla de `deck-front-tooling`.

#### Scenario: Manifiestos reales válidos
- **WHEN** se ejecuta `plan` de cada librería real
- **THEN** ninguna falla por archivos o dependencias inexistentes

#### Scenario: support.ts desfasado
- **WHEN** `project/libs/tests/architecture/support.ts` difiere de la plantilla de tooling
- **THEN** `tests/core-add/add.test.mjs` falla
