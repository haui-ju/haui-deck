## MODIFIED Requirements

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
