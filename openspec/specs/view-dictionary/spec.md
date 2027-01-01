# view-dictionary Specification

## Purpose

Cómo `/deck-front-view-dictionary` genera el diccionario de una vista sobre el del core (F4.21).

## Requirements

### Requirement: Diccionario de vista
La skill SHALL crear `views/<vista>/dictionary.tsx` con `X_VIEW = { [X.valor]: { i18nLabel: '<vista>.<base>.<valor>' }, … } satisfies Record<XType, XTypeView>` para cada valor del `dictionary.ts` del core, más `unknown` si existe, y MUST NOT modificar el diccionario del core.

#### Scenario: Enum de estados
- **WHEN** el core de `plants` define `active`, `inactive`, `maintenance` y `unknown` y se ejecuta con la vista `plants`
- **THEN** `dictionary.tsx` tiene cuatro entradas y `PLANT_STATUS_VIEW` usa `satisfies Record<PlantStatus, PlantStatusView>`

### Requirement: Claves de i18n
La skill SHALL agregar cada clave nueva a `views/<vista>/i18n/<idioma>.locale.ts` de todos los idiomas de `src/i18n/config.ts`, creando el archivo si falta, y MUST conservar las claves existentes.

#### Scenario: Idioma sin archivo
- **WHEN** `en.locale.ts` no existe
- **THEN** se crea con las claves `status.active`, `status.inactive`, `status.maintenance` y `status.unknown`

### Requirement: Idempotencia
Ejecutarla de nuevo SHALL dejar `dictionary.tsx` y los archivos de idioma sin cambios.

#### Scenario: Segunda ejecución
- **WHEN** se repite el mismo comando
- **THEN** `changed` es `false` y no se agregan claves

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
