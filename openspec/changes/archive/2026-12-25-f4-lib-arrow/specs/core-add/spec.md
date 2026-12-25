## MODIFIED Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías en `suit/libs/<nombre>/` con un `lib.json` (nombre, versión, descripción, dependencias, archivos `from`/`to`, `requires`, `needs`, `notes`) y sus `files/`, y `deck-core-add list` SHALL mostrarlas con su descripción.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre el catálogo
- **THEN** muestra `api`, `arrow` e `i18n` con su descripción
