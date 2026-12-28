## MODIFIED Requirements

### Requirement: Traducción con ámbito
`useT(ámbito)` y `getT(config, ámbito)` SHALL devolver un `t` (y `t.rich`) con claves relativas al ámbito, tipadas desde `Register`. `useT()`, `useT(null)`, `useT(undefined)`, `useT('')` y `getT(config)` SHALL ser el ámbito raíz: claves sin prefijo y, en los tipos, solo las del diccionario raíz.

#### Scenario: Clave relativa
- **WHEN** existe el ámbito `products` con la clave `header.title` y se llama `useT('products')` y `t('header.title')`
- **THEN** devuelve el texto de la clave completa `products.header.title`

#### Scenario: Ámbito raíz
- **WHEN** se llama `useT()`, `useT(null)`, `useT(undefined)` o `useT('')` y `t('nav.logout')`
- **THEN** devuelve el texto de la clave `nav.logout` del ámbito raíz

#### Scenario: Variables y reglas
- **WHEN** la clave del ámbito tiene `{name}` o reglas numéricas
- **THEN** `t` con ámbito las resuelve igual, también en `t.rich`

#### Scenario: Errores de tipo
- **WHEN** hay `Register` y se escribe `useT('billing.invoicez')` o `t('header.titel')`
- **THEN** no compila

#### Scenario: Sin ámbito
- **WHEN** se llama `useT()` y `t('products.header.title')`
- **THEN** no compila: sin ámbito solo valen las claves del raíz

#### Scenario: Servidor
- **WHEN** un server component llama `await getT(config, 'products')` y `t('header.title')`, o `await getT(config)` y `t('nav.language')`
- **THEN** devuelve el texto del idioma de la petición
