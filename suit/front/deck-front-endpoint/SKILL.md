---
name: deck-front-endpoint
description: >-
  Endpoint workflow of a frontend project, one subcommand per step: `init`
  registers the backend services (OpenAPI specs) in .haui-deck/config.yaml and
  can install the queries.yml refresh hook; `doc` generates the contract
  markdown of endpoints into docs/endpoints/<service>/<version>/…; `core`
  creates the core folder of one endpoint from its doc; `index` builds and
  queries the endpoint traceability index. Use when the user runs
  /deck-front-endpoint, adds a backend or swagger link, documents or implements
  an endpoint, or asks what is behind an endpoint, hook or view.
disable-model-invocation: true
argument-hint: "init [hook | enlace… | alias enlace…] | doc <servicio> <path…> [--url <spec>] | core <servicio> <ruta> [método] | index [find <texto> | pending | uncovered | check]"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(node *init-services.mjs*), Bash(node *install-hook.mjs*), Bash(node *make-endpoint-doc.mjs*), Bash(node *plan-folder.mjs*), Bash(node *index-endpoints.mjs*), Bash(node *endpoint-find.mjs*)
---

# Deck front endpoint

El orden normal es `init` → `doc` → `core`; `index` consulta y regenera la traza.

## Instructions

1. cwd = raíz del proyecto. El primer argumento de `$ARGUMENTS` es el subcomando; el resto se le pasa tal cual.
2. Según el subcomando, lee su referencia y síguela (`${CLAUDE_SKILL_DIR}` es la carpeta de esta skill, también dentro de las referencias):

| Subcomando | Referencia | Qué hace |
| --- | --- | --- |
| `init` | [references/init.md](references/init.md) | Registra `services:` en `config.yaml` (la carpeta del core es `paths.core`); `init hook` instala el hook de `queries.yml` |
| `doc` | [references/doc.md](references/doc.md) | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` (el contrato) |
| `core` | [references/core.md](references/core.md) | Doc de un endpoint → `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/` |
| `index` | [references/index.md](references/index.md) | Traza core ↔ docs ↔ vistas (`queries.yml`) y consultas |

3. Sin subcomando, o con uno que no está en la tabla, muestra `[init | doc | core | index]` y detente: no lo adivines.
