## ADDED Requirements

### Requirement: Diccionario de vista en una app de Turborepo
Con `workspace` en el config, la skill SHALL resolver la app (`--app`, o la carpeta donde se ejecuta; sin poder decidir o con una app inexistente, falla listando las apps), crear `<app>/src/views/<vista>/dictionary.tsx`, leer los idiomas de `<app>/src/i18n/config.ts`, escribir las claves en `<app>/src/views/<vista>/i18n/` e importar el core con el alias que se le pase (`@repo/core/<servicio>/<…>`); `--core` SHALL ser la ruta del `dictionary.ts` desde la raíz. Una app normal SHALL seguir usando `paths.views` (por defecto `src/views`).

#### Scenario: Vista de la app web
- **WHEN** se ejecuta con `--app web`, vista `plants` e import `@repo/core/plants/v1`
- **THEN** el resultado es `apps/web/src/views/plants/dictionary.tsx`, importa de `@repo/core/plants/v1` y agrega `status.active` a `apps/web/src/views/plants/i18n/es.locale.ts`

#### Scenario: Otra app sin esa vista
- **WHEN** se ejecuta con `--app admin` y `apps/admin/src/views/plants` no existe
- **THEN** falla con «la vista no existe»

#### Scenario: Sin app
- **WHEN** se ejecuta desde la raíz sin `--app`
- **THEN** falla pidiendo `--app` y listando las apps
