## ADDED Requirements

### Requirement: Estructura de ejemplo al inicio
`architecture.md` SHALL comenzar con una estructura de ejemplo anotada de un proyecto completo, con el motivo de cada carpeta o archivo clave, y SHALL ser el único árbol de ejemplo del documento.

#### Scenario: Primer contenido
- **WHEN** se abre `architecture.md`
- **THEN** la primera sección es «Estructura de ejemplo» con el árbol anotado

### Requirement: Vistas planas o por dominio
La regla SHALL establecer que las vistas son planas por defecto y se agrupan por dominio solo cuando 2 o más vistas pertenecen al mismo dominio.

#### Scenario: Una vista suelta
- **WHEN** un dominio tiene una sola vista
- **THEN** la vista vive en `views/<feature>/` sin carpeta de dominio

### Requirement: El index lleva código
La regla SHALL establecer que `index` contiene el código de su componente o lib y que solo es barrel en `core/<recurso>/<versión>/` y en colecciones de piezas independientes.

#### Scenario: Lib
- **WHEN** existe `lib/api/index.ts`
- **THEN** contiene la clase `Api` y no solo reexportaciones

### Requirement: Esquemas de formulario
`code-quality.md` SHALL fijar que el esquema Zod de un formulario vive en `schema.ts` junto al componente, exporta `schema` y su tipo inferido.

#### Scenario: Formulario con esquema
- **WHEN** un componente tiene un formulario validado
- **THEN** su esquema está en `schema.ts` en la carpeta del componente
