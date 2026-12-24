# core-make Specification

## Purpose

Crear la carpeta de core de un endpoint a partir de su documento (F1.5, F1.10).

## Requirements

### Requirement: Una carpeta por endpoint
La skill SHALL crear `core/<recurso>/<versión>/<acción>.<método>/` con service, query o mutación, tipos y mapper, usando las plantillas de `references/templates.md`.

#### Scenario: GET de lista
- **WHEN** se implementa `GET /v2/users/list`
- **THEN** se crean `list.get/getUsersList.ts`, `useGetUsersList.ts`, `list.type.ts` y `list.mapper.ts`

### Requirement: El doc es el contrato
La skill MUST NOT inventar campos que no estén en el documento del endpoint y SHALL detenerse con `Ejecuta /deck-front-endpoint-doc` si el documento no existe.

#### Scenario: Doc inexistente
- **WHEN** no existe el `.md` del endpoint
- **THEN** responde `Ejecuta /deck-front-endpoint-doc` y no crea archivos

### Requirement: Path literal en el service
El service SHALL llamar `api.<método>` con el path literal incluida la versión, para que el índice lo trace.

#### Scenario: Traza tras crear
- **WHEN** se crea un endpoint y se corre el índice
- **THEN** el endpoint no aparece en `pending`

### Requirement: No duplicar
La skill SHALL detenerse si ya existe una carpeta cuyo service llama ese método y path.

#### Scenario: Endpoint existente
- **WHEN** `endpoint-find` ya devuelve el endpoint con service
- **THEN** no crea una segunda carpeta e indica la existente
