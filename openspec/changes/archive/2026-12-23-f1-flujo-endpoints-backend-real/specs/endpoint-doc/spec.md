## ADDED Requirements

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
