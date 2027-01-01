# core

El `.md` del endpoint es el contrato: no se inventan campos que no estén ahí. La carpeta y la acción las decide un script, no tú.

1. Resuelve el doc: lo que sigue a `core` es `servicio ruta` (o la ruta del `.md` en `<docs.endpoints>/<servicio>/…`). Si no existe, responde `Ejecuta /deck-front-endpoint doc` y para.
2. Lee `.haui-deck/config.yaml` (`paths.core`, o `packages.core` en un Turborepo; `services`; `docs.endpoints`); si las rutas no están aprobadas (`paths.approved`, o `packages.approved` en un Turborepo), detente y pide `/deck-core-init`. Si falta la ruta del core, el script imprime `{ missing, suggestion }`: pregunta al usuario y guárdala (ver «Turborepo» en `SKILL.md`). Lee el doc completo: método, path, content-type de la respuesta, tablas `## Output` (lo que enviamos) e `## Input` (lo que recibimos).
3. Decide la forma de la respuesta: `array` o `object` para JSON; para un GET de archivo o datos, el formato (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`, `stream`). Si la respuesta es una envoltura con `data`, `items`, `results` o `rows` que contiene un arreglo, es `array`.
4. Corre el script con ese dato:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/plan-folder.mjs" --service <alias> --method <GET|POST|…> --endpoint '<path con {params}>' --returns <array|object|formato> [--app <nombre>]
```

   `import` es el módulo desde donde las vistas importan lo que crees (`@core/<…>` en una app normal, `@repo/core/<…>` en un Turborepo): úsalo cuando edites vistas o lo muestres al usuario.

   - `existing: true` → el endpoint ya tiene carpeta (`queries.yml`): reúsala y conserva sus nombres; no la dupliques.
   - `collision` → **para**: muestra qué endpoint ocupa la carpeta, la propuesta (`collision.proposal`) y pregunta; nunca sobrescribas. Con la respuesta, usa ese nombre.
   - `error` (`stream`, OPTIONS) → avisa y no generes nada.
5. **Solo en un Turborepo**, antes de escribir: `node "${CLAUDE_SKILL_DIR}/scripts/core-package.mjs" [--app <nombre>]` informa si falta `packages/core/package.json` (paquete `@repo/core` con `exports`) y la dependencia `"@repo/core": "workspace:*"` en el `package.json` de la app. Muestra al usuario lo que se creará o editará y, con su aprobación, repite con `--write`. Sin aprobación no se toca ningún `package.json`. El core se escribe en `packages/core/src/`, no en la app.
6. Si el proyecto no tiene `@haui-ju/api` y `@haui-ju/query`, indícalo (se instalan con el gestor de paquetes) y la instancia del servicio en `core/instances/`; no la inventes.
7. Crea `<carpeta>/` con las plantillas de [templates.md](templates.md) (el diseño completo de un recurso está en [core-design.md](core-design.md)): `input.type`, `input.mapper` (si hay algo que traducir), `output.type`, `output.mapper` (idem), `dictionary` (si hay enum), `service`, `options` + `query` (si `hook` es `query`) o `mutation` (si es `mutation`), `invalidate`.
   - El service llama a la instancia con el **path literal con versión**; `responseType` según el script.
   - Una mutación invalida el recurso que cambia con su `invalidate.ts`.
   - Cada mapper lleva su prueba en `__test__/`.
8. Actualiza `shared/keys.ts` (crea si falta) y el `index.ts` de la carpeta padre (hooks, options, invalidate, tipos y diccionarios; nunca services). El `queries.yml` lo escribe `index` en el paso siguiente.
9. Corre `node "${CLAUDE_SKILL_DIR}/scripts/index-endpoints.mjs"` y confirma que el endpoint ya no está en `pending`.
10. Corre lint y type-check del proyecto sobre lo creado.
11. Responde con la lista de archivos creados.

## No hace

- No toca vistas ni stores (salvo la dependencia `workspace:*` en el `package.json` de la app, con aprobación). No documenta el endpoint (`doc`). No edita carpetas de otro endpoint salvo `shared/keys.ts` e `index.ts`.
- No pregunta nombres de hook, service ni tipos: son mecánicos (`use` + acción + último segmento).
