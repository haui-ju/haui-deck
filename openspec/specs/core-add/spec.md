# core-add Specification

## Purpose

Mover una librería del catálogo del deck a un proyecto: proponer las dependencias que faltan, instalarlas con aprobación y copiar los archivos sin pisar ediciones (F4.6).

## Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías en `suit/libs/<nombre>/` con un `lib.json` (nombre, versión, descripción, dependencias, archivos `from`/`to`, `requires`, `needs`, `notes`) y sus `files/`, y `deck-core-add list` SHALL mostrarlas con su descripción.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre el catálogo
- **THEN** muestra `api` e `i18n` con su descripción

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
El sistema MUST rechazar un `lib.json` con nombre distinto de su carpeta, archivos que no existen, destinos absolutos o con `..`, o dependencias que no sean `{ paquete: versión }`, con un mensaje que indique el problema; una librería inexistente SHALL listar las disponibles.

#### Scenario: Destino fuera del proyecto
- **WHEN** un archivo tiene `to: "../fuera.ts"`
- **THEN** el comando falla con «destino inválido»

### Requirement: Catálogo traído bajo demanda
El catálogo SHALL traerse de un repositorio git con clon parcial de solo `suit/libs` (por defecto `github:haui-ju/haui-deck` en `main`, configurable con `--source`, `--ref` o `catalog` en el config), o de una carpeta local, y SHALL limpiar la carpeta temporal; si no puede traerlo SHALL indicar el repositorio y sugerir `--source` local.

#### Scenario: Repositorio git
- **WHEN** `--source` es una URL git con `suit/libs/x`
- **THEN** `apply x` copia sus archivos y no deja carpetas temporales

#### Scenario: Repositorio inalcanzable
- **WHEN** la URL no existe
- **THEN** el error nombra la URL y la rama y sugiere `--source <carpeta local>`
