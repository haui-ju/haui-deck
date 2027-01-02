# core-add Specification

## Purpose

Mover una librería del catálogo del deck a un proyecto: proponer las dependencias que faltan, instalarlas con aprobación y copiar los archivos sin pisar ediciones (F4.6).

## Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías en el workspace `project/libs/` con un manifiesto `catalog/<nombre>.json` por librería, de tipo copia (archivos reales bajo `src/`, con `dependencies`/`devDependencies` como nombres de paquete cuya versión sale de su `package.json`, `files`, `requires`, `needs`, `notes`) o de tipo paquete (`"kind": "package"` con el nombre del paquete de `packages/<nombre>/`, cuya versión sale de su `package.json`), y `deck-core-add list` SHALL mostrar las que haya con su descripción; con el catálogo vacío SHALL informar que no hay librerías.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre un catálogo con las librerías `a` y `b`
- **THEN** muestra `a` y `b` con su descripción

#### Scenario: Catálogo vacío
- **WHEN** `project/libs/catalog/` no tiene manifiestos y se ejecuta `list`
- **THEN** termina con código 0 e informa que no hay librerías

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

### Requirement: Librerías probadas en su mini repo
Todo archivo del catálogo SHALL pasar tipos, lint, formato y pruebas en `project/libs` (`pnpm check`), y `tests/architecture/support.ts` de ese mini repo SHALL ser copia de la plantilla de `deck-front-tooling`.

#### Scenario: Manifiestos reales válidos
- **WHEN** se ejecuta `plan` de cada librería real
- **THEN** ninguna falla por archivos o dependencias inexistentes

#### Scenario: support.ts desfasado
- **WHEN** `project/libs/tests/architecture/support.ts` difiere de la plantilla de tooling
- **THEN** `tests/core-add/add.test.mjs` falla

### Requirement: Librerías como paquete
Para una librería de tipo paquete, `plan` SHALL informar el paquete, su versión exacta, el registro, las líneas que faltan en el `.npmrc` del proyecto (el registro del scope y `_authToken=${GITHUB_TOKEN}`), sus `peers` (los `peerDependencies` no opcionales del paquete que la app no declara, con la versión del peer) y si hay token, sin leer ni mostrar su valor: `tokenSet` SHALL ser verdadero si `GITHUB_TOKEN` está definido o si el `.npmrc` del proyecto o `~/.npmrc` ya traen un `_authToken` del registro con valor (una línea `${VAR}` cuenta solo si `VAR` existe). Si ya hay un `_authToken` en esos `.npmrc`, `plan` MUST NOT pedir la línea `${GITHUB_TOKEN}` (pnpm avisa en cada comando si la variable no existe). `apply` SHALL negarse sin `--install` o `--no-install` cuando falte el paquete o algún peer; con `--install` SHALL agregar solo las líneas faltantes del `.npmrc`, ejecutar el gestor con versión exacta para el paquete (`--save-exact` en pnpm y npm, `--exact` en yarn y bun) y otro comando para los peers con la versión que declaran; con `--no-install` no SHALL tocar el `.npmrc` y SHALL dejar el paquete y los peers en `pendingDependencies`. Un paquete ya declarado con la misma versión no SHALL volver a pedirse; con otra, SHALL proponerse. Un manifiesto cuyo `package` no coincide con `packages/<nombre>/package.json` MUST rechazarse.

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

#### Scenario: Peers que faltan
- **WHEN** el paquete declara `peerDependencies` `axios` y `react`, `react` es opcional o ya está en el `package.json` de la app y `axios` no
- **THEN** `plan` lista `peers: { axios: <versión del peer> }` y `apply --install` ejecuta además `pnpm add axios@<versión>`

#### Scenario: Token ya configurado
- **WHEN** `~/.npmrc` o el `.npmrc` del proyecto traen `//npm.pkg.github.com/:_authToken=<valor>`
- **THEN** `tokenSet` es `true`, `npmrc.missing` no incluye la línea `${GITHUB_TOKEN}` y ninguna salida muestra el valor

#### Scenario: Variable sin definir
- **WHEN** el `.npmrc` tiene `_authToken=${GITHUB_TOKEN}` y la variable no existe
- **THEN** `tokenSet` es `false`

### Requirement: libs aloja los paquetes y el catálogo
`project/libs/` SHALL ser el workspace pnpm de los paquetes `@haui-ju/*` (por capacidad, con los adaptadores como subrutas) y SHALL conservar `catalog/` con los manifiestos que lee `deck-core-add`.

#### Scenario: Paquetes y catálogo juntos
- **WHEN** se lista el contenido de `project/libs/`
- **THEN** hay `packages/{api,query,i18n}` y la carpeta `catalog/`

### Requirement: Librerías en la app de un Turborepo
Con `workspace` en el config, `plan` y `apply` SHALL trabajar sobre la app resuelta (`--app`, o la carpeta donde se ejecuta) y fallar listando las apps si no pueden decidirla o si `--app` no existe: las dependencias que faltan SHALL leerse del `package.json` de la app y SHALL instalarse con el directorio de la app como `cwd`; los archivos de copia SHALL ir a `<app>/src/<carpeta>` (`lib`, `hooks`, `components`, `views`, `store`; una app con `app/` en su raíz y sin `src/` se rechaza con el paso a seguir) y los de `core` a `<packages.core>/src` (exige `packages.approved`; sin `packages.core` imprime `{ missing, suggestion }`); el `.npmrc`, el gestor y el candado SHALL ser los de la raíz, con el candado por app (`<app>:<lib>`).

#### Scenario: Plan desde una app
- **WHEN** se ejecuta `plan x` desde `apps/web` y `x` trae `src/lib/x/a.ts`, `src/hooks/useX.ts` y `src/core/instances/index.ts`
- **THEN** los destinos son `apps/web/src/lib/x/a.ts`, `apps/web/src/hooks/useX.ts` y `packages/core/src/instances/index.ts`, e informa `app: web`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** el comando falla con un mensaje que explica mover `app/` a `src/app/` y ajustar los alias del `tsconfig`, y no mueve ni copia archivos

#### Scenario: Apply con --app
- **WHEN** se ejecuta `apply x --app admin --install` desde la raíz
- **THEN** se copia `apps/admin/src/lib/x/a.ts`, no existe `apps/web/src/lib/x/a.ts` y `.haui-deck/libs.lock.json` tiene la clave `admin:x`

#### Scenario: Dependencia ya declarada en la app
- **WHEN** `apps/web/package.json` declara `zustand`
- **THEN** `plan x --app web` no la lista como faltante

#### Scenario: Sin app
- **WHEN** se ejecuta desde la raíz sin `--app`
- **THEN** falla pidiendo `--app` y listando las apps

#### Scenario: App inexistente
- **WHEN** se usa `--app nada`
- **THEN** el error nombra `nada` y lista las apps

#### Scenario: Core sin ruta
- **WHEN** hay `workspace`, falta `packages.core` y la librería trae archivos de `core`
- **THEN** el error es un JSON con `missing: "core"` y `suggestion: "packages/core"`

### Requirement: Regla de src/ en plan y apply
`plan` y `apply` SHALL negarse en una app (normal o de Turborepo) con `app/` o `pages/` en su raíz y sin `src/`, también para un paquete.

#### Scenario: App sin src
- **WHEN** la raíz tiene `app/` y no `src/`
- **THEN** `plan` y `apply` salen con 1 y no escriben el candado

### Requirement: Peers fuera de rango en plan
El `plan` de un paquete SHALL informar `peersOutOfRange` (`name`, `required`, `found`) con los peers del paquete que el proyecto ya declara (versión instalada o declarada) y no cumplen su rango, y repetirlo en `notes`.

#### Scenario: react 18 frente a ^19
- **WHEN** el paquete exige `react ^19.0.0` y el proyecto declara `^18.3.0`
- **THEN** `peersOutOfRange` lista `react` y `notes` lo avisa

### Requirement: notas condicionales
Una nota de `catalog/<lib>.json` SHALL poder ser un texto o `{ "text", "unlessExists", "unlessSkill" }`; `plan` y `apply` MUST ocultar la nota cuando la ruta (relativa a la app) existe o la skill está instalada en `.claude/skills/` del proyecto, de la app o en `~/.claude/skills/`.

#### Scenario: config de i18n existente
- **WHEN** existe `src/i18n/config.ts` en la app
- **THEN** `plan i18n` no incluye la nota "Falta crear src/i18n/config.ts"

### Requirement: candado pendiente
`apply <lib> --no-install` con dependencias pendientes SHALL registrar la librería en `.haui-deck/libs.lock.json` con `"installed": false`; una instalación posterior MUST quitar esa marca.

#### Scenario: sin instalar
- **WHEN** se ejecuta `apply i18n --no-install`
- **THEN** `libs.lock.json` tiene `i18n.installed` igual a `false`

### Requirement: validación de argumentos
`add.mjs` SHALL rechazar un nombre de librería que no cumpla `^[a-z][a-z0-9-]*$` y un `--manager` que no sea `pnpm`, `yarn`, `bun` o `npm`, y MUST informar los errores como JSON `{ "ok": false, "errors": [...] }` con código 1.

#### Scenario: nombre con ruta
- **WHEN** se ejecuta `plan "api/../web"`
- **THEN** sale 1 con `errors[0]` "Nombre de librería inválido"
