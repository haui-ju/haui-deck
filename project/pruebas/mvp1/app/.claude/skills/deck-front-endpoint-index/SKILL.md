---
name: deck-front-endpoint-index
description: >-
  Builds and queries the endpoint traceability index of a project: which core
  service, hook, view and docs/endpoints markdown sit behind each endpoint, which
  endpoints lack a doc and which docs lack core code. Use when the user runs
  /deck-front-endpoint-index, after editing core services/queries or generating an
  endpoint doc, or asks what is behind an endpoint, hook or view.
disable-model-invocation: true
argument-hint: "[find <text> | pending | uncovered | check]"
allowed-tools: Bash(node *index-endpoints.mjs*), Bash(node *endpoint-find.mjs*)
---

# Deck endpoint index

Determinista, sin LLM. Lee `paths.core` y `paths.endpointDocs` de `.haui-deck/config.json`; sin config usa `src/core` y `docs/endpoints`. Se ejecuta bien desde cualquier subcarpeta del proyecto.

## Instructions

Desde la raíz del proyecto, según `$ARGUMENTS`:

| Pedido | Comando |
| --- | --- |
| (vacío) regenerar | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs"` |
| `check` | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs" --check` (sale 1 si está desactualizado) |
| `find <texto>` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" <texto>` |
| `pending` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --pending` |
| `uncovered` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --uncovered` |

Responde con el resumen o los resultados tal cual. Si `unrecognized` no está vacío, lista esos `archivo:línea`: son llamadas a `Api.<método>(…)` con un path que no es literal y no entran al índice; hay que dejar el path literal.

## Reglas

- `index.yml` y `pending.yml` son salida generada: no se editan ni se abren completos; se consulta con `find`.
- El hook `refresh-index` (instalado por `/deck-core-init`) regenera el índice al editar un `.ts`/`.tsx` de `core`.
- Un service del core debe llamar `Api.<método>('/v2/ruta/{param}')` con el path literal (con versión); es de donde el índice saca el endpoint.
- Un hook de query se reconoce por `export const useXxx`; las vistas se encuentran por el nombre del hook.
- No genera docs (`/deck-front-endpoint-doc`) ni código de core (`/deck-front-core-make`).
