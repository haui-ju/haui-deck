## ADDED Requirements

### Requirement: DOMAIN.md por app y por recurso compartido
En un Turborepo la skill SHALL tratar una vista como parte de una app (`<app>/src/views/<feature>/`, app por `--app`, por la carpeta actual o por la ruta dada; si hay dos con esa vista, pregunta) y un recurso de core como parte del paquete compartido (`<packages.core>/src/<servicio>/…`), nombrando en este último las apps y vistas que lo consumen; el `DOMAIN.md` SHALL escribirse dentro de la carpeta objetivo y nunca en la raíz del monorepo. Una ruta que falta del config SHALL preguntarse al usuario y guardarse con `ensure-haui-deck.mjs set`.

#### Scenario: Vista de una app
- **WHEN** se documenta `users` con `--app web`
- **THEN** el archivo es `apps/web/src/views/users/DOMAIN.md`

#### Scenario: Recurso compartido
- **WHEN** se documenta `packages/core/src/users/v2`
- **THEN** el archivo es `packages/core/src/users/v2/DOMAIN.md` y lista las vistas de las apps que lo usan

### Requirement: Lectura previa del DOMAIN.md en cualquier app
El hook `domain-first` SHALL denegar la edición de un archivo de cualquier carpeta del proyecto (`apps/*`, `packages/*`) cuyo ancestro tenga un `DOMAIN.md` no leído en la sesión, y permitirla tras leerlo.

#### Scenario: Otra app
- **WHEN** se lee `apps/web/src/views/users/DOMAIN.md` y se edita `apps/admin/src/views/team/List.tsx`, que tiene su propio `DOMAIN.md`
- **THEN** se deniega la edición indicando `apps/admin/src/views/team/DOMAIN.md`

#### Scenario: Paquete del core
- **WHEN** se edita `packages/core/src/users/v2/list.get/a.ts` y existe `packages/core/src/users/v2/DOMAIN.md` sin leer
- **THEN** se deniega la edición
