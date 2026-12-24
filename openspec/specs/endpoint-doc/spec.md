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
El documento SHALL contener, en este orden: fuente y fecha, título `[MÉTODO] /path`, resumen, información general, parámetros de path, body (solo POST/PUT/PATCH/DELETE), query, respuesta con ejemplo y esquemas.

#### Scenario: GET sin body
- **WHEN** se genera un GET
- **THEN** el documento no contiene la sección `Cuerpo (Body)`

#### Scenario: Esquemas padre antes que hijo
- **WHEN** la respuesta referencia `User`, que referencia `Role`
- **THEN** `### User` aparece antes que `### Role`

### Requirement: No inventar
El sistema MUST NOT escribir campos que no estén en el spec, y SHALL informar los endpoints no encontrados en `notFound` con código de salida 1.

#### Scenario: Endpoint inexistente
- **WHEN** el path no existe en `paths` del spec
- **THEN** no se escribe archivo y `notFound` lista el path
