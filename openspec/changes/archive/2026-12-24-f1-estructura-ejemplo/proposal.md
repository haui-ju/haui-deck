## Why

Al leer `architecture.md` Fer necesitó ver primero la estructura completa para poder preguntar el porqué de cada parte. Además quedaron cuatro decisiones: cuándo agrupar vistas por dominio, que el `index` lleva código, que `// TODO:` se conserva y dónde viven los esquemas de formulario.

## What Changes

- `architecture.md` empieza con una **estructura de ejemplo** anotada (un solo árbol que cubre `docs/`, `e2e/`, `tests/`, `hooks`, `lib`, `store`, `core`, componentes y vistas, con un motivo por línea); se elimina el árbol duplicado de la sección de ámbito.
- Vistas: planas por defecto, por dominio solo si 2 o más vistas lo comparten.
- El `index` lleva código; solo es barrel en `core/<recurso>/<versión>/` y en colecciones de piezas independientes.
- `schema.ts` junto al componente para esquemas Zod de formulario.
- `// TODO: …` se queda como está en `code-quality.md`.
- ROADMAP: F2.10 (i18n opcional) y F4.9 (validadores reutilizables).

## Features

Implementa F1.2; agrega F2.10 y F4.9 al plan.

## Out of scope

- Alias por ámbito de `tsconfig`, forma de los validadores, estándar de i18n y estilos: siguen abiertas en `SOLUTIONS.md`.
