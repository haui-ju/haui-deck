# i18n-package Specification

## Purpose

Comportamiento del paquete `@haui-ju/i18n` (`project/libs/packages/i18n`): idioma inicial decidido por el backend, guardado con `persist`, traducción con diccionarios por ámbito y los hooks de React (F4.15).

## Requirements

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

### Requirement: Aplicar sin guardar
`applyLocale(locale)` SHALL cambiar el idioma igual que `setLocale` pero MUST NOT llamar a `persist.save`; sí SHALL escribir en `persist.storage` para mantener la caché al día.

#### Scenario: Idioma del backend
- **WHEN** se llama a `applyLocale('en')` con `persist.save` definido
- **THEN** el idioma es `en`, `save` no se llamó y la cookie vale `en`

### Requirement: `<html lang>`
Con `htmlLang` en `true`, el paquete SHALL mantener `document.documentElement.lang` igual al idioma activo; con `false` MUST NOT tocarlo.

#### Scenario: Cambio de idioma
- **WHEN** `htmlLang` es `true` y se llama a `setLocale('en')`
- **THEN** `document.documentElement.lang` es `en`

### Requirement: Traducción
La traducción SHALL insertar valores en `{nombre}`, elegir por valor exacto con `other` de respaldo, aplicar reglas numéricas (`=`, `<`, `<=`, `>`, `>=`) de arriba hacia abajo con `{value}`, y devolver la clave si no existe. Una variable ausente, `undefined` o `null` MUST pintarse como texto vacío (sin dejar `{nombre}`); `0` y el texto vacío SHALL pintarse.

#### Scenario: Variable ausente
- **WHEN** el texto es `Vas a eliminar {name}.` y no llega `name`
- **THEN** el resultado es `Vas a eliminar .`

#### Scenario: Valor cero
- **WHEN** el texto es `{count} cosas` y `count` es `0`
- **THEN** el resultado es `0 cosas`

#### Scenario: Reglas numéricas
- **WHEN** las reglas son `=0`, `=1`, `<=10` y `>10` y el valor es 7
- **THEN** se elige la regla `<=10` y `{value}` vale 7

### Requirement: Diccionarios por ámbito
`loadScopes` SHALL cargar bajo demanda y una sola vez los diccionarios de un idioma, y las claves del conjunto SHALL ser `<prefijo>.<clave>`, o la clave sola si el prefijo es `''`. El diccionario del idioma pedido SHALL estar cargado antes de que `setLocale` cambie el idioma (sin parpadeo).

#### Scenario: Prefijo
- **WHEN** el ámbito `products` tiene la clave `header.title`
- **THEN** la clave completa es `products.header.title`

#### Scenario: Carga única
- **WHEN** se pide dos veces el mismo idioma
- **THEN** cada cargador se ejecuta una sola vez

### Requirement: Entradas del paquete
`@haui-ju/i18n` SHALL exponer la entrada `.` (`createI18n`, `loadScopes` y los tipos, sin importar `react` ni `next`), `/react` (`I18nProvider`, `useT`, `useLocale`), `/next` (`loadI18n`, `getT`, `localeParams`, `alternates`), `/next/client` (`I18nProvider`, `Link`, `useLocalePath`) y `/next/proxy` (`createI18nProxy`, `i18nMatcher`), con `next` como peer opcional, y `dist/react.mjs` y `dist/next-client.mjs` MUST empezar con `'use client'`.

#### Scenario: Núcleo sin React
- **WHEN** se compila la entrada `.`
- **THEN** `dist/index.mjs` no importa `react` ni `next`

#### Scenario: Entrada de cliente
- **WHEN** se ejecuta `pnpm build` en `project/libs/packages/i18n`
- **THEN** la primera línea de `dist/react.mjs` y de `dist/next-client.mjs` es `'use client'`

#### Scenario: Entrada de servidor
- **WHEN** se compila la entrada `/next`
- **THEN** `dist/next.mjs` no empieza con `'use client'` e importa `next/headers`

#### Scenario: Entrada del proxy
- **WHEN** se compila la entrada `/next/proxy`
- **THEN** `dist/next-proxy.mjs` no empieza con `'use client'`, importa `next/server` y no importa `next/headers`

### Requirement: Hooks de React
`useT()` SHALL devolver una función `t` y `t.rich` con claves, variables y valores tipados desde `Register`, leyendo el idioma del contexto de `I18nProvider`; `useLocale()` SHALL devolver `{ locale, locales, defaultLocale, setLocale, applyLocale }`. Ambos SHALL repintar al cambiar el idioma y MUST lanzar un error claro si no hay `I18nProvider`.

#### Scenario: Texto con `t.rich`
- **WHEN** `t.rich('welcome', { name: 'Ana' }, { name: value => <strong>{value}</strong> })`
- **THEN** el resultado envuelve `Ana` en `<strong>` en cada aparición

#### Scenario: Clave inexistente
- **WHEN** se llama a `t('products.titel')` y la clave no está en `Register`
- **THEN** TypeScript falla en `pnpm typecheck` de `usage/react`

#### Scenario: Sin provider
- **WHEN** `useT()` se usa fuera de `I18nProvider`
- **THEN** lanza un error que nombra a `I18nProvider`

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición, normalizando el idioma de `resolve` y el de la cookie (sin distinguir mayúsculas y por idioma base), en este orden: `resolve()` con `resolveTimeout` (un idioma válido manda; `undefined`, `null`, un error o el tiempo agotado siguen; un idioma inexistente da `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (ordenado por `q`; SHALL ignorar `q=0` y valores de `q` no numéricos y tolerar espacios, como `es; q=0.5`) (con `detect` distinto de `false`) y `defaultLocale`; SHALL llamar a `onError` cuando `resolve` falla o vence el tiempo, descartar la respuesta tardía, cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge }, save }`, y MUST lanzar un error claro si `persist.storage` no es una cookie. Con `routing` en la config el idioma SHALL salir solo de `routing.url()` (ver «Idioma en la URL (Next)»).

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

#### Scenario: Sin routing
- **WHEN** la config no trae `routing`
- **THEN** `loadI18n` decide el idioma como arriba y devuelve `routing` en `false`

### Requirement: Traducción en server components
`getT(config)` SHALL devolver la función de traducción (`t` y `t.rich`) del idioma de la petición, con las mismas claves tipadas que `useT`, compartiendo el resultado de `loadI18n` de la misma petición.

#### Scenario: Texto en servidor
- **WHEN** un server component llama a `await getT(config)` y luego `t('products.header.title')`
- **THEN** devuelve el texto en el idioma de la petición

### Requirement: Provider de Next
El `I18nProvider` de `/next/client` SHALL repartir por contexto lo que devuelve `loadI18n`; `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.refresh()` (con `routing`, ver «Idioma en la URL (Next)»), devolviendo `true`; si `save` falla SHALL devolver `false` sin escribir la cookie ni refrescar; `applyLocale` SHALL escribir la cookie y refrescar sin llamar a `save`; y al montar SHALL corregir la cookie si difiere del idioma recibido.

#### Scenario: Cambio de idioma
- **WHEN** el usuario elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.refresh()`

#### Scenario: `save` falla
- **WHEN** `save` rechaza
- **THEN** `setLocale` devuelve `false`, la cookie no cambia y no se refresca

#### Scenario: Otro dispositivo
- **WHEN** el servidor recibe `locale` `en` por `resolve` y la cookie dice `es`
- **THEN** al montar el provider la cookie pasa a `en`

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

### Requirement: resolve cancelable
`Config.resolve` y `NextConfig.resolve` SHALL recibir `{ signal: AbortSignal }`; al vencer `resolveTimeout` el paquete SHALL abortar ese signal. `resolve()` sin parámetros SHALL seguir siendo válido y un rechazo causado por el aborto NO SHALL informarse a `onError` (el timeout ya se informó).

#### Scenario: El timeout aborta el signal
- **WHEN** `resolve` tarda más de `resolveTimeout` milisegundos
- **THEN** el `signal` recibido queda abortado y `onError` se llama una sola vez, con el error del timeout

#### Scenario: resolve sin parámetros
- **WHEN** `resolve` es `async () => 'en'`
- **THEN** el idioma inicial es `en`

### Requirement: Parámetros propios en las plantillas
`Translate` SHALL usar solo parámetros propios del objeto recibido (`Object.hasOwn`); un `{nombre}` que no sea propio SHALL rendirse vacío, tanto al rellenar como en las partes.

#### Scenario: Nombres del prototipo
- **WHEN** el texto es `{constructor}|{toString}|{__proto__}|{name}` y se pasa `{ name: 'Ana' }`
- **THEN** el resultado es `|||Ana`

### Requirement: Dirección del texto
El paquete SHALL exponer `directionOf(locale)`, que devuelve `'rtl'` para los idiomas base `ar`, `he`, `fa`, `ur`, `ps`, `sd`, `ug`, `yi`, `dv` y `ckb` y `'ltr'` para los demás; si la etiqueta trae una subetiqueta de escritura, SHALL mandar la escritura (`Arab`, `Hebr`, `Thaa`, `Syrc` y `Nkoo` son `'rtl'`). Con `htmlLang` en `true`, el paquete SHALL mantener `document.documentElement.dir` igual a la dirección del idioma activo; con `false` MUST NOT tocarlo. `useLocale()` SHALL devolver `dir` y `loadI18n` SHALL incluir `dir` en su resultado.

#### Scenario: Idiomas de derecha a izquierda
- **WHEN** se llama a `directionOf` con `ar`, `he`, `fa` o `ur`
- **THEN** devuelve `'rtl'`

#### Scenario: Idiomas de izquierda a derecha
- **WHEN** se llama a `directionOf` con `es`, `en`, `ja` o `zh`
- **THEN** devuelve `'ltr'`

#### Scenario: Subetiqueta de escritura
- **WHEN** se llama a `directionOf('ku-Arab')`
- **THEN** devuelve `'rtl'`

#### Scenario: `<html dir>` sigue al idioma
- **WHEN** `htmlLang` es `true` y se llama a `setLocale('ar')`
- **THEN** `document.documentElement.dir` es `rtl`

#### Scenario: `htmlLang` en false no toca dir
- **WHEN** `htmlLang` es `false` y se cambia de idioma
- **THEN** `document.documentElement.dir` no cambia

#### Scenario: dir en React y en Next
- **WHEN** el idioma activo cambia de `es` a `ar`
- **THEN** `useLocale().dir` pasa de `ltr` a `rtl`, y `loadI18n` devuelve `dir` igual a `directionOf` del idioma de la petición

### Requirement: Claves faltantes
`Config` y `NextConfig` SHALL aceptar `onMissingKey?: (key, locale) => void`. Cuando una traducción pide una clave que no existe, el paquete SHALL devolver la clave sin cambios y avisar una sola vez por clave e idioma: con `console.warn` en desarrollo (`NODE_ENV` distinto de `production`) y, si `onMissingKey` existe, llamándolo siempre (también en producción). Aplica a `useT`, `I18n.translator()`, `I18n.parts()` y `getT`. Un `onMissingKey` que lanza MUST NOT romper la traducción. El traductor compartido de `useT` SHALL seguir siendo el mismo para el mismo diccionario, ámbito e instancia.

#### Scenario: Aviso único
- **WHEN** se llama cinco veces a `t('clave.que.no.existe')` en desarrollo
- **THEN** devuelve la clave las cinco veces y `console.warn` se llama una vez

#### Scenario: Otro idioma vuelve a avisar
- **WHEN** la misma clave falta en `es` y luego en `en`
- **THEN** se avisa una vez por cada idioma

#### Scenario: Callback en producción
- **WHEN** `NODE_ENV` es `production` y falta una clave con `onMissingKey` configurado
- **THEN** se llama `onMissingKey(key, locale)` una vez y no se llama a `console.warn`

#### Scenario: Clave existente
- **WHEN** se pide una clave que existe
- **THEN** no se avisa ni se llama a `onMissingKey`

#### Scenario: Server components
- **WHEN** `getT(config)` traduce una clave inexistente
- **THEN** avisa una vez por clave e idioma y llama a `config.onMissingKey(key, locale)`

### Requirement: Idioma en la URL (Next)
Con `routing: { url, param? }` en `NextConfig`, `loadI18n` y `getT` SHALL tomar el idioma de `routing.url()` (el getter de `next/root-params`), comparado tal cual con `locales` (`EN` o `en-US` no son idiomas), sin llamar a `resolve` y sin leer cookies ni cabeceras, de modo que la página pueda generarse estática; un idioma que no está en `locales` o `undefined` MUST responder 404 con `notFound()`. `loadI18n` SHALL devolver `routing: true` y `dir`. `localeParams(config)` SHALL devolver `[{ [param]: locale }, …]` (con `param` por defecto `lang`) para `generateStaticParams`. En el cliente, con `routing`, `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.replace` a la misma ruta, query y hash con el idioma nuevo, sin `router.refresh()`; si `save` falla SHALL devolver `false` sin navegar; un idioma que no está en `locales` SHALL devolver `false` sin navegar.

#### Scenario: Idioma de la URL
- **WHEN** `routing.url()` devuelve `en` y `resolve` devolvería `es`
- **THEN** `locale` es `en`, `resolve` no se llama y no se leen cookies ni cabeceras

#### Scenario: Idioma inexistente
- **WHEN** `routing.url()` devuelve `xx`, `EN` o `undefined`
- **THEN** `loadI18n` llama a `notFound()`

#### Scenario: Parámetros estáticos
- **WHEN** `locales` es `['es','en']` y `routing.param` no se indica
- **THEN** `localeParams(config)` devuelve `[{ lang: 'es' }, { lang: 'en' }]`

#### Scenario: Cambio de idioma con la URL
- **WHEN** el usuario está en `/es/about?tab=1#top` y elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.replace('/en/about?tab=1#top')` sin `router.refresh()`

#### Scenario: Cambio fallido con la URL
- **WHEN** `save` rechaza con `routing` activo
- **THEN** `setLocale` devuelve `false` y no se navega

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
