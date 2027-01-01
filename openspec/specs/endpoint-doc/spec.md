# endpoint-doc Specification

## Purpose

Generar el contrato de un endpoint en Markdown desde OpenAPI (F1.9).

## Requirements

### Requirement: Ruta de salida
El sistema SHALL escribir cada documento en `<endpointDocs>/<servicio>/<versión>/<path sin versión>/<último>.<método>.md`, con una carpeta por versión y `unversioned` si el path no la tiene.

#### Scenario: Path con parámetro final
- **WHEN** se documenta `GET /v2/users/{id}` del servicio `api`
- **THEN** el archivo es `api/v2/users/{id}.get.md`

#### Scenario: Prefijo api
- **WHEN** se documenta `POST /api/v1/agents/narrations`
- **THEN** el archivo es `api/v1/agents/narrations.post.md`

#### Scenario: Sin versión
- **WHEN** se documenta `GET /health`
- **THEN** el archivo es `api/unversioned/health.get.md`

### Requirement: Estructura del documento
El documento SHALL contener, en este orden: fuente y fecha con hora (`YYYY-MM-DD HH:MM:SS`), título `[MÉTODO] /path`, tabla de datos (servicio, versión, método y path, seguridad, operation id, tags), el comentario (`summary` y `description`), `## Output (lo que enviamos)` con `### Query`, `### Path` y `### Body`, `## Input (lo que recibimos)` con un `### [código]` por respuesta 2xx y `## Errores`; las tablas de campos SHALL estar aplanadas (`data[].campo`) con tipo, nulo y «Valores / reglas».

#### Scenario: GET sin body
- **WHEN** se genera un GET
- **THEN** `### Body` dice que un GET no tiene body

#### Scenario: Esquemas padre antes que hijo
- **WHEN** la respuesta referencia `User`, que referencia `Role`
- **THEN** los campos de `Role` aparecen dentro de la tabla de `User` (no hay sección de esquemas aparte)

#### Scenario: Campos anidados
- **WHEN** la respuesta tiene `data` como arreglo de objetos con `id`
- **THEN** la tabla tiene la fila `data[].id`

#### Scenario: Reglas y nombres de enum
- **WHEN** un campo es entero con `enum: [1, 2]` y `x-enum-varnames: [active, inactive]`
- **THEN** «Valores / reglas» muestra ``enum: `1` (active), `2` (inactive)``

#### Scenario: Cabecera
- **WHEN** se genera con el servicio `config` a las 14:32:05
- **THEN** la primera línea contiene `Generado: 2026-01-01 14:32:05` y la tabla de datos `config` y `v2`

### Requirement: Ejemplos y respuestas de error
El documento SHALL usar `example` o el primer valor de `examples` (OpenAPI 3.0 y 3.1) en la columna «Ejemplo» y en el JSON de ejemplo, elegir la variante no nula de `anyOf`/`oneOf`, y listar las respuestas no 2xx en `## Errores` con código, cuándo (descripción), mensaje del backend (de `example` o `examples`; `—` si no hay) y body, expandiendo el schema del body bajo `### <Nombre>`.

#### Scenario: OpenAPI 3.1 con examples
- **WHEN** un parámetro declara `examples: [7]`
- **THEN** la columna «Ejemplo» muestra `7`

#### Scenario: Respuestas de error
- **WHEN** el endpoint declara `404` y `422`
- **THEN** `## Errores` incluye ambos códigos

#### Scenario: Mensaje del error
- **WHEN** el `404` trae el ejemplo `{ "message": "Company not found" }`
- **THEN** la fila del `404` muestra `Company not found` y su body `Err`

#### Scenario: Sin mensaje
- **WHEN** un `500` no declara contenido
- **THEN** la fila muestra `—` en mensaje y en body

### Requirement: No inventar
El sistema MUST NOT escribir campos que no estén en el spec, y SHALL informar los endpoints no encontrados en `notFound` con código de salida 1.

#### Scenario: Endpoint inexistente
- **WHEN** el path no existe en `paths` del spec
- **THEN** no se escribe archivo y `notFound` lista el path

### Requirement: Solo OpenAPI 3.x
El sistema MUST rechazar un documento que no sea OpenAPI 3.x (por ejemplo Swagger 2.0) indicando la versión encontrada, sin escribir archivos.

#### Scenario: Swagger 2.0
- **WHEN** el spec declara `swagger: "2.0"`
- **THEN** el comando falla con un mensaje que menciona `Swagger 2.0` y `OpenAPI 3.x`, y no se crea `docs/`

### Requirement: Regenerar sin perder notas
Al regenerar un documento existente el sistema SHALL conservar todo lo que esté bajo un encabezado `## Notas` y SHALL NOT reescribir el archivo si solo cambió la línea de fuente y fecha.

#### Scenario: Nota manual
- **WHEN** el documento tiene `## Notas` con texto del usuario y el contrato no cambió
- **THEN** el comando informa el archivo como `unchanged` y la nota sigue ahí

### Requirement: Escribir solo con rutas aprobadas
`make-endpoint-doc` SHALL negarse a escribir documentos mientras `paths.approved` no sea `true` (en un Turborepo, `packages.approved`), pidiendo `/deck-core-init`; con `--dry-run` SHALL seguir funcionando; la carpeta de salida por defecto SHALL ser `docs.endpoints` del config (o `paths.endpointDocs` de un config antiguo, o `docs/endpoints`), relativa a la raíz del proyecto.

#### Scenario: Sin init
- **WHEN** no existe `.haui-deck/config.yaml` y se genera un doc sin `--dry-run`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Dry run
- **WHEN** las rutas no están aprobadas y se usa `--dry-run`
- **THEN** informa lo que escribiría sin error

#### Scenario: Turborepo sin aprobar
- **WHEN** hay `workspace` y `packages.approved` es `false`
- **THEN** termina con error que menciona `packages.approved` y no crea `docs/`

### Requirement: Spec desde services
Sin `--url`, `make-endpoint-doc.mjs` SHALL leer el spec de `services.<servicio>.spec` en `.haui-deck/config.yaml`; si el servicio no está, MUST fallar con un mensaje que sugiere `/deck-front-endpoint init`; con `--url`, esa URL manda.

#### Scenario: Servicio desconocido
- **WHEN** se ejecuta con `--service nada` y sin `--url`
- **THEN** el error nombra `services:` y `/deck-front-endpoint init`

### Requirement: Contratos en la raíz del Turborepo
En un Turborepo los documentos SHALL escribirse en `docs.endpoints` de la raíz aunque el comando se ejecute desde la carpeta de una app.

#### Scenario: Desde una app
- **WHEN** se ejecuta desde `apps/web` con `docs.endpoints: docs/endpoints`
- **THEN** `written` contiene `docs/endpoints/users/v2/users/list.get.md` y no existe `apps/web/docs`
