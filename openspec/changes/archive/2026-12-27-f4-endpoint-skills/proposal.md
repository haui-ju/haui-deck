## Why

F4.19: `deck-front-core-make` genera el core viejo y no hay forma de registrar los servicios del backend. `docs/usage/endpoint.usage.md` define la familia `deck-front-endpoint-{init,doc,core}` y la regla de carpetas con choques.

## What Changes

- Skill nueva `deck-front-endpoint-init`: `scripts/init-services.mjs` encuentra el spec OpenAPI 3.x tras cada enlace, propone el alias, rechaza enlaces con token, no pisa un alias sin `--overwrite` y escribe `services:` y `core:` en `.haui-deck/config.yaml` conservando el resto (en un monorepo exige `--core`).
- `deck-front-core-make` pasa a `deck-front-endpoint-core`: `scripts/plan-folder.mjs` decide servicio/raíz/versión/palabras/acción, el hook (`query` o `mutation`) y el `responseType`, reusa la carpeta de un endpoint ya registrado y detecta choques con una propuesta `<acción>-by-<param>` o `<acción>-many`; `references/templates.md` trae las plantillas nuevas (input/output, mappers, dictionary, options, query, mutation, invalidate, keys, index).
- `deck-front-endpoint-doc` toma el spec de `services:` cuando no se le pasa `--url`.
- README y la referencia de `deck-meta-review-skill` usan el nombre nuevo; la capacidad `core-make` se reemplaza por `endpoint-core`.

## Capabilities

### New Capabilities
- `endpoint-init`: registro de servicios
- `endpoint-core`: carpeta y nombres del core de un endpoint

### Modified Capabilities
- `endpoint-doc`: spec desde `services:`

### Removed Capabilities
- `core-make`: reemplazada por `endpoint-core`

## Impact

`suit/front/deck-front-endpoint-{init,core,doc}`, `tests/front-rules/endpoint-core.test.mjs`, `tests/config/yaml.test.mjs`, `README.md`, `.claude/skills/`, `docs/ROADMAP.md` (F4.19).

## Out of scope

- El contrato nuevo de `endpoint-doc` (`## Output`/`## Input`, hora, reglas, mensaje de error, versión): ROADMAP F4.23.
- `queries.yml` por carpeta como traza y su lectura en `endpoint-index`/`endpoint-find`: ROADMAP F4.24. Hasta entonces el índice sigue leyendo los `service.ts` (el regex de llamadas ya acepta `configApi.get('/…')`).
- Generar el código de un endpoint sin intervención: la skill sigue siendo guiada por el modelo; solo carpeta y nombres son deterministas.
