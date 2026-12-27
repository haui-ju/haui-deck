# components-doc Specification

## Purpose

Contenido mínimo de `docs/usage/components.usage.md`, la organización de una vista por fases (F4.22).

## Requirements

### Requirement: Fases por archivo
`docs/usage/components.usage.md` SHALL describir que una vista que usa `useQueryFeedback` tiene `index.tsx`, `loading.tsx`, `retrying.tsx`, `error.tsx` y `empty.tsx`, y que `index.tsx` elige la fase con un `if` por valor de `feedback.phase`.

#### Scenario: Estructura de ejemplo
- **WHEN** se lee la sección 1 del doc
- **THEN** muestra `views/plants/` con esos cinco archivos

### Requirement: Doc comprobado
El doc SHALL pasar `tests/docs/usage.test.mjs` (bloques cerrados y enlaces relativos existentes) y MUST marcar como «Propuesto» lo no confirmado.

#### Scenario: Enlace roto
- **WHEN** el doc enlaza a un archivo de `docs/usage/` que no existe
- **THEN** el test falla
