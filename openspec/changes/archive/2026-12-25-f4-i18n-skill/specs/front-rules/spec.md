## MODIFIED Requirements

### Requirement: Regla de i18n opcional
`deck-front-rules` SHALL instalar `i18n.md`, que establece que aplica solo si existe `src/i18n/config.ts`, que entonces ningún texto de interfaz va literal en el JSX, que el diccionario vive por ámbito en `<ámbito>/i18n/<locale>.locale.ts` (los textos del componente raíz en `src/i18n-app/`) con el idioma por defecto como fuente, que `useT()` no recibe argumentos y que las claves llevan el prefijo de la carpeta dueña.

#### Scenario: Sin configuración
- **WHEN** no existe `src/i18n/config.ts`
- **THEN** la regla indica que el texto va directo en el JSX

#### Scenario: Con configuración
- **WHEN** existe `src/i18n/config.ts` con `locales: ['es', 'en']`
- **THEN** la regla exige `es.locale.ts` escrito por el usuario y `en.locale.ts` generado

### Requirement: Carga de i18n sin parpadeo
`i18n.md` SHALL establecer que `createI18n` recibe los `loaders` de `generated.ts`, que `setLocale` carga el idioma nuevo antes de cambiar y que `main.tsx` espera `i18n.ready()` antes de pintar dentro del `I18nProvider`.

#### Scenario: Arranque
- **WHEN** se lee la regla
- **THEN** incluye el ejemplo de `main.tsx` con `i18n.ready()` y `I18nProvider`

### Requirement: Claves detect y htmlLang
`i18n.md` SHALL documentar las opciones `detect`, `htmlLang`, `resolve`, `persist` y `onError` de `createI18n`, su valor por defecto y su efecto.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** una tabla describe las opciones de `createI18n`

### Requirement: Regla de textos literales
`i18n.md` SHALL describir qué no puede ir literal en el JSX con una tabla de ejemplos que fallan y su forma correcta, y marcar el test `i18n-literals` como pendiente.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** incluye la tabla de lo que se revisa

### Requirement: Estructura de ejemplo con i18n
La estructura de ejemplo de `architecture.md` SHALL mostrar `src/i18n/` (`config.ts`, `generated.ts`, `locale.map.ts`, `actions/`), `src/i18n-app/` y la carpeta `i18n/` de una vista, y SHALL incluir los alias `@i18n/*` e `@i18n-app/*`.

#### Scenario: Lectura del árbol
- **WHEN** se abre `architecture.md`
- **THEN** el árbol incluye `src/i18n/`, `src/i18n-app/` y los dos alias

## ADDED Requirements

### Requirement: Instancia con estado y rol de mapa
`code-quality.md` SHALL admitir como excepción a «libs = clases estáticas» la instancia con estado que devuelve `createI18n`, y `*.map.ts` como nombre de rol de un mapa de presentación; `state-and-data.md` SHALL admitir el store vanilla dentro de una lib.

#### Scenario: Lectura
- **WHEN** se leen las reglas
- **THEN** la excepción y el rol `*.map.ts` están documentados
