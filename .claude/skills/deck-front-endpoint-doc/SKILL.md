---
name: deck-front-endpoint-doc
description: >-
  Generates the contract document of backend endpoints (Markdown) from an
  OpenAPI/Swagger spec into docs/endpoints/<service>/<version>/…, the SSOT for
  building core code. Works with Nest, FastAPI, Hono, Express and Django specs.
  Use when the user runs /deck-front-endpoint-doc or gives a Swagger URL plus one or
  more API paths to document.
disable-model-invocation: true
argument-hint: "<servicio> <path> [path ...] [--url <spec>]"
allowed-tools: Bash(node *make-endpoint-doc.mjs*), Bash(node *index-endpoints.mjs*), Read
---

# Deck endpoint doc

## Instructions

1. Argumentos: nombre del servicio, uno o más paths exactos del spec y, si el servicio no está en `services:` de `.haui-deck/config.yaml`, la URL del spec (o UI de Swagger, o archivo local; esa URL manda). Sin `--url` el spec sale de `services:` (se registra con `/deck-front-endpoint-init`). Si falta el servicio, pregunta; no lo adivines.
2. Ejecuta desde la raíz del proyecto, con el path entre comillas simples:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/make-endpoint-doc.mjs" [--url <url>] --service <servicio> --endpoint '/v2/users/{id}' [--method get,put]
```

3. Sin `--method` genera todos los verbos del path. Con `--dry-run` no escribe.
4. Si `notFound` no está vacío: el path no coincide letra por letra con `paths` del spec (nombres de `{param}` incluidos). Revisa el spec; no inventes el path.
5. Lee un `.md` generado y comprueba: los GET no traen Body; están `## Output` e `## Input` con tablas y ejemplo de respuesta, y `## Errores` con mensajes.
6. Si `deck-front-endpoint-index` está instalada, corre `node "${CLAUDE_SKILL_DIR}/../deck-front-endpoint-index/scripts/index-endpoints.mjs"` para actualizar los `queries.yml`; si no, omite este paso.
7. Responde con los archivos escritos (`written`) y los que ya estaban al día (`unchanged`).

- **Regeneración:** si un `.md` ya existe, se regenera conservando lo que haya bajo un encabezado `## Notas` al final; el resto se reemplaza. Una nota manual va siempre ahí. Solo funciona con OpenAPI 3.x (Swagger 2.0 se rechaza con un aviso).
- **Ruta de salida:** `docs/endpoints/<servicio>/<versión>/<path sin versión>/<último>.<método>.md`. Una versión por carpeta; un endpoint en v1 y v2 tiene un archivo en cada una. Path sin versión → `unversioned`. Los `{param}` conservan sus llaves.
- No escribas docs a mano si el script puede leer el spec. No implementes `core` (eso es `/deck-front-endpoint-core`).
