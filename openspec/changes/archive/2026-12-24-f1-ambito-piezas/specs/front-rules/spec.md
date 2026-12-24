## ADDED Requirements

### Requirement: Regla de ámbito
La regla de arquitectura SHALL establecer que todo componente, bloque, hook, lib o store vive en el ancestro común más bajo de quienes lo usan, con una escalera de ámbitos (proyecto, vista, componente, bloque) y ejemplos de su ubicación.

#### Scenario: Hook usado por una sola sección
- **WHEN** un hook de una vista solo lo usa una de sus secciones
- **THEN** la regla indica moverlo a `<sección>/hooks/`

#### Scenario: Hook usado por dos vistas
- **WHEN** un hook lo usan dos vistas
- **THEN** la regla indica `src/hooks/`

### Requirement: Anatomía de componente y bloque
La regla SHALL definir el componente como carpeta con `index.tsx` y, opcionalmente, `components/` recursivo, `blocks/`, `hooks/`, `lib/` y `store/`, y el bloque como unidad mínima (archivo o carpeta con `hooks/`, `lib/`, `store/`) que no contiene componentes ni bloques y pertenece a un solo componente.

#### Scenario: Bloque que necesitan dos componentes
- **WHEN** dos componentes hermanos necesitan el mismo bloque
- **THEN** la regla indica subirlo como componente

### Requirement: Límite de elementos por carpeta
La regla SHALL fijar un máximo de 10 elementos directos por carpeta de código, sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni `core/`.

#### Scenario: Carpeta con demasiados elementos
- **WHEN** una carpeta tiene 11 archivos de código
- **THEN** la regla indica agrupar por tema o mover cada pieza a su ámbito
