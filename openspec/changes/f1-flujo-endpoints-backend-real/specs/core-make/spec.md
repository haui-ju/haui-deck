## ADDED Requirements

### Requirement: Nombre del recurso en paths anidados
La skill SHALL derivar `<recurso>` del último segmento estático del path antes del parámetro final, ignorando el prefijo de tenant `company/{companyId}`, y MUST preguntar al usuario si dos endpoints distintos darían la misma carpeta.

#### Scenario: Path anidado
- **WHEN** se implementa `GET /v2/company/{companyId}/roles/{roleId}`
- **THEN** la carpeta es `core/roles/v2/detail.get/`

#### Scenario: Colisión
- **WHEN** la carpeta resultante ya pertenece a otro path distinto
- **THEN** la skill pregunta antes de crear archivos

### Requirement: Instancia HTTP estándar
Las plantillas de service SHALL usar la librería `lib/api` del proyecto y la skill SHALL ofrecer crearla si no existe.

#### Scenario: Proyecto sin lib/api
- **WHEN** no existe `lib/api` al implementar el primer endpoint
- **THEN** la skill crea `lib/api` con la plantilla antes de crear el service

### Requirement: Validación con backend real
El flujo SHALL completarse sobre un OpenAPI real: documento generado, carpeta de core creada, y el endpoint ausente de `pending`.

#### Scenario: Corrida real
- **WHEN** se ejecutan `/deck-front-endpoint-doc` y `/deck-front-core-make` sobre un endpoint del backend real en `project/example`
- **THEN** `endpoint-find --pending` no lista ese endpoint
