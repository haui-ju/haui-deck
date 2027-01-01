## MODIFIED Requirements

### Requirement: Configuración
`createI18n` SHALL recibir `locales` (lista de idiomas), `defaultLocale` (uno de ellos) y `loaders`, y MUST validarse al crear (también en `loadI18n` y `createI18nProxy`, con un `Error` que nombra la opción y el valor recibido, sin corregir nada en silencio): `locales` una lista no vacía de textos sin repetidos (se guarda una copia congelada), `defaultLocale` uno de ellos, un cargador (función o diccionarios por ámbito) por cada idioma de `locales` y, en los tipos, `Loaders` exige todos los idiomas; `resolveTimeout`, `loadTimeout` y `saveTimeout` enteros entre 1 y 2147483647; `maxAge` de la cookie un número finito mayor que 0. Las demás opciones (`resolve`, `resolveTimeout`, `loadTimeout`, `saveTimeout`, `persist`, `detect`, `htmlLang`, `onError`) SHALL ser opcionales, con `detect` y `htmlLang` en `true`, `resolveTimeout` en 1500 milisegundos, `loadTimeout` en 5000 milisegundos, `saveTimeout` en 10000 milisegundos y sin `persist`. Todo tiempo del paquete SHALL expresarse en milisegundos, y los valores por defecto SHALL definirse en un solo módulo compartido por React y Next.

#### Scenario: Idioma por defecto inexistente
- **WHEN** `defaultLocale` es `fr` y `locales` es `['es', 'en']`
- **THEN** `createI18n` lanza un error que nombra `defaultLocale`

#### Scenario: Sin persist
- **WHEN** se crea sin `persist` y se llama a `setLocale('en')`
- **THEN** no se escribe en cookie, `localStorage` ni `sessionStorage` y no se llama a ninguna función de guardado

#### Scenario: Valores por defecto únicos
- **WHEN** se leen las constantes de valores por defecto del paquete
- **THEN** `resolveTimeout` es 1500, `loadTimeout` es 5000, `saveTimeout` es 10000, `maxAge` es 31536000000 (un año en milisegundos) y el nombre es `locale`

#### Scenario: Tiempos y maxAge inválidos
- **WHEN** `resolveTimeout`, `loadTimeout` o `saveTimeout` es `0`, `-5`, `NaN`, `Infinity` o `1e12`, o `maxAge` es `0`, `-1`, `NaN` o `Infinity`
- **THEN** `createI18n` lanza un error que nombra la opción y el valor

#### Scenario: Locales y cargadores
- **WHEN** falta `locales`, está vacío o repetido, o falta el cargador de un idioma
- **THEN** `createI18n` lanza un error que nombra `locales` o `loaders`, y el array de `locales` se guarda como copia congelada

### Requirement: Formas de `persist`
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge? }`), una función `save`, o `{ storage?, save? }`. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, un año de duración por defecto, `SameSite=Lax` y `Secure` solo cuando `location.protocol` es `https:`. Leer la cookie o el storage MUST NOT lanzar: un valor malformado se trata como ausente. `maxAge` SHALL expresarse en milisegundos, ser un número finito mayor que 0 (`0` no se vuelve un año) y el paquete SHALL convertirlo a segundos solo al escribir `max-age`. Escribir la cookie MUST NOT lanzar (cookies bloqueadas, iframe sin acceso): el idioma se aplica en memoria.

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

#### Scenario: Cookies bloqueadas
- **WHEN** escribir `document.cookie` lanza un `SecurityError` y se llama a `setLocale('en')`
- **THEN** la promesa resuelve `true` y `getLocale()` es `en`; en Next, `createNextInstance` refresca o navega y `NextI18nProvider` monta sin lanzar

### Requirement: Cambio de idioma
`setLocale(locale)` SHALL normalizar el idioma como `matchLocale` (`'EN'` y `'en-US'` dan `en`; si no coincide devuelve `false`), cargar el diccionario (como máximo `loadTimeout`), llamar a `persist.save` si existe, escribir en `persist.storage` si existe y cambiar el idioma, en ese orden, y devolver `true`. Si dos cambios se solapan, SHALL ganar el último: el cambio anterior MUST NOT llamar a `save` si ya hay uno más nuevo, y los `save` SHALL encadenarse (cada uno empieza cuando terminó el anterior). Un `save` que tarda más de `saveTimeout` SHALL darse por fallido y MUST NOT bloquear los siguientes.

#### Scenario: Orden
- **WHEN** `persist` es `{ storage: 'localStorage', save }` y se llama a `setLocale('en')`
- **THEN** `save` se ejecuta antes de escribir `localStorage` y de cambiar el idioma

#### Scenario: Dos cambios seguidos
- **WHEN** se llama a `setLocale('en')` y enseguida a `setLocale('es')`
- **THEN** el idioma final es `es`

#### Scenario: Guardado en orden
- **WHEN** `save('en')` tarda más que `save('es')` y se llama a `setLocale('en')` y, mientras guarda, a `setLocale('es')`
- **THEN** `save('es')` empieza cuando terminó `save('en')` y el idioma y el backend quedan en `es`

#### Scenario: Idioma normalizado
- **WHEN** `locales` es `['es','en']` y se llama a `setLocale('EN')` o `setLocale('en-US')`
- **THEN** devuelve `true` y el idioma es `en`; `setLocale('de')` devuelve `false`

#### Scenario: Carga colgada
- **WHEN** el cargador de `en` nunca resuelve y se llama a `setLocale('en')`
- **THEN** al vencer `loadTimeout` devuelve `false`, llama a `onError` y el idioma no cambia

#### Scenario: Save colgado
- **WHEN** `save` nunca resuelve, vence `saveTimeout` y luego se llama a `setLocale('fr')`
- **THEN** el primero devuelve `false` y el segundo se ejecuta y devuelve `true`

### Requirement: Fallo al guardar
Si `save` lanza un error, `setLocale` MUST mantener el idioma anterior, no escribir en `storage`, registrar el error con `console.error`, llamar a `onError(error, locale)` si existe y devolver `false` sin rechazar. Si `onError` lanza, el error SHALL ignorarse (se muestra con `console.error`) y `setLocale` no rechaza.

#### Scenario: Guardar falla
- **WHEN** el idioma es `es`, `save` lanza un error y se llama a `setLocale('en')`
- **THEN** `getLocale()` sigue siendo `es`, `localStorage` no cambia, la promesa resuelve `false` y `onError` recibe el error

#### Scenario: onError que lanza
- **WHEN** `save` lanza y `onError` también lanza
- **THEN** `setLocale` resuelve `false` sin rechazar

### Requirement: Tiempo máximo de carga del idioma inicial
`createI18n` SHALL aceptar `loadTimeout` (milisegundos, 5000 por defecto). Si el diccionario del idioma inicial tarda más, `ready()` SHALL resolver con `defaultLocale` pintado, llamar a `onError` con un error que nombra `loadTimeout`, y aplicar el idioma inicial cuando termine la carga, salvo que el usuario haya cambiado de idioma mientras tanto. Cada idioma se carga una sola vez (las cargas se comparten) y `ready()` MUST NOT colgar nunca: si es el diccionario de `defaultLocale` el que tarda, `ready()` resuelve al vencer `loadTimeout` con diccionario vacío, avisa a `onError` y el diccionario se aplica cuando llegue. `loadI18n` MUST NOT aceptar esta opción: en Next el diccionario se carga en el servidor.

#### Scenario: Carga lenta
- **WHEN** el idioma guardado es `en`, su diccionario tarda más de `loadTimeout`
- **THEN** `ready()` resuelve con `getLocale()` igual a `defaultLocale`, `onError` recibe el timeout y al terminar la carga `getLocale()` es `en`

#### Scenario: El usuario elige durante la espera
- **WHEN** la carga de `en` está pendiente tras `loadTimeout` y el usuario llama a `setLocale('es')`
- **THEN** al terminar la carga el idioma sigue siendo `es`

#### Scenario: Idioma por defecto
- **WHEN** el idioma inicial es `defaultLocale` y su diccionario carga a tiempo
- **THEN** no llama a `onError` y su cargador se llamó una sola vez

#### Scenario: Idioma por defecto lento o colgado
- **WHEN** el cargador de `defaultLocale` tarda 300 ms con `loadTimeout` de 50, o nunca resuelve
- **THEN** `ready()` resuelve a los 50 ms sin recargar, avisa a `onError`, y si el cargador termina después se aplica el diccionario

### Requirement: Proxy de idioma
`createI18nProxy(config)` de `/next/proxy` SHALL devolver el `proxy` de Next 16 que, si la ruta empieza con un idioma de `locales` (exacto), `_next`, `api`, `/.well-known/` o un archivo con una extensión conocida (lista de imágenes, `.js`, `.css`, `.json`, fuentes, etc.), continúa, y en otro caso redirige (307) a `/<idioma><ruta><query>`. El idioma SHALL ser el de la cookie de `persist` si está en `locales`, luego el de `Accept-Language` (por `q`, ignorando `q=0`; salvo `detect: false`) y por último `defaultLocale`, y MUST salir siempre de `locales`, nunca de un dato de la petición. La ruta MUST reducirse a una sola `/` inicial para que el destino nunca sea otro host (`//evil.com` termina en `/<idioma>/evil.com`). La redirección SHALL llevar `Cache-Control: private, no-store` y `Vary: Cookie, Accept-Language`. Una ruta con punto que no es un archivo (`/user/john.doe`, `/docs/v1.2`) SHALL prefijarse. `createI18nProxy` SHALL validar `locales`, `defaultLocale` y `maxAge` al crearse. El proxy MUST NOT llamar a `resolve`, y SHALL recibir solo `locales`, `defaultLocale`, `persist` y `detect` (`ProxyConfig`) porque `next/root-params` no existe en el proxy. `i18nMatcher` SHALL ser el texto del `matcher` para copiar en `proxy.ts`, con la misma regla de archivos.

#### Scenario: Con idioma
- **WHEN** la ruta es `/en/about`
- **THEN** el proxy continúa sin redirigir

#### Scenario: Por cookie
- **WHEN** la ruta es `/`, la cookie dice `en` y `Accept-Language` es `es`
- **THEN** redirige (307) a `/en`

#### Scenario: Por Accept-Language
- **WHEN** la ruta es `/about?x=1`, no hay cookie y `Accept-Language` es `fr, en;q=0.8`
- **THEN** redirige a `/en/about?x=1`

#### Scenario: Por defecto
- **WHEN** no hay cookie válida ni `Accept-Language` que coincida
- **THEN** redirige a `/<defaultLocale><ruta>`

#### Scenario: Archivos y rutas internas
- **WHEN** la ruta es `/_next/static/a.js`, `/api/x` o `/favicon.ico`
- **THEN** el proxy continúa sin redirigir

#### Scenario: Sin redirección abierta
- **WHEN** la ruta es `//evil.com/x`
- **THEN** la redirección apunta al mismo host, a `/<idioma>/evil.com/x`

#### Scenario: La redirección no se cachea
- **WHEN** el proxy redirige
- **THEN** la respuesta lleva `Cache-Control: private, no-store` y `Vary: Cookie, Accept-Language`

#### Scenario: Rutas con punto que no son archivos
- **WHEN** la ruta es `/user/john.doe` o `/docs/v1.2`
- **THEN** redirige a `/<idioma>/user/john.doe` o `/<idioma>/docs/v1.2`

#### Scenario: well-known
- **WHEN** la ruta es `/.well-known/x`
- **THEN** el proxy continúa sin prefijar

#### Scenario: Config inválida
- **WHEN** `createI18nProxy` recibe `locales` vacío o `defaultLocale` fuera de `locales`
- **THEN** lanza un error que nombra la opción

### Requirement: Enlaces y metadatos por idioma
`localePath(locale, path)`, `stripLocale(locales, path)` y `swapLocale(locales, locale, path)` SHALL construir rutas que empiezan siempre con una sola `/` (o `/<locale>`), conservando query y hash, sin depender de Next. El `Link` de `/next/client` SHALL envolver `next/link` y anteponer el idioma activo (o el de su prop `locale` si está en `locales`), dejando intactas las direcciones con esquema (`https:`, `mailto:`) y las que empiezan con `#` o `?`, y tratando `//host` como ruta interna. `alternates(config, path)` SHALL devolver `{ canonical, languages }` con rutas relativas al idioma de la petición y una entrada por idioma más `x-default` apuntando a `defaultLocale`.

#### Scenario: Ruta con idioma
- **WHEN** se llama `localePath('en', '/about?tab=1#top')`
- **THEN** devuelve `/en/about?tab=1#top`; con `/` devuelve `/en`

#### Scenario: Ruta sospechosa
- **WHEN** se llama `localePath('en', '//evil.com')` o `swapLocale(locales, 'en', '/es//evil.com')`
- **THEN** devuelven `/en/evil.com`

#### Scenario: Quitar el idioma
- **WHEN** se llama `stripLocale(['es','en'], '/en/about?x=1')`
- **THEN** devuelve `/about?x=1`, y `/es` devuelve `/`

#### Scenario: Link con idioma
- **WHEN** el idioma activo es `en` y se renderiza `<Link href="/about">`
- **THEN** el `href` es `/en/about`; con `locale="es"` es `/es/about`; con `https://example.com` no cambia

#### Scenario: Alternates
- **WHEN** el idioma de la URL es `en`, `locales` es `['es','en']`, `defaultLocale` es `es` y se llama `alternates(config, '/about')`
- **THEN** devuelve `canonical` `/en/about` y `languages` `{ es: '/es/about', en: '/en/about', 'x-default': '/es/about' }`

#### Scenario: Link con ancla o query
- **WHEN** la ruta es `/es/about` y se renderiza `<Link href="#faq">` o `<Link href="?tab=1">`
- **THEN** el `href` no cambia (`#faq`, `?tab=1`)

## ADDED Requirements

### Requirement: La elección del usuario gana
`ready()`, la respuesta tardía de `resolve` y la carga tardía del idioma inicial SHALL descartar su resultado si el usuario (o la app con `applyLocale`) ya cambió de idioma desde que empezó `ready()`. Un idioma inicial cuyo cargador falla SHALL caer a `defaultLocale` (con su diccionario) y avisar a `onError`. `getDictionary()` SHALL devolver siempre la misma constante congelada cuando no hay diccionario.

#### Scenario: Respuesta tardía tras elegir
- **WHEN** `resolveTimeout` vence, `resolve` responde `en` a los 80 ms y el usuario llamó a `setLocale('fr')` antes
- **THEN** el idioma sigue siendo `fr`

#### Scenario: setLocale antes de ready
- **WHEN** se llama a `ready()` y enseguida a `await setLocale('en')`
- **THEN** al resolver `ready()` el idioma sigue siendo `en`

#### Scenario: Idioma inicial que falla
- **WHEN** `resolve` devuelve `en` y el cargador de `en` lanza
- **THEN** `ready()` termina con `defaultLocale`, su diccionario y `onError` llamado

### Requirement: Traducción que nunca lanza
`t()` y `t.rich()` MUST NOT lanzar: una entrada del diccionario que no es texto ni un objeto de casos (número, `null`, lista, cíclica), un caso que no es texto o una variable que no se puede convertir a texto SHALL devolver la clave y avisar como clave faltante. Solo SHALL leerse claves propias del diccionario, y `loadScopes` SHALL copiar las claves como propias para que `__proto__` no altere el resultado. Un cargador que no devuelve un objeto plano (`null`, número, lista, texto) SHALL tratarse como fallo de carga y reportarse a `onError`.

#### Scenario: Entradas inválidas
- **WHEN** el diccionario tiene `{ a: null, b: 5, c: { other: null } }` y se llama `t('a')`, `t('b')` o `t('c')`
- **THEN** devuelve la clave sin lanzar

#### Scenario: Prototipo
- **WHEN** un diccionario trae `{"__proto__":{"polluted":"YES"}}`
- **THEN** `t('polluted')` devuelve `polluted`

#### Scenario: Cargador inválido
- **WHEN** el cargador de `en` devuelve `null`, `42`, una lista o un texto y se llama a `setLocale('en')`
- **THEN** devuelve `false` y `onError` recibe el error

### Requirement: Coincidencia de idiomas
`matchLocale(locales, tag)` SHALL preferir la coincidencia exacta (sin distinguir mayúsculas), luego la del mismo idioma con la misma región o escritura, y al final el idioma base (preferiendo el idioma sin región); SHALL ignorar valores que no son texto. Un elemento de `navigator.languages` que no es texto MUST NOT hacer rechazar `ready()`.

#### Scenario: Región antes que el primer idioma igual
- **WHEN** `locales` es `['zh-CN','zh-TW']` y la etiqueta es `zh-Hant-TW`
- **THEN** devuelve `zh-TW`

#### Scenario: Navegador con valores raros
- **WHEN** `navigator.languages` es `[42, null, 'en']`
- **THEN** `ready()` resuelve con idioma `en`
