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

### Requirement: Nombre del recurso en paths anidados
La skill SHALL derivar `<recurso>` según la regla `core.md` del proyecto (ejemplos en `references/templates.md`) y MUST preguntar al usuario si dos endpoints distintos darían la misma carpeta.

#### Scenario: Path anidado
- **WHEN** se implementa `GET /v2/company/{companyId}/roles/{roleId}`
- **THEN** la carpeta es `core/roles/v2/detail.get/`

#### Scenario: Colisión
- **WHEN** la carpeta resultante ya pertenece a otro path distinto
- **THEN** la skill pregunta antes de crear archivos

### Requirement: Instancia HTTP estándar
Las plantillas de service SHALL usar la librería `lib/api` del proyecto y, si no existe, la skill SHALL pedir moverla del catálogo con `/deck-core-add api` antes de crear el service.

#### Scenario: Proyecto sin lib/api
- **WHEN** no existe `lib/api` al implementar el primer endpoint
- **THEN** la skill indica ejecutar `/deck-core-add api` antes de crear el service

### Requirement: Validación con backend real
El flujo SHALL completarse sobre un OpenAPI real: documento generado, carpeta de core creada, y el endpoint ausente de `pending`.

#### Scenario: Corrida real
- **WHEN** se ejecutan `/deck-front-endpoint-doc` y `/deck-front-core-make` sobre un endpoint del backend real en `project/example`
- **THEN** `endpoint-find --pending` no lista ese endpoint
