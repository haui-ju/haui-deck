## MODIFIED Requirements
### Requirement: Carpeta de código de una app
`appSrc(appRoot)` SHALL devolver `src` si la app tiene `src/` o aún no tiene código, y SHALL lanzar un error que explica el paso (mover `app/` a `src/app/` y ajustar los alias del `tsconfig`) si la app tiene `app/` o `pages/` en su raíz y no `src/`: el código siempre va en `src/` y las skills no mueven archivos; las skills SHALL derivar de ella las rutas de código de una app.

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` y no `src/`
- **THEN** `appSrc` lanza el error de `src/` obligatorio

#### Scenario: App con src
- **WHEN** `apps/web` tiene `src/`
- **THEN** `appSrc` devuelve `src`
