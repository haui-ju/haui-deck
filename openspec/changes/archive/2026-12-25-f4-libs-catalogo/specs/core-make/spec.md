## MODIFIED Requirements

### Requirement: Instancia HTTP estándar
Las plantillas de service SHALL usar la librería `lib/api` del proyecto y, si no existe, la skill SHALL pedir moverla del catálogo con `/deck-core-add api` antes de crear el service.

#### Scenario: Proyecto sin lib/api
- **WHEN** no existe `lib/api` al implementar el primer endpoint
- **THEN** la skill indica ejecutar `/deck-core-add api` antes de crear el service
