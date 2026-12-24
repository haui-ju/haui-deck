## Why

El flujo `OpenAPI → doc → core → traza` se probó solo con un spec de ejemplo. Hay dos huecos de diseño que un backend real va a exponer: cómo se nombra `<recurso>` cuando el path es anidado (`/v2/company/{companyId}/roles/{roleId}`) y qué `api` usan los services. Sin cerrarlos, `/deck-front-core-make` improvisa.

## What Changes

- Regla fija para `<recurso>` y `<acción>` en paths anidados, escrita en `core.md` y en las plantillas de `deck-front-core-make`.
- Plantilla `lib/api` (instancia HTTP estándar) que `deck-front-core-make` usa en sus services.
- Corrida completa del flujo sobre un OpenAPI real en `project/example`, con los ajustes que salgan.

## Features

Implementa F1.15, F1.16 y F1.17 (MVP1).

## Out of scope

- Reglas de back (MVP5).
- Generación automática de tipos desde OpenAPI (los tipos siguen saliendo del `.md`).
- Autenticación avanzada (refresh de tokens) en `lib/api`; solo la instancia base y el interceptor de cabecera.
