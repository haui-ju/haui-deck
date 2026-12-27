## Why

F4.22: `docs/usage/components.usage.md` describe cómo una vista pinta cada fase de una consulta (`loading`, `retrying`, `error`, `empty`) en archivos aparte. La estructura ya se usa en los ejemplos (`views/plants/`); el doc debe quedar vigente y vinculado al resto.

## What Changes

- `components.usage.md` pasa de «borrador» a «propuesta»: lo decidido (archivos por fase, `useQueryFeedback`) es regla de uso; los componentes estándar (`QueryRetrying`, `QueryError`) siguen como «Propuesto».
- Sus referencias a `core.usage.md` (sección 5, fila 47) y las rutas del core con servicio se comprueban con `tests/docs/usage.test.mjs`.

## Capabilities

### New Capabilities
- `components-doc`: contenido mínimo del doc de componentes por fase

## Impact

`docs/usage/components.usage.md`, `docs/ROADMAP.md` (F4.22).

## Out of scope

- Publicar `QueryRetrying` y `QueryError` como componentes (el hook es lo único que exporta `@haui-ju/query`).
- Un test de arquitectura que exija los cuatro archivos (fila 7 del doc, Propuesto).
- Vistas con varias consultas (fila 9, Propuesto).
