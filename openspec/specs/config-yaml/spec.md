# config-yaml Specification

## Purpose

Config del deck en `.haui-deck/config.yaml`: lector YAML mínimo compartido y compuerta de rutas aprobadas (F4.10, F4.11).

## Requirements

### Requirement: Config en YAML
El deck SHALL guardar su configuración en `.haui-deck/config.yaml` y ninguna skill SHALL leer un `config.json`. El lector SHALL admitir mapas anidados por sangría, listas, listas en línea, textos con o sin comillas, números, booleanos, `null` y comentarios, y SHALL fallar con el número de línea cuando el YAML no sea válido o use sintaxis no admitida.

#### Scenario: YAML válido
- **WHEN** el config tiene `libs:` con `i18n:` y `locales: [es, en]`
- **THEN** `readConfig` devuelve `libs.i18n.locales` como `["es","en"]`

#### Scenario: YAML inválido
- **WHEN** el config contiene `a: [x`
- **THEN** el error dice `config.yaml no es YAML válido` con la línea y nada se modifica

### Requirement: Copias idénticas del lector
Cada skill que lee el config SHALL llevar una copia de `haui-config.mjs` idéntica a la de `deck-core-init`.

#### Scenario: Copia desfasada
- **WHEN** una copia difiere de la original
- **THEN** `tests/config/yaml.test.mjs` falla y nombra la copia

### Requirement: Compuerta de rutas aprobadas
`requireApprovedPaths` SHALL fallar, con el mensaje que indica `/deck-core-init`, cuando falte el config o su bloque `paths`; SHALL fallar mostrando las rutas cuando `paths.approved` no sea `true`; y SHALL fallar nombrando las rutas que falten (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`).

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** el error lista las rutas y sugiere `paths.approved` o `/deck-core-init approve`

#### Scenario: Aprobadas
- **WHEN** `paths.approved` es `true` y las siete rutas existen en el config
- **THEN** devuelve las rutas

### Requirement: Resolución de la app
`resolveApp(root, { cwd, app })` SHALL devolver la raíz como app cuando el config no tiene `workspace`. Con `workspace`, SHALL elegir `app` si viene; si no, la app cuyo directorio contiene `cwd`; y si no puede decidir o la app no existe, SHALL fallar listando las apps.

#### Scenario: Con --app
- **WHEN** hay `workspace` con `web` y `comercial` y se pasa `app: comercial`
- **THEN** devuelve `comercial` con su directorio

#### Scenario: Desde la carpeta de una app
- **WHEN** `cwd` es `apps/web/src/views` y no se pasa `app`
- **THEN** devuelve `web`

#### Scenario: Desde la raíz sin --app
- **WHEN** `cwd` es la raíz del Turborepo y no se pasa `app`
- **THEN** falla listando las apps e indicando `--app`

#### Scenario: App inexistente
- **WHEN** se pasa `app: nada`
- **THEN** falla nombrando `nada` y listando las apps

#### Scenario: App normal
- **WHEN** el config no tiene `workspace`
- **THEN** devuelve la raíz sin nombre de app

### Requirement: Ruta requerida
`requirePath(root, key, { app })` SHALL devolver la ruta absoluta de `key` desde `packages` si el config tiene `workspace` o desde `paths` si no. Si la clave no está, SHALL lanzar `MissingPathError` con `key` y `suggestion`, cuyo mensaje indica preguntar al usuario y guardar con `set`.

#### Scenario: Ruta en Turborepo
- **WHEN** hay `workspace` y `packages.core` es `packages/core`
- **THEN** `requirePath(root, "core")` devuelve la ruta absoluta de `packages/core`

#### Scenario: Ruta en app normal
- **WHEN** no hay `workspace` y `paths.core` es `src/core`
- **THEN** devuelve la ruta absoluta de `src/core`

#### Scenario: Ruta que falta
- **WHEN** el config no tiene `packages.ui`
- **THEN** lanza `MissingPathError` con `key` `ui` y `suggestion` `packages/ui`

### Requirement: Carpeta de fichas de endpoints
`endpointDocs(root)` SHALL devolver `docs.endpoints`; si no existe, el `paths.endpointDocs` de un config antiguo; y si tampoco, `docs/endpoints`.

#### Scenario: Config nueva
- **WHEN** el config tiene `docs.endpoints: docs/api`
- **THEN** devuelve `docs/api`

#### Scenario: Config antigua
- **WHEN** solo existe `paths.endpointDocs: viejo`
- **THEN** devuelve `viejo`

#### Scenario: Config vacía
- **WHEN** no hay config o no define ninguna de las dos
- **THEN** devuelve `docs/endpoints`

### Requirement: Raíz del proyecto
`resolveRoot(start)` SHALL devolver `CLAUDE_PROJECT_DIR` si está definida; si no, SHALL subir desde `start` buscando `.haui-deck/config.yaml` (y si no, `.haui-deck`) y detenerse en el primer directorio con `.git` o `turbo.json`. Un `.haui-deck` más arriba que el `package.json` más cercano MUST aceptarse solo si ese ancestro es raíz de un workspace (`turbo.json`, `pnpm-workspace.yaml`, `workspaces` o `workspace` en su config); así un proyecto nuevo MUST NOT escribir en un ancestro ajeno. Sin `.haui-deck`, la raíz SHALL ser la del Turborepo, si no el directorio con `package.json` más cercano, si no el del `.git` y si no `start`.

#### Scenario: Proyecto nuevo dentro de otro
- **WHEN** `nuevo/` tiene `package.json`, no hay `.git` y un ancestro tiene `.haui-deck`
- **THEN** `resolveRoot` devuelve `nuevo/`

#### Scenario: Raíz de un Turborepo
- **WHEN** se ejecuta desde `apps/web` y la raíz tiene `turbo.json` y `.haui-deck`
- **THEN** devuelve la raíz del Turborepo

#### Scenario: Límite de git
- **WHEN** un subdirectorio tiene `.git` y un ancestro tiene `.haui-deck`
- **THEN** devuelve el subdirectorio

### Requirement: Carpeta de código de una app
`appSrc(appRoot)` SHALL devolver `src` si la app tiene `src/` o aún no tiene código, y SHALL lanzar un error que explica el paso (mover `app/` a `src/app/` y ajustar los alias del `tsconfig`) si la app tiene `app/` o `pages/` en su raíz y no `src/`: el código siempre va en `src/` y las skills no mueven archivos; las skills SHALL derivar de ella las rutas de código de una app.

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` y no `src/`
- **THEN** `appSrc` lanza el error de `src/` obligatorio

#### Scenario: App con src
- **WHEN** `apps/web` tiene `src/`
- **THEN** `appSrc` devuelve `src`

### Requirement: Rutas del config relativas
`requireApprovedPaths` y `requirePath` SHALL rechazar una ruta absoluta o con `..`, con un error que nombra la clave (`paths.lib`) y pide corregirla en el config.

#### Scenario: Ruta que sale de la raíz
- **WHEN** `paths.lib` vale `../../etc` o `/etc`
- **THEN** `requireApprovedPaths` y `requirePath` fallan nombrando `paths.lib` y nada se escribe fuera del proyecto

### Requirement: rutas de workspace.apps
`resolveApp` SHALL rechazar una ruta de `workspace.apps.<nombre>` que no sea un texto relativo a la raíz del proyecto, o que sea absoluta o contenga `..`, con un error que nombra la clave (`workspace.apps.<nombre>`); MUST NOT permitir que una skill escriba fuera del repo.

#### Scenario: app fuera del repo
- **WHEN** `.haui-deck/config.yaml` tiene `workspace.apps.web: ../x` (o `/tmp/x`)
- **THEN** `resolveApp` lanza un error que menciona `workspace.apps.web`

### Requirement: rutas aprobadas para escribir
`requireApproved` SHALL exigir `packages.approved: true` en un Turborepo y `paths.approved: true` en una app normal, con la guía fija `/deck-core-init` y `/deck-core-init approve`.

#### Scenario: sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** el error contiene `/deck-core-init y, tras revisar las rutas, /deck-core-init approve`
