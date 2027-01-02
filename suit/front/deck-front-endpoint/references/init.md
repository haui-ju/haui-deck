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

4. El core es `paths.core` (`packages.core` en un Turborepo; lo escribe `/deck-core-init`; un `core:` de raíz de un config antiguo se usa como respaldo). Si `core` es `null` (típico en un monorepo), dile al usuario que defina `paths.core` a mano (por ejemplo `packages/common/src/core`) y `paths.approved: true` antes de escribir; `init` no lo escribe.
5. Pregunta «¿Los alias son correctos? Responde sí o dime cuál cambiar». Si cambia alguno, vuelve al paso 2 con el alias dado.
6. Con el sí, repite el comando con `--write` (y `--overwrite` si lo aceptó) y responde con los alias escritos (`written`). Si `removed` trae `core`, avisa que se eliminó el `core:` de raíz duplicado (ya vale `paths.core`). Si `--write` falla por rutas sin aprobar o sin `paths.core`, muestra el error tal cual.

Guarda la URL **del spec** que encontró, no la de la página. `doc` la usa desde `services:`.

## Hook

```bash
node "${CLAUDE_SKILL_DIR}/scripts/install-hook.mjs"
```

Copia `assets/hooks/refresh-index.mjs` a `.claude/hooks/haui-refresh-index.mjs` y lo registra en `.claude/settings.json` (idempotente, conserva lo existente). Al editar un `.ts/.tsx` dentro del core (`paths.core`, o `packages.core/src` en un Turborepo), el hook corre `index-endpoints.mjs` de esta skill (`.claude/skills/deck-front-endpoint/scripts/`). Si `indexSkill` es `missing`, avisa que la skill no está instalada; mientras tanto el hook no hace nada.

## No hace

- No genera docs ni código (`doc`, `core`).
- No toca `paths` ni otras claves de `config.yaml`; solo elimina el `core:` de raíz antiguo.

`--write` edita `services:` en el texto del config (conserva comentarios y orden) y no lo toca si no hay nada que guardar. Acepta rutas locales con o sin `./`; un alias sin enlace o un JSON mal formado salen como `{ ok: false, error, nota }` sin escribir.
