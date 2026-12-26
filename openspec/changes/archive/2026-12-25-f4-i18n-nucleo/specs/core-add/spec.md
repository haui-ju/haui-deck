## MODIFIED Requirements

### Requirement: Catálogo de librerías
El deck SHALL guardar sus librerías en el workspace `project/libs/` con un manifiesto `catalog/<nombre>.json` por librería, de tipo copia (archivos reales bajo `src/`, con `dependencies`/`devDependencies` como nombres de paquete cuya versión sale de su `package.json`, `files`, `requires`, `needs`, `notes`) o de tipo paquete (`"kind": "package"` con el nombre del paquete de `packages/<nombre>/`, cuya versión sale de su `package.json`), y `deck-core-add list` SHALL mostrar las que haya con su descripción; con el catálogo vacío SHALL informar que no hay librerías.

#### Scenario: Listado
- **WHEN** se ejecuta `list` sobre un catálogo con las librerías `a` y `b`
- **THEN** muestra `a` y `b` con su descripción

#### Scenario: Catálogo vacío
- **WHEN** `project/libs/catalog/` no tiene manifiestos y se ejecuta `list`
- **THEN** termina con código 0 e informa que no hay librerías
