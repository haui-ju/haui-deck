## Why

La regla de arquitectura distinguía solo entre componentes genéricos (`components/`) y componentes de una vista. Faltaba el caso intermedio: un componente que conoce la app (usa hooks, store o `core`, y agrupa genéricos) y se reutiliza en varias vistas.

## What Changes

- Nueva carpeta `components/app/<Nombre>/` en el layout, con su fila en la tabla de imports: puede importar `components/app`, `components`, `lib`, `store` y `core`; los genéricos nunca importan de `components/app`.
- Tabla «Dónde vive un componente»: una vista → `views/<feature>/components/`; 2 o más vistas y conoce la app → `components/app/`; no conoce la app → `components/`.
- El test de arquitectura incorpora la capa `app` y una prueba nueva: un componente de `components/app` debe ser alcanzado por al menos 2 vistas (directa o a través de otro componente de app).

## Features

Implementa F1.2 y F1.13 (MVP1, ajuste posterior al cierre).

## Out of scope

- Mover automáticamente los componentes que no cumplan (el test solo informa).
- Reglas de store propio dentro de un componente de app (hereda las de `state-and-data.md`).
