## MODIFIED Requirements

### Requirement: Idioma inicial
`ready()` SHALL decidir el idioma inicial y cargar su diccionario antes de resolver. Si `resolve` devuelve un idioma de `locales`, SHALL usarlo (normalizado: sin distinguir mayúsculas y, si no hay exacto, por idioma base, de modo que `pt-BR` da `pt`); si no devuelve nada o no hay `resolve`, SHALL usar la caché de `persist.storage` (normalizada igual), luego el idioma del navegador (`detect`) y luego `defaultLocale`; si devuelve un idioma que no está en `locales`, SHALL usar `defaultLocale` sin mirar la caché; si falla o no responde en `resolveTimeout`, SHALL seguir el mismo orden que cuando no devuelve nada (caché, navegador, `defaultLocale`) y llamar a `onError`.

#### Scenario: El backend manda
- **WHEN** `resolve` devuelve `en` y la cookie `locale` vale `es`
- **THEN** `getLocale()` es `en` después de `ready()`

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined` y `localStorage` tiene `locale=en`
- **THEN** `getLocale()` es `en`

#### Scenario: Idioma inexistente
- **WHEN** `resolve` devuelve `fr` y la cookie vale `en`
- **THEN** `getLocale()` es `defaultLocale`

#### Scenario: Backend lento
- **WHEN** `resolve` tarda más de `resolveTimeout` y `localStorage` tiene `locale=en`
- **THEN** `ready()` resuelve con `en` sin esperar a `resolve` y `onError` recibe un error que nombra `resolveTimeout`

#### Scenario: Respuesta tardía
- **WHEN** `resolve` responde `es` después de que `ready()` terminó con `en`
- **THEN** el idioma pasa a `es` sin llamar a `persist.save`

#### Scenario: Backend con error
- **WHEN** `resolve` lanza un error y no hay idioma guardado ni en el navegador
- **THEN** `getLocale()` es `defaultLocale`, `onError` recibe el error y `ready()` no lanza

#### Scenario: Backend con error e idioma guardado
- **WHEN** `resolve` lanza un error y `localStorage` tiene `locale=en`
- **THEN** `getLocale()` es `en`

#### Scenario: Idioma con región
- **WHEN** `locales` es `['es','pt']` y `resolve` devuelve `pt-BR`
- **THEN** `getLocale()` es `pt`

#### Scenario: Caché en mayúsculas
- **WHEN** la cookie `locale` vale `EN`
- **THEN** `getLocale()` es `en`

#### Scenario: Cookie malformada
- **WHEN** la cookie `locale` vale `%E0%A4%A`
- **THEN** `ready()` resuelve y `getLocale()` es `defaultLocale`

### Requirement: Formas de `persist`
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge? }`), una función `save`, o `{ storage?, save? }`. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, un año de duración por defecto, `SameSite=Lax` y `Secure` solo cuando `location.protocol` es `https:`. Leer la cookie o el storage MUST NOT lanzar: un valor malformado se trata como ausente. `maxAge` SHALL expresarse en milisegundos y el paquete SHALL convertirlo a segundos solo al escribir `max-age`.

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

#### Scenario: Secure en https
- **WHEN** `location.protocol` es `https:` y se llama a `setLocale('en')` con `persist: 'cookie'`
- **THEN** la cookie se escribe con `Secure`; con `http:` no lleva `Secure`

### Requirement: Cambio de idioma
`setLocale(locale)` SHALL cargar el diccionario, llamar a `persist.save` si existe, escribir en `persist.storage` si existe y cambiar el idioma, en ese orden, y devolver `true`. Si dos cambios se solapan, SHALL ganar el último: el cambio anterior MUST NOT llamar a `save` si ya hay uno más nuevo, y los `save` SHALL encadenarse (cada uno empieza cuando terminó el anterior).

#### Scenario: Orden
- **WHEN** `persist` es `{ storage: 'localStorage', save }` y se llama a `setLocale('en')`
- **THEN** `save` se ejecuta antes de escribir `localStorage` y de cambiar el idioma

#### Scenario: Dos cambios seguidos
- **WHEN** se llama a `setLocale('en')` y enseguida a `setLocale('es')`
- **THEN** el idioma final es `es`

#### Scenario: Guardado en orden
- **WHEN** `save('en')` tarda más que `save('es')` y se llama a `setLocale('en')` y, mientras guarda, a `setLocale('es')`
- **THEN** `save('es')` empieza cuando terminó `save('en')` y el idioma y el backend quedan en `es`

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición, normalizando el idioma de `resolve` y el de la cookie (sin distinguir mayúsculas y por idioma base), en este orden: `resolve()` con `resolveTimeout` (un idioma válido manda; `undefined`, `null`, un error o el tiempo agotado siguen; un idioma inexistente da `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (ordenado por `q`; SHALL ignorar `q=0` y valores de `q` no numéricos y tolerar espacios, como `es; q=0.5`) (con `detect` distinto de `false`) y `defaultLocale`; SHALL llamar a `onError` cuando `resolve` falla o vence el tiempo, descartar la respuesta tardía, cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge }, save }`, y MUST lanzar un error claro si `persist.storage` no es una cookie.

#### Scenario: El backend manda
- **WHEN** `resolve` devuelve `en` y la cookie dice `es`
- **THEN** `locale` es `en`

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined` y la cookie dice `en`
- **THEN** `locale` es `en`

#### Scenario: Navegador
- **WHEN** no hay `resolve` ni cookie y `Accept-Language` es `en-US,en;q=0.9`
- **THEN** `locale` es `en`

#### Scenario: Backend lento o roto
- **WHEN** `resolve` tarda más que `resolveTimeout` o lanza un error y la cookie dice `en`
- **THEN** `locale` es `en` y `onError` recibe el error (o uno que nombra `resolveTimeout`)

#### Scenario: Backend lento sin cookie
- **WHEN** `resolve` tarda más que `resolveTimeout`, no hay cookie y `Accept-Language` es `en-US`
- **THEN** `locale` es `en`; con `detect` en `false`, `locale` es `defaultLocale`

#### Scenario: Sin cookie
- **WHEN** `persist.storage` es `localStorage`
- **THEN** `loadI18n` lanza un error que dice que en Next el `storage` debe ser una cookie

#### Scenario: Normalización
- **WHEN** la cookie dice `EN` o `resolve` devuelve `en-US` con `locales` `['es','en']`
- **THEN** `locale` es `en`

#### Scenario: Accept-Language con q cero
- **WHEN** `Accept-Language` es `en;q=0, es;q=0.8` y no hay `resolve` ni cookie
- **THEN** `locale` es `es`

#### Scenario: Accept-Language con espacio
- **WHEN** `Accept-Language` es `es; q=0.5, en; q=0.9`
- **THEN** `locale` es `en`
