## MODIFIED Requirements

### Requirement: Idioma inicial
`ready()` SHALL decidir el idioma inicial y cargar su diccionario antes de resolver. Si `resolve` devuelve un idioma de `locales`, SHALL usarlo; si no devuelve nada o no hay `resolve`, SHALL usar la caché de `persist.storage`, luego el idioma del navegador (`detect`) y luego `defaultLocale`; si devuelve un idioma que no está en `locales`, SHALL usar `defaultLocale` sin mirar la caché; si falla o no responde en `resolveTimeout`, SHALL seguir el mismo orden que cuando no devuelve nada (caché, navegador, `defaultLocale`) y llamar a `onError`.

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

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición en este orden: `resolve()` con `resolveTimeout` (un idioma válido manda; `undefined`, `null`, un error o el tiempo agotado siguen; un idioma inexistente da `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (con `detect` distinto de `false`) y `defaultLocale`; SHALL llamar a `onError` cuando `resolve` falla o vence el tiempo, descartar la respuesta tardía, cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge }, save }`, y MUST lanzar un error claro si `persist.storage` no es una cookie.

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

## ADDED Requirements

### Requirement: Tiempo máximo de carga del idioma inicial
`createI18n` SHALL aceptar `loadTimeout` (milisegundos, 5000 por defecto). Si el diccionario del idioma inicial tarda más, `ready()` SHALL resolver con `defaultLocale` pintado, llamar a `onError` con un error que nombra `loadTimeout`, y aplicar el idioma inicial cuando termine la carga, salvo que el usuario haya cambiado de idioma mientras tanto. `loadI18n` MUST NOT aceptar esta opción: en Next el diccionario se carga en el servidor.

#### Scenario: Carga lenta
- **WHEN** el idioma guardado es `en`, su diccionario tarda más de `loadTimeout`
- **THEN** `ready()` resuelve con `getLocale()` igual a `defaultLocale`, `onError` recibe el timeout y al terminar la carga `getLocale()` es `en`

#### Scenario: El usuario elige durante la espera
- **WHEN** la carga de `en` está pendiente tras `loadTimeout` y el usuario llama a `setLocale('es')`
- **THEN** al terminar la carga el idioma sigue siendo `es`

#### Scenario: Idioma por defecto
- **WHEN** el idioma inicial es `defaultLocale`
- **THEN** `ready()` no espera ninguna carga y no llama a `onError`
