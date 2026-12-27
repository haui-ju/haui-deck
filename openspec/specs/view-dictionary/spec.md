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
