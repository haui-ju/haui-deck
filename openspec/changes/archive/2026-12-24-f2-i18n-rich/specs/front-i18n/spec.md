## ADDED Requirements

### Requirement: Variables con renderer
`t.rich(clave, datos, renderers)` SHALL devolver un nodo de React con cada `{variable}` mostrada por su renderer, llamado una vez por cada aparición con el texto de la variable, e insertar como texto las variables sin renderer; los renderers MUST estar tipados solo para variables del texto, y funcionar también con selección y reglas numéricas (`value`).

#### Scenario: Variable repetida
- **WHEN** `welcome` es `Hola {name}, {name}` y el renderer de `name` envuelve el valor en `<strong>`
- **THEN** ambas apariciones se muestran en negrita

#### Scenario: Sin renderer
- **WHEN** no se pasa renderer para `name`
- **THEN** se inserta como texto

#### Scenario: Renderer de otra variable
- **WHEN** se pasa un renderer para `nombre` y el texto solo tiene `{name}`
- **THEN** TypeScript no compila

### Requirement: Partes del texto
`I18n.parts` SHALL devolver el texto resuelto partido en trozos de texto y variables `{ name, value }`, o la clave si no existe.

#### Scenario: Regla numérica
- **WHEN** `items` con 7 resuelve a `{value} productos`
- **THEN** `parts` devuelve `[{ name: 'value', value: '7' }, ' productos']`
