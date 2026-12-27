---
name: deck-front-endpoint-init
description: >-
  Registers the backend services of a project in .haui-deck/config.yaml
  (services: alias → OpenAPI spec, and core: where the core lives): finds the
  OpenAPI spec behind each docs link, proposes an alias, asks for confirmation
  and writes; with `hook` it also installs the hook that refreshes queries.yml
  on core edits. Use when the user runs /deck-front-endpoint-init, or wants to
  add a backend, swagger or openapi link before generating endpoint docs, or to
  install the refresh hook.
disable-model-invocation: true
argument-hint: "[hook] | [enlace…] | [alias enlace]… | '{ \"alias\": \"enlace\" }'"
allowed-tools: Read, Bash(node *init-services.mjs*), Bash(node *install-hook.mjs*)
---

# Deck endpoint init

## Instructions

Si `$ARGUMENTS` es `hook`, salta a «Hook».

1. Si `$ARGUMENTS` está vacío, pregunta «¿Qué enlaces deseas agregar?» y espera enlaces (uno por línea) o un JSON `{ alias: enlace }`.
2. Ejecuta sin escribir, desde la raíz del proyecto, con los argumentos tal cual (alias, enlaces o JSON entre comillas simples):

```bash
node "${CLAUDE_SKILL_DIR}/scripts/init-services.mjs" <argumentos>
```

3. Muestra una sola tabla con todos los servicios (`alias`, `spec`, `title`) y los que no se pueden guardar con su motivo:

| `status` | Qué decir |
| --- | --- |
| `new` | Se guardará |
| `conflict` | El alias ya existe: pregunta si lo sobrescribes (`--overwrite`) |
| `error` | No responde, no es OpenAPI o es 2.0: no se guarda; sigue con los demás |
| `secret` | El enlace lleva una clave o token: no se guarda en el YAML (se versiona) |

4. Si `monorepo` es `true` y no hay `core`, pregunta dónde vive el core (`packages/common/src/core`); si no, es `src/core`.
5. Pregunta «¿Los alias son correctos? Responde sí o dime cuál cambiar». Si cambia alguno, vuelve al paso 2 con el alias dado.
6. Con el sí, repite el comando con `--write` (y `--core <ruta>` si aplica, `--overwrite` si lo aceptó) y responde con los alias escritos (`written`).

Guarda la URL **del spec** que encontró, no la de la página. `/deck-front-endpoint-doc` la usa desde `services:`.

## Hook

```bash
node "${CLAUDE_SKILL_DIR}/scripts/install-hook.mjs"
```

Copia `assets/hooks/refresh-index.mjs` a `.claude/hooks/haui-refresh-index.mjs` y lo registra en `.claude/settings.json` (idempotente, conserva lo existente). Al editar un `.ts/.tsx` dentro de `paths.core`, el hook corre `index-endpoints.mjs` de `deck-front-endpoint-index`. Si `indexSkill` es `missing`, avisa que esa skill debe instalarse; mientras tanto el hook no hace nada.

## No hace

- No genera docs ni código (`/deck-front-endpoint-doc`, `/deck-front-endpoint-core`).
- No toca `paths` ni otras claves de `config.yaml`.
