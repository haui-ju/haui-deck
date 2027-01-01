# index

Determinista, sin LLM. Lee el core (`paths.core`, o `packages.core/src` en un Turborepo) y `docs.endpoints` (por defecto `docs/endpoints`) de `.haui-deck/config.yaml`. Para escribir (`index-endpoints.mjs`) exige `paths.approved: true` (`packages.approved` en un Turborepo; `/deck-core-init`); buscar y `--check` no lo exigen. Si falta la ruta del core imprime `{ missing, suggestion }` (ver «Turborepo» en `SKILL.md`). En un Turborepo `usedBy` recorre las vistas de todas las apps (`workspace.apps`). Funciona desde cualquier subcarpeta del proyecto.

Desde la raíz del proyecto, según lo que sigue a `index`:

| Pedido | Comando |
| --- | --- |
| (vacío) regenerar | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs"` |
| `check` | `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs" --check` (sale 1 si está desactualizado) |
| `find <texto>` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" <texto>` |
| `pending` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --pending` |
| `uncovered` | `node "${CLAUDE_SKILL_DIR}/scripts/endpoint-find.mjs" --uncovered` |

Solo escribe `queries.yml`: uno en la carpeta padre de cada carpeta de endpoint del core (`endpoint`, `service`, `core`, `invalidates`, `usedBy`); no se edita a mano.

Responde con el resumen o los resultados tal cual. Si `unrecognized` no está vacío, lista esos `archivo:línea`: son llamadas a `Api.<método>(…)` con un path que no es literal y no entran al índice; hay que dejar el path literal.

Cómo usar la traza y por qué no recorrer los `queries.yml` a mano: regla `endpoint-trace.md` (la instala `deck-front-rules`). Cómo se escriben los services: regla `core.md`.

El hook que lo regenera al editar `core/` lo instala `/deck-front-endpoint init hook`.
