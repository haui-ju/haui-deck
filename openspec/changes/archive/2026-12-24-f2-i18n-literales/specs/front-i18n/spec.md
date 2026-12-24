## ADDED Requirements

### Requirement: Sin texto literal en el JSX
Con `libs.i18n` activo, el test `i18n-literals` SHALL fallar si un `.tsx` contiene texto con letras literal dentro de un elemento, en una expresión hija (`&&`, plantilla de texto, ternario) o en los atributos `aria-label`, `aria-description`, `aria-placeholder`, `placeholder`, `title` o `alt`, indicando archivo, línea y texto; MUST omitirse sin `libs.i18n`.

#### Scenario: Texto en un elemento
- **WHEN** un componente contiene `<h1>Usuarios</h1>`
- **THEN** el test falla señalando el archivo, la línea y «Usuarios»

#### Scenario: Texto en un atributo
- **WHEN** un `<input>` tiene `aria-label="Nombre"`
- **THEN** el test falla

#### Scenario: Lo que no es texto de interfaz
- **WHEN** el JSX contiene `×`, `45%`, `className="btn"`, `data-testid="x"` o `{name === 'all' && 1}`
- **THEN** el test no reporta nada

#### Scenario: Sin i18n
- **WHEN** el config no tiene `libs.i18n`
- **THEN** el test se omite

### Requirement: Excepciones configurables
`libs.i18n.literals` SHALL aceptar `allow` (textos permitidos) e `ignore` (prefijos de ruta de `src/` que no se revisan), ambos listas de textos, y la validación MUST rechazar otros tipos.

#### Scenario: Marca permitida
- **WHEN** `allow` contiene `Rupert` y un componente contiene `<em>Rupert</em>`
- **THEN** el test no lo reporta

#### Scenario: Tipo inválido
- **WHEN** `literals.allow` es un texto y no una lista
- **THEN** la validación falla con «literals.allow debe ser una lista de textos» y no se escribe nada

### Requirement: Dependencia del tooling
`install` SHALL copiar el test a `tests/architecture/i18n-literals.test.ts` y avisar en `warnings` si falta `tests/architecture/support.ts`.

#### Scenario: Sin tooling
- **WHEN** no existe `tests/architecture/support.ts`
- **THEN** `warnings` indica ejecutar `/deck-front-tooling`
