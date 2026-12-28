# init

Si el argumento tras `init` es `hook`, salta a «Hook».

1. Si no hay más argumentos, pregunta «¿Qué enlaces deseas agregar?» y espera enlaces (uno por línea) o un JSON `{ alias: enlace }`.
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

Guarda la URL **del spec** que encontró, no la de la página. `doc` la usa desde `services:`.

## Hook

```bash
node "${CLAUDE_SKILL_DIR}/scripts/install-hook.mjs"
```

Copia `assets/hooks/refresh-index.mjs` a `.claude/hooks/haui-refresh-index.mjs` y lo registra en `.claude/settings.json` (idempotente, conserva lo existente). Al editar un `.ts/.tsx` dentro de `paths.core`, el hook corre `index-endpoints.mjs` de esta skill (`.claude/skills/deck-front-endpoint/scripts/`). Si `indexSkill` es `missing`, avisa que la skill no está instalada; mientras tanto el hook no hace nada.

## No hace

- No genera docs ni código (`doc`, `core`).
- No toca `paths` ni otras claves de `config.yaml`.
