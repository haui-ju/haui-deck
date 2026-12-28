## Why

`architecture.md` (front) mezclaba reglas de organización válidas para cualquier proyecto TypeScript (ámbito, capas, `index`, tamaño de carpeta, pruebas, forma de un paquete) con las propias del frontend (componentes, vistas, `core`). Los paquetes de `project/libs` y los futuros microservicios (Nest, Hono) necesitan la parte común sin la de React.

## What Changes

- Nueva skill `deck-core-rules` (suit `core`, la transversal) que instala `architecture-base.md`; usa el mismo `apply-rules.mjs` que front y el mismo manifiesto de hashes.
- `architecture-base.md`: ámbito, capas, `index`/barrels, tamaño de carpeta, pruebas y forma de un paquete publicado (`lib/<nombre>/index.ts`, entradas de subruta como carpetas).
- `architecture.md` (front) conserva solo lo del frontend y se apoya en la base; `code-quality.md` §8 apunta a la base para la ubicación de las pruebas.
- `deck-front-rules` avisa si falta la base.

## Capabilities

### New Capabilities
- `core-rules`: instalación y contenido de la regla de arquitectura común

### Modified Capabilities
- `front-rules`: salen los requisitos que ahora vive la base; la política de pruebas apunta a ella

## Impact

`suit/core/deck-core-rules`, `suit/front/deck-front-rules` (`architecture.md`, `code-quality.md`, `SKILL.md`), `tests/core-rules`, README, `docs/SOLUTIONS.md`, `openspec/config.yaml`.

## Out of scope

- Separar `code-quality.md` y `commits.md` (también son en parte comunes, pero `code-quality.md` lleva secciones de front: Zod de formularios, JSX). Queda para otro change.
