## Why

F4.18: `core.md` describe el core viejo (`core/<recurso>/<versión>/`, un archivo por símbolo con nombre `getUsersList.ts`, `Api` estática). El diseño decidido en `docs/usage/core.usage.md` cambia carpetas, archivos, reintentos y fases de vista. Las reglas instaladas deben reflejarlo.

## What Changes

- `core.md` se reescribe: servicio como primera carpeta, una carpeta por palabra del path, tabla de acciones, nombres fijos por endpoint (`input.type`, `output.mapper`, `service`, `options`, `query`|`mutation`, `invalidate`, `dictionary`), `shared/keys.ts`, `queries.yml` e `index.ts` por carpeta, reintentos en React Query y `useQueryFeedback`.
- `architecture.md`: árbol de `core/` y ejemplo de import nuevos; el barrel permitido es el `index.ts` de cada carpeta con endpoints.
- `state-and-data.md`: la línea `retry: 1` pasa a `createQueryClient` de `@haui-ju/query`.
- `code-quality.md`: ruta de ejemplo de la prueba de un mapper y nombres de rol (`keys.ts`, `dictionary.ts`).
- Se reinstala `deck-front-rules` en `.claude/skills/`.

## Capabilities

### Modified Capabilities
- `front-rules`: política de pruebas, `index` como barrel y nueva estructura del core

## Impact

`suit/front/deck-front-rules/assets/rules/{core,architecture,state-and-data,code-quality}.md`, `.claude/skills/deck-front-rules`, `docs/ROADMAP.md` (F4.18).

## Out of scope

- La regla `endpoint-trace.md` (cambia con las skills, `f4-endpoint-skills`).
- Tests de arquitectura que verifiquen la estructura del core (no existen hoy en el repo).
