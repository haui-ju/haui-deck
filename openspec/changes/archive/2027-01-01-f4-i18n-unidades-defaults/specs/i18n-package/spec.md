## MODIFIED Requirements

### Requirement: Configuración
`createI18n` SHALL recibir `locales` (lista de idiomas), `defaultLocale` (uno de ellos) y `loaders`, y MUST lanzar un error al crearse si `defaultLocale` no está en `locales`. Las demás opciones (`resolve`, `resolveTimeout`, `loadTimeout`, `persist`, `detect`, `htmlLang`, `onError`) SHALL ser opcionales, con `detect` y `htmlLang` en `true`, `resolveTimeout` en 1500 milisegundos, `loadTimeout` en 5000 milisegundos y sin `persist`. Todo tiempo del paquete SHALL expresarse en milisegundos, y los valores por defecto SHALL definirse en un solo módulo compartido por React y Next.

#### Scenario: Idioma por defecto inexistente
- **WHEN** `defaultLocale` es `fr` y `locales` es `['es', 'en']`
- **THEN** `createI18n` lanza un error que nombra `defaultLocale`

#### Scenario: Sin persist
- **WHEN** se crea sin `persist` y se llama a `setLocale('en')`
- **THEN** no se escribe en cookie, `localStorage` ni `sessionStorage` y no se llama a ninguna función de guardado

#### Scenario: Valores por defecto únicos
- **WHEN** se leen las constantes de valores por defecto del paquete
- **THEN** `resolveTimeout` es 1500, `loadTimeout` es 5000, `maxAge` es 31536000000 (un año en milisegundos) y el nombre es `locale`

### Requirement: Formas de `persist`
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge? }`), una función `save`, o `{ storage?, save? }`. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, un año de duración por defecto y `SameSite=Lax`. `maxAge` SHALL expresarse en milisegundos y el paquete SHALL convertirlo a segundos solo al escribir `max-age`.

#### Scenario: Nombre de la cookie
- **WHEN** `persist` es `{ storage: { type: 'cookie', name: 'idioma' } }` y se llama a `setLocale('en')`
- **THEN** `document.cookie` contiene `idioma=en`

#### Scenario: Solo una función
- **WHEN** `persist` es una función y se llama a `setLocale('en')`
- **THEN** se llama a esa función con `en` y no se escribe en ningún `storage`

#### Scenario: maxAge en milisegundos
- **WHEN** `persist` es `{ storage: { type: 'cookie', maxAge: 20000 } }` y se llama a `setLocale('en')`
- **THEN** la cookie se escribe con `max-age=20`

#### Scenario: maxAge por defecto
- **WHEN** `persist` es `'cookie'` y se llama a `setLocale('en')`
- **THEN** la cookie se escribe con `max-age=31536000` (un año)
