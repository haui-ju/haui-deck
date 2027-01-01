## ADDED Requirements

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
`appSrc(appRoot)` SHALL devolver `src` si la app tiene `src/` (o aún no existe) y `""` si no (create-turbo pone `app/` en la raíz de la app); las skills SHALL derivar de ella las rutas de código de una app de Turborepo.

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` y no `src/`
- **THEN** `appSrc` devuelve `""`

#### Scenario: App con src
- **WHEN** `apps/web` tiene `src/`
- **THEN** `appSrc` devuelve `src`

### Requirement: Rutas del config relativas
`requireApprovedPaths` y `requirePath` SHALL rechazar una ruta absoluta o con `..`, con un error que nombra la clave (`paths.lib`) y pide corregirla en el config.

#### Scenario: Ruta que sale de la raíz
- **WHEN** `paths.lib` vale `../../etc` o `/etc`
- **THEN** `requireApprovedPaths` y `requirePath` fallan nombrando `paths.lib` y nada se escribe fuera del proyecto
