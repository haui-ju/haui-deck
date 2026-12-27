## Why

F4.23: `make-endpoint-doc.mjs` genera el contrato viejo (`Parámetros de URL`, `Cuerpo`, `Respuesta`, esquemas sueltos). `docs/usage/endpoint.usage.md` §1 define el contrato que lee `endpoint-core`: `## Output` (lo que enviamos) e `## Input` (lo que recibimos), con reglas, nulos y mensajes de error.

## What Changes

- `renderEndpointDoc(spec, endpoint, method, source, { service, now })` escribe: fecha con hora, tabla de datos (servicio, versión, método y path, seguridad, operation id, tags), comentario (`summary` y `description`), `## Output` con `### Query`, `### Path` y `### Body`, `## Input` con un `### [2xx]` por respuesta y `## Errores` con código, cuándo, mensaje del backend y body expandido.
- Las respuestas y el body se aplanan a filas `a.b[].c` con columnas Tipo, Nulo y «Valores / reglas» (enum con `x-enum-varnames`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `default`, `format`).
- El mensaje de cada error sale de `example` o `examples` del `content` o del schema.
- Regenerar sin cambios sigue ignorando la línea de fuente y fecha (ahora con hora).

## Capabilities

### Modified Capabilities
- `endpoint-doc`: estructura del documento y respuestas de error

## Impact

`suit/front/deck-front-endpoint-doc/scripts/make-endpoint-doc.mjs`, `tests/front-rules/endpoint-doc.test.mjs`, `docs/ROADMAP.md` (F4.23).

## Out of scope

- Leer el spec en YAML (se necesita un lector YAML completo; sin dependencias no se puede): sigue en JSON.
- Pedir al usuario los nombres de un enum numérico sin `x-enum-varnames`: lo hace `endpoint-core`.
