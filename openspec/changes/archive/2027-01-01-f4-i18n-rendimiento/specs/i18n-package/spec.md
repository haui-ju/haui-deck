## ADDED Requirements

### Requirement: Traducción eficiente
`Translate` SHALL compilar cada texto una vez a partes (texto y `{nombre}`) y analizar una vez las claves de reglas numéricas de cada entrada, de modo que llamar a `t` repetidas veces produzca exactamente la misma salida que rellenar el texto en cada llamada. `useT(ámbito)` SHALL devolver el mismo `t` a todos los componentes mientras el idioma y el ámbito sean los mismos, y otro `t` cuando cambie el idioma.

#### Scenario: Salida idéntica con placeholders repetidos y ausentes
- **WHEN** el texto es `{a}-{a}-{b}` y se llama `t('clave', { a: 1 })` dos veces seguidas
- **THEN** ambas devuelven `1-1-` (la variable ausente se pinta vacía)

#### Scenario: Reglas y selector no numérico
- **WHEN** la entrada tiene reglas `=`, `<`, `<=`, `>`, `>=` y `other` y el selector no es un número
- **THEN** las reglas numéricas no aplican y se devuelve `other`

#### Scenario: Clave inexistente o heredada de Object
- **WHEN** se llama `t('constructor')` sin que esa clave exista en el diccionario
- **THEN** devuelve la clave tal cual

#### Scenario: Mismo t entre componentes
- **WHEN** dos componentes llaman a `useT('products')` con el mismo idioma activo
- **THEN** reciben la misma función `t`

#### Scenario: Otro t al cambiar de idioma
- **WHEN** el idioma cambia y se vuelve a llamar a `useT('products')`
- **THEN** recibe una función `t` distinta
