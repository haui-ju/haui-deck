---
name: deck-front-endpoint-core
description: >-
  Creates the core folder of one backend endpoint from its docs/endpoints
  markdown: core/<service>/<root>/<version>/…/<action>.<method>/ with types,
  mappers, service, options, query or mutation and invalidate, following the
  project core standard. Stops and asks when two endpoints map to the same
  folder. Use when the user runs /deck-front-endpoint-core, or asks to implement,
  consume or wire an endpoint that already has its endpoint doc.
disable-model-invocation: true
argument-hint: "<servicio> <ruta> [método] | <ruta del doc .md>"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(node *plan-folder.mjs*), Bash(node *index-endpoints.mjs*)
---

# Deck endpoint core

El `.md` del endpoint es el contrato: no se inventan campos que no estén ahí. La carpeta y la acción las decide un script, no tú.

## Instructions

1. Resuelve el doc: `$ARGUMENTS` es `servicio ruta` (o la ruta del `.md` en `docs/endpoints/<servicio>/…`). Si no existe, responde `Ejecuta /deck-front-endpoint-doc` y para.
2. Lee `.haui-deck/config.yaml` (`core`, `services`, `paths.endpointDocs`); si las rutas no están aprobadas (`paths.approved`), detente y pide `/deck-core-init`. Lee el doc completo: método, path, content-type de la respuesta, tablas `## Output` (lo que enviamos) e `## Input` (lo que recibimos).
3. Decide la forma de la respuesta: `array` o `object` para JSON; para un GET de archivo o datos, el formato (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`, `stream`). Si la respuesta es una envoltura con `data`, `items`, `results` o `rows` que contiene un arreglo, es `array`.
4. Corre el script con ese dato:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/plan-folder.mjs" --service <alias> --method <GET|POST|…> --endpoint '<path con {params}>' --returns <array|object|formato>
```

   - `existing: true` → el endpoint ya tiene carpeta (`queries.yml`): reúsala y conserva sus nombres; no la dupliques.
   - `collision` → **para**: muestra qué endpoint ocupa la carpeta, la propuesta (`collision.proposal`) y pregunta; nunca sobrescribas. Con la respuesta, usa ese nombre.
   - `error` (`stream`, OPTIONS) → avisa y no generes nada.
5. Si el proyecto no tiene `@haui-ju/api` y `@haui-ju/query`, indícalo (se instalan con el gestor de paquetes) y la instancia del servicio en `core/instances/`; no la inventes.
6. Crea `<carpeta>/` con las plantillas de [references/templates.md](references/templates.md) (el diseño completo de un recurso está en [references/core-design.md](references/core-design.md)): `input.type`, `input.mapper` (si hay algo que traducir), `output.type`, `output.mapper` (idem), `dictionary` (si hay enum), `service`, `options` + `query` (si `hook` es `query`) o `mutation` (si es `mutation`), `invalidate`.
   - El service llama a la instancia con el **path literal con versión**; `responseType` según el script.
   - Una mutación invalida el recurso que cambia con su `invalidate.ts`.
   - Cada mapper lleva su prueba en `__test__/`.
7. Actualiza `shared/keys.ts` (crea si falta) y el `index.ts` de la carpeta padre (hooks, options, invalidate, tipos y diccionarios; nunca services). El `queries.yml` lo escribe `deck-front-endpoint-index` en el paso siguiente.
8. Corre `node "${CLAUDE_SKILL_DIR}/../deck-front-endpoint-index/scripts/index-endpoints.mjs"` si `deck-front-endpoint-index` está instalada y confirma que el endpoint ya no está en `pending`.
9. Corre lint y type-check del proyecto sobre lo creado.
10. Responde con la lista de archivos creados.

## No hace

- No toca vistas ni stores. No documenta el endpoint (`/deck-front-endpoint-doc`). No edita carpetas de otro endpoint salvo `shared/keys.ts` e `index.ts`.
- No pregunta nombres de hook, service ni tipos: son mecánicos (`use` + acción + último segmento).
