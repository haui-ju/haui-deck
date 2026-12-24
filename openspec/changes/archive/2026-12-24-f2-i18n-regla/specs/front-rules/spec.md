## ADDED Requirements

### Requirement: Regla de i18n opcional
`deck-front-rules` SHALL instalar `i18n.md`, que establece que aplica solo si el config tiene `libs.i18n`, que entonces ningún texto de interfaz va literal en el JSX, que el diccionario vive por ámbito en `<ámbito>/i18n/<locale>.locale.ts` con el idioma principal como fuente, y que `useT` se importa de `@hooks/useT` sin ser global.

#### Scenario: Sin configuración
- **WHEN** el config no tiene `libs.i18n`
- **THEN** la regla indica que el texto va directo en el JSX y que no existen los archivos de i18n

#### Scenario: Con configuración
- **WHEN** el config tiene `libs.i18n { locales: ["es","en"], main: "es" }`
- **THEN** la regla exige `es.locale.ts` escrito por el usuario y `en.locale.ts` generado

### Requirement: Formas de valor del diccionario
La regla SHALL definir cuatro formas: texto, inserción de valores con `{nombre}` repetible, selección por valor exacto con `other`, y reglas numéricas con operadores `=`, `<`, `<=`, `>`, `>=` evaluadas de arriba hacia abajo con `{value}` y `other`.

#### Scenario: Regla numérica
- **WHEN** `items` define `=0`, `=1` y `>10`
- **THEN** `t('items', 0)` usa el texto de `=0` y `t('items', 12)` el de `>10`

### Requirement: Carga de idiomas
La regla SHALL establecer que el idioma principal se incluye en el bundle y los demás se cargan bajo demanda.

#### Scenario: Cambio de idioma
- **WHEN** el usuario cambia a `en`
- **THEN** `en.locale.ts` se carga en ese momento
