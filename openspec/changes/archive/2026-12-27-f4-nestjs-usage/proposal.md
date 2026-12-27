## Why

Las skills de endpoint solo se habían probado con specs de ejemplo. Un backend NestJS real con Swagger y Scalar las ejerció de punta a punta y encontró dos fallos en `endpoint-init`.

## What Changes

- `project/usage/nestjs` (NestJS, Swagger, Scalar) y el core `catalogo` de `usage/react` generado con las skills; 4 casos Playwright.
- `endpoint-init`: el alias propuesto pierde los acentos (`Catálogo` → `catalogo`) y el CLI ya no descarta el primer argumento (el alias) cuando no hay `--core`.

## Capabilities

### Modified Capabilities
- `endpoint-init`: alias sin acentos y primer argumento respetado

## Impact

`suit/front/deck-front-endpoint-init/scripts/init-services.mjs`, `tests/front-rules/endpoint-core.test.mjs`, `project/usage/{nestjs,react,e2e}`, ROADMAP F4.28.
