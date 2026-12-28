## ADDED Requirements

### Requirement: Traducción con ámbito
`useT(ámbito)` y `getT(config, ámbito)` SHALL devolver una función `t` (y `t.rich`) cuyas claves son relativas al ámbito: `t(clave)` MUST resolverse como la clave completa `ámbito.clave` (o `clave` si el ámbito es `''`), con las mismas variables, selección y reglas que `t` sin ámbito. Con `Register` declarado, el ámbito SHALL ser uno de los ámbitos registrados y las claves SHALL ser solo las de ese ámbito. `useT()` y `getT(config)` sin ámbito MUST seguir aceptando la clave completa.

#### Scenario: Clave relativa
- **WHEN** existe el ámbito `products` con la clave `header.title` y se llama `useT('products')` y `t('header.title')`
- **THEN** devuelve el mismo texto que `useT()` con `t('products.header.title')`

#### Scenario: Ámbito raíz
- **WHEN** se llama `useT('')` y `t('nav.logout')`
- **THEN** devuelve el texto de la clave `nav.logout` del ámbito raíz

#### Scenario: Variables y reglas
- **WHEN** la clave del ámbito tiene `{name}` o reglas numéricas
- **THEN** `t` con ámbito las resuelve igual que `t` sin ámbito, también en `t.rich`

#### Scenario: Errores de tipo
- **WHEN** hay `Register` y se escribe `useT('billing.invoicez')` o `t('header.titel')`
- **THEN** no compila

#### Scenario: Sin ámbito
- **WHEN** se llama `useT()` y `t('products.header.title')`
- **THEN** sigue funcionando igual que antes

#### Scenario: Servidor
- **WHEN** un server component llama `await getT(config, 'products')` y `t('header.title')`
- **THEN** devuelve el texto del idioma de la petición
