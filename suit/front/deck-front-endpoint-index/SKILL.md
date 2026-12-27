---
name: deck-front-endpoint-index
description: >-
  Builds and queries the endpoint traceability index of a project: which core
  service, hook, view and docs/endpoints markdown sit behind each endpoint, which
  endpoints lack a doc and which docs lack core code; also installs the hook that
  refreshes the index on edits, and writes a queries.yml per core folder with
  endpoints (endpoint, service, core, invalidates, usedBy). Use when the user runs /deck-front-endpoint-index,
  after editing core services/queries or generating an endpoint doc, or asks what
  is behind an endpoint, hook or view.
disable-model-invocation: true
argument-hint: "[find <text> | pending | uncovered | check | hook]"
allowed-tools: Bash(node *index-endpoints.mjs*), Bash(node *endpoint-find.mjs*), Bash(node *install-hook.mjs*)
---

# Deck front endpoint index

Determinista, sin LLM. Lee `paths.core` (por defecto `src/core`) y `paths.endpointDocs` (por defecto `docs/endpoints`) de `.haui-deck/config.yaml`. Para escribir (`index-endpoints.mjs`, el hook) exige `paths.approved: true` (`/deck-core-init`); buscar y `--check` no lo exigen. Funciona desde cualquier subcarpeta del proyecto.

## Instructions

Desde la raíz del proyecto, según `$ARGUMENTS`:

| Pedido | Comando |
| --- | --- |
| (vacío) regenerar | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs"` |
| `check` | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs" --check` (sale 1 si está desactualizado) |
| `find <texto>` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" <texto>` |
| `pending` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --pending` |
| `uncovered` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --uncovered` |
| `hook` | `node "${CLAUDE_SKILL_DIR}/scripts/install-hook.mjs"` (registra el hook que regenera el índice al editar `core/`) |

Responde con el resumen o los resultados tal cual. Si `unrecognized` no está vacío, lista esos `archivo:línea`: son llamadas a `Api.<método>(…)` con un path que no es literal y no entran al índice; hay que dejar el path literal.

Cómo usar la traza y por qué no abrir `index.yml`: regla `endpoint-trace.md` (la instala `deck-front-rules`). Cómo se escriben los services: regla `core.md`.
