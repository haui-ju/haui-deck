## MODIFIED Requirements

### Requirement: Configuración
`createI18n` SHALL recibir `locales` (lista de idiomas), `defaultLocale` (uno de ellos) y `loaders`, y MUST validarse al crear (también en `loadI18n` y `createI18nProxy`, con un `Error` que nombra la opción y el valor recibido, sin corregir nada en silencio): `locales` una lista no vacía de textos sin repetidos (se guarda una copia congelada), `defaultLocale` uno de ellos, un cargador (función o diccionarios por ámbito) por cada idioma de `locales` y, en los tipos, `Loaders` exige todos los idiomas; `resolveTimeout`, `loadTimeout`, `saveTimeout` y `revalidate.minInterval` enteros entre 1 y 2147483647; `maxAge` de la cookie un número finito mayor que 0; `sameSite` de la cookie `lax`, `strict` o `none`. Las demás opciones (`resolve`, `resolveTimeout`, `revalidate`, `loadTimeout`, `saveTimeout`, `persist`, `detect`, `htmlLang`, `onError`) SHALL ser opcionales, con `detect` y `htmlLang` en `true`, `resolveTimeout` en 500 milisegundos, `revalidate` en `{ minInterval: 60000 }` (`false` lo desactiva), `loadTimeout` en 5000 milisegundos, `saveTimeout` en 10000 milisegundos y sin `persist`. Todo tiempo del paquete SHALL expresarse en milisegundos, y los valores por defecto SHALL definirse en un solo módulo compartido por React y Next.

#### Scenario: Idioma por defecto inexistente
- **WHEN** `defaultLocale` es `fr` y `locales` es `['es', 'en']`
- **THEN** `createI18n` lanza un error que nombra `defaultLocale`

#### Scenario: Sin persist
- **WHEN** se crea sin `persist` y se llama a `setLocale('en')`
- **THEN** no se escribe en cookie, `localStorage` ni `sessionStorage` y no se llama a ninguna función de guardado

#### Scenario: Valores por defecto únicos
- **WHEN** se leen las constantes de valores por defecto del paquete
- **THEN** `resolveTimeout` es 500, `loadTimeout` es 5000, `saveTimeout` es 10000, el intervalo de revalidación es 60000, `maxAge` es 31536000000 (un año en milisegundos) y el nombre es `locale`

#### Scenario: Tiempos y maxAge inválidos
- **WHEN** `resolveTimeout`, `loadTimeout` o `saveTimeout` es `0`, `-5`, `NaN`, `Infinity` o `1e12`, o `maxAge` es `0`, `-1`, `NaN` o `Infinity`
- **THEN** `createI18n` lanza un error que nombra la opción y el valor

#### Scenario: Revalidación y sameSite inválidos
- **WHEN** `revalidate.minInterval` es `0` o `sameSite` es `weird`
- **THEN** `createI18n` lanza un error que nombra `revalidate.minInterval` o `sameSite`; `revalidate: false` y `{ minInterval: 5000 }` son válidos

#### Scenario: Locales y cargadores
- **WHEN** falta `locales`, está vacío o repetido, o falta el cargador de un idioma
- **THEN** `createI18n` lanza un error que nombra `locales` o `loaders`, y el array de `locales` se guarda como copia congelada

### Requirement: Idioma inicial
`ready()` SHALL decidir el idioma inicial y cargar su diccionario antes de resolver, con esta prioridad: un guardado pendiente (ver «Guardado pendiente»), `resolve` (el backend es la fuente de la verdad), la caché de `persist.storage`, el idioma del navegador (`detect`) y `defaultLocale`. Si `resolve` responde en `resolveTimeout` con un idioma de `locales`, SHALL usarlo aunque la caché diga otro (normalizado: sin distinguir mayúsculas y, si no hay exacto, por idioma base, de modo que `pt-BR` da `pt`) y escribirlo en la caché de `persist.storage`; si no devuelve nada (`undefined` o `null`) o no hay `resolve`, SHALL usar la caché (normalizada igual), luego el navegador y luego `defaultLocale`; si devuelve un idioma que no está en `locales`, SHALL usar `defaultLocale` sin mirar la caché; si falla o no responde en `resolveTimeout`, SHALL seguir el mismo orden que cuando no devuelve nada (caché, navegador, `defaultLocale`), llamar a `onError` y reintentar (ver «Reintento de resolve en el cliente»). Con un guardado pendiente MUST NOT llamar a `resolve`.

#### Scenario: El backend manda
- **WHEN** `resolve` devuelve `en` y la cookie `locale` vale `es`
- **THEN** `getLocale()` es `en` después de `ready()` y la cookie `locale` pasa a `en`

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined` y `localStorage` tiene `locale=en`
- **THEN** `getLocale()` es `en`

#### Scenario: Idioma inexistente
- **WHEN** `resolve` devuelve `fr` y la cookie vale `en`
- **THEN** `getLocale()` es `defaultLocale`

#### Scenario: Backend lento
- **WHEN** `resolve` tarda más de `resolveTimeout` (500 ms por defecto) y `localStorage` tiene `locale=en`
- **THEN** `ready()` resuelve con `en` sin esperar a `resolve` y `onError` recibe un error que nombra `resolveTimeout`

#### Scenario: Respuesta tardía
- **WHEN** `resolve` responde `es` después de que `ready()` terminó con `en`
- **THEN** el idioma pasa a `es`, la cookie se actualiza y no se llama a `persist.save`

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

#### Scenario: Pendiente manda sobre el backend
- **WHEN** la cookie `locale-pending` vale `en` y `resolve` devolvería `es`
- **THEN** `getLocale()` es `en` y `resolve` no se llamó

### Requirement: Formas de `persist`
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge?, sameSite? }`), una función `save`, o `{ storage?, save? }`; la forma de `persist` MUST NOT cambiar al mover `resolve` y `save` a archivos aparte. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, un año de duración por defecto, `SameSite=Lax` por defecto y `Secure` cuando `location.protocol` es `https:` o cuando `sameSite` es `'none'`. `sameSite` SHALL aceptar `'lax'`, `'strict'` o `'none'` (`SameSite=None; Secure`, necesario en un iframe de otro sitio, solo funciona en https y en `localhost`) y aplicarse también a la cookie de guardado pendiente. Leer la cookie o el storage MUST NOT lanzar: un valor malformado se trata como ausente. `maxAge` SHALL expresarse en milisegundos, ser un número finito mayor que 0 (`0` no se vuelve un año) y el paquete SHALL convertirlo a segundos solo al escribir `max-age`. Escribir la cookie MUST NOT lanzar (cookies bloqueadas, iframe sin acceso): el idioma se aplica en memoria.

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

#### Scenario: SameSite por defecto
- **WHEN** `persist` es `'cookie'` y se llama a `setLocale('en')`
- **THEN** la cookie lleva `SameSite=Lax` y no lleva `Secure` en `http:`

#### Scenario: SameSite none
- **WHEN** `persist` es `{ storage: { type: 'cookie', sameSite: 'none' } }` y se llama a `setLocale('en')`
- **THEN** la cookie se escribe con `SameSite=None; Secure` aunque la página vaya por `http:`, y la cookie de pendiente lleva los mismos atributos

#### Scenario: SameSite strict
- **WHEN** `sameSite` es `'strict'`
- **THEN** la cookie lleva `SameSite=Strict`

#### Scenario: Cookies bloqueadas
- **WHEN** escribir `document.cookie` lanza un `SecurityError` y se llama a `setLocale('en')`
- **THEN** la promesa resuelve `true` y `getLocale()` es `en`; en Next, `createNextInstance` refresca o navega y `NextI18nProvider` monta sin lanzar

### Requirement: Cambio de idioma
`setLocale(locale)` SHALL normalizar el idioma como `matchLocale` (`'EN'` y `'en-US'` dan `en`; si no coincide devuelve `false`), cargar el diccionario (como máximo `loadTimeout`), llamar a `persist.save` si existe, escribir en `persist.storage` si existe y cambiar el idioma, en ese orden, y devolver `true` cuando el idioma cambió, aunque `save` falle (ver «Fallo al guardar» y «Guardado pendiente»); devuelve `false` si el idioma no existe, si no se pudo cargar en `loadTimeout` o si un cambio más nuevo lo reemplazó. Si dos cambios se solapan, SHALL ganar el último: el cambio anterior MUST NOT llamar a `save` si ya hay uno más nuevo, y los `save` SHALL encadenarse (cada uno empieza cuando terminó el anterior). Un `save` que tarda más de `saveTimeout` SHALL darse por fallido y MUST NOT bloquear los siguientes. Un cambio exitoso SHALL avisar a las demás pestañas por `BroadcastChannel`.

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
- **THEN** el primero devuelve `true` con el idioma aplicado y pendiente de guardar, y el segundo se ejecuta y devuelve `true`

### Requirement: Fallo al guardar
Si `save` lanza un error o vence `saveTimeout`, `setLocale` SHALL aplicar el idioma igual (diccionario, `persist.storage` y `<html lang>`), registrar el error con `console.error`, llamar a `onError(error, locale)` si existe, dejar el idioma como guardado pendiente y devolver `true` sin rechazar. Si `onError` lanza, el error SHALL ignorarse (se muestra con `console.error`) y `setLocale` no rechaza.

#### Scenario: Guardar falla
- **WHEN** el idioma es `es`, `save` lanza un error y se llama a `setLocale('en')`
- **THEN** `getLocale()` es `en`, `localStorage` tiene `locale=en`, la promesa resuelve `true`, `onError` recibe el error e `isPending()` es `true`

#### Scenario: onError que lanza
- **WHEN** `save` lanza y `onError` también lanza
- **THEN** `setLocale` resuelve `true` sin rechazar

### Requirement: Aplicar sin guardar
`applyLocale(locale)` SHALL cambiar el idioma igual que `setLocale` pero MUST NOT llamar a `persist.save`; sí SHALL escribir en `persist.storage` para mantener la caché al día y, por venir de la fuente de la verdad, SHALL borrar un guardado pendiente. MUST NOT avisar a las demás pestañas.

#### Scenario: Idioma del backend
- **WHEN** se llama a `applyLocale('en')` con `persist.save` definido
- **THEN** el idioma es `en`, `save` no se llamó y la cookie vale `en`

#### Scenario: Borra el pendiente
- **WHEN** hay un guardado pendiente y se llama a `applyLocale('it')`
- **THEN** `isPending()` es `false` y la cookie `locale-pending` se borra

### Requirement: Hooks de React
`useT()` SHALL devolver una función `t` y `t.rich` con claves, variables y valores tipados desde `Register`, leyendo el idioma del contexto de `I18nProvider`; `useLocale()` SHALL devolver `{ locale, dir, locales, defaultLocale, pending, setLocale, applyLocale, retrySave }`, con `pending: boolean` (hay un idioma elegido sin guardar en el backend) y `retrySave(): Promise<boolean>` (`true` si ya quedó guardado). Ambos SHALL repintar al cambiar el idioma (`useLocale` también al cambiar `pending`) y MUST lanzar un error claro si no hay `I18nProvider`.

#### Scenario: Texto con `t.rich`
- **WHEN** `t.rich('welcome', { name: 'Ana' }, { name: value => <strong>{value}</strong> })`
- **THEN** el resultado envuelve `Ana` en `<strong>` en cada aparición

#### Scenario: Clave inexistente
- **WHEN** se llama a `t('products.titel')` y la clave no está en `Register`
- **THEN** TypeScript falla en `pnpm typecheck` de `usage/react`

#### Scenario: Sin provider
- **WHEN** `useT()` se usa fuera de `I18nProvider`
- **THEN** lanza un error que nombra a `I18nProvider`

#### Scenario: pending y retrySave
- **WHEN** `save` falla al elegir `en`, el componente que usa `useLocale()` se repinta con `pending` en `true` y luego `save` vuelve a funcionar y se llama a `retrySave()`
- **THEN** `retrySave()` resuelve `true` y el componente se repinta con `pending` en `false`

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición, normalizando el idioma de `resolve` y el de la cookie (sin distinguir mayúsculas y por idioma base), en este orden: un guardado pendiente (la cookie `<nombre>-pending` con un idioma válido, sin llamar a `resolve`), `resolve()` con `resolveTimeout` (500 ms por defecto; un idioma válido manda; `undefined`, `null`, un error o el tiempo agotado siguen; un idioma inexistente da `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (ordenado por `q`; SHALL ignorar `q=0` y valores de `q` no numéricos y tolerar espacios, como `es; q=0.5`) (con `detect` distinto de `false`) y `defaultLocale`; SHALL llamar a `onError` cuando `resolve` falla o vence el tiempo, abortar el `signal` de `resolve` al vencer, cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge, sameSite }, save, resolve, origin, revalidate, dir, routing }`, y MUST lanzar un error claro si `persist.storage` no es una cookie. `origin` SHALL ser `backend` si `resolve` respondió (aunque sin idioma), `fallback` si falló o venció y `local` si el idioma salió del pendiente, de la cookie o de `Accept-Language` sin consultar al backend. `resolve` solo SHALL viajar al cliente si es una server action (`'use server'`); cualquier otra función se descarta. Con `routing` en la config el idioma SHALL salir solo de `routing.url()` (ver «Idioma en la URL (Next)»).

#### Scenario: El backend manda
- **WHEN** `resolve` devuelve `en` y la cookie dice `es`
- **THEN** `locale` es `en` y `origin` es `backend`

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined` y la cookie dice `en`
- **THEN** `locale` es `en`

#### Scenario: Navegador
- **WHEN** no hay `resolve` ni cookie y `Accept-Language` es `en-US,en;q=0.9`
- **THEN** `locale` es `en` y `origin` es `local`

#### Scenario: Backend lento o roto
- **WHEN** `resolve` tarda más que `resolveTimeout` o lanza un error y la cookie dice `en`
- **THEN** `locale` es `en`, `origin` es `fallback` y `onError` recibe el error (o uno que nombra `resolveTimeout`)

#### Scenario: Timeout por defecto y aborto
- **WHEN** `resolve` nunca responde y no se indica `resolveTimeout`
- **THEN** a los 500 ms su `signal` queda abortado y `loadI18n` sigue con la cookie o `Accept-Language`

#### Scenario: Backend lento sin cookie
- **WHEN** `resolve` tarda más que `resolveTimeout`, no hay cookie y `Accept-Language` es `en-US`
- **THEN** `locale` es `en`; con `detect` en `false`, `locale` es `defaultLocale`

#### Scenario: Guardado pendiente
- **WHEN** la cookie `locale-pending` vale `en`, la cookie `locale` vale `es` y `resolve` devolvería `es`
- **THEN** `locale` es `en`, `resolve` no se llama y `origin` es `local`

#### Scenario: Pendiente inválido
- **WHEN** la cookie `locale-pending` vale `xx`
- **THEN** se ignora y `loadI18n` llama a `resolve`

#### Scenario: Solo server actions al cliente
- **WHEN** `resolve` es una función común o una server action
- **THEN** el resultado trae `resolve` solo en el segundo caso

#### Scenario: Revalidación y sameSite
- **WHEN** la config no trae `revalidate` y `persist` trae `sameSite: 'none'`
- **THEN** el resultado trae `revalidate: { minInterval: 60000 }` y `cookie.sameSite` `none`; con `revalidate: false` trae `false`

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

### Requirement: Provider de Next
El `I18nProvider` de `/next/client` SHALL repartir por contexto lo que devuelve `loadI18n`; `setLocale` SHALL llamar a `save` (como mucho 10000 ms), escribir la cookie, avisar a las demás pestañas y ejecutar `router.refresh()` (con `routing`, ver «Idioma en la URL (Next)»), devolviendo `true`; si `save` falla o vence SHALL aplicar el idioma igual, avisar a `onError` y dejarlo como guardado pendiente (ver «Guardado pendiente»); `applyLocale` SHALL escribir la cookie y refrescar sin llamar a `save` y borrar el pendiente; y al montar SHALL corregir la cookie si difiere del idioma recibido. Además SHALL reintentar `resolve` desde el cliente, revalidar y escuchar a las demás pestañas (ver «Reintento de resolve en el cliente» y «Sincronía entre dispositivos y pestañas»).

#### Scenario: Cambio de idioma
- **WHEN** el usuario elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.refresh()`

#### Scenario: `save` falla
- **WHEN** `save` rechaza
- **THEN** `setLocale` devuelve `true`, la cookie queda en `en`, se escribe `locale-pending=en`, `useLocale().pending` es `true` y se refresca

#### Scenario: Otro dispositivo
- **WHEN** el servidor recibe `locale` `en` por `resolve` y la cookie dice `es`
- **THEN** al montar el provider la cookie pasa a `en`

### Requirement: resolve cancelable
`Config.resolve` y `NextConfig.resolve` SHALL recibir `{ signal: AbortSignal }`. En el servidor de Next el paquete SHALL abortar ese signal al vencer `resolveTimeout`; en el navegador MUST NOT abortarlo al vencer `resolveTimeout` (la respuesta tardía se aplica) y solo SHALL abortarlo a los 10000 ms de una consulta en segundo plano. `resolve()` sin parámetros SHALL seguir siendo válido y un rechazo causado por el aborto NO SHALL informarse a `onError` (el timeout ya se informó). El cliente de Next SHALL llamar a la server action sin argumentos (un `AbortSignal` no se puede serializar).

#### Scenario: El timeout aborta el signal
- **WHEN** `resolve` tarda más de `resolveTimeout` milisegundos en `loadI18n`
- **THEN** el `signal` recibido queda abortado y `onError` se llama una sola vez, con el error del timeout

#### Scenario: En el navegador no se aborta
- **WHEN** `resolve` tarda más de `resolveTimeout` en `createI18n`
- **THEN** el `signal` sigue sin abortar, la respuesta tardía se aplica y `onError` recibe solo el error del timeout

#### Scenario: Aborto a los 10 s
- **WHEN** `resolve` no responde nunca en el navegador
- **THEN** su `signal` se aborta a los 10000 ms

#### Scenario: resolve sin parámetros
- **WHEN** `resolve` es `async () => 'en'`
- **THEN** el idioma inicial es `en`

### Requirement: Idioma en la URL (Next)
Con `routing: { url, param? }` en `NextConfig`, `loadI18n` y `getT` SHALL tomar el idioma de `routing.url()` (el getter de `next/root-params`), comparado tal cual con `locales` (`EN` o `en-US` no son idiomas), sin llamar a `resolve` y sin leer cookies ni cabeceras, de modo que la página pueda generarse estática; un idioma que no está en `locales` o `undefined` MUST responder 404 con `notFound()`. `loadI18n` SHALL devolver `routing: true` y `dir`. `localeParams(config)` SHALL devolver `[{ [param]: locale }, …]` (con `param` por defecto `lang`) para `generateStaticParams`. En el cliente, con `routing`, `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.replace` a la misma ruta, query y hash con el idioma nuevo, sin `router.refresh()`; si `save` falla SHALL navegar igual y dejar el idioma como guardado pendiente; un idioma que no está en `locales` SHALL devolver `false` sin navegar. Con `routing` el cliente MUST NOT abrir el canal entre pestañas ni consultar `resolve`: cada pestaña sigue a su URL.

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
- **THEN** `setLocale` devuelve `true`, se navega a `/en/about`, la cookie `locale-pending` vale `en` y `pending` es `true`

#### Scenario: Sin canal con la URL
- **WHEN** el provider monta con `routing` y otra pestaña publica `en` en el canal
- **THEN** no se navega ni se consulta `resolve`

## ADDED Requirements

### Requirement: Guardado pendiente
Si `save` falla o vence `saveTimeout`, el idioma elegido SHALL quedar como pendiente de guardar: se escribe `<nombre>-pending=<idioma>` en el mismo almacenamiento y con los mismos atributos que el idioma (cookie, `localStorage` o `sessionStorage`; sin `storage` solo se recuerda en memoria) y se reintenta `save` al volver la red (`online`), en la próxima carga y con espera creciente de 2000, 10000 y 30000 milisegundos. Todos los reintentos SHALL cancelarse si el usuario elige otro idioma; un `save` correcto SHALL borrar el pendiente. Mientras haya pendiente, `resolve` MUST NOT pisarlo (ni en la carga, ni en un reintento, ni al volver a la pestaña) y el servidor de Next SHALL usar la cookie sin consultar al backend. `useLocale()` SHALL exponer `pending` y `retrySave()`; la instancia, `isPending()` y `retrySave()`. Un valor pendiente que no está en `locales` SHALL ignorarse.

#### Scenario: Pendiente tras un fallo
- **WHEN** `save` rechaza al elegir `en`
- **THEN** la cookie `locale-pending` vale `en`, `getLocale()` es `en`, `isPending()` es `true` y `onError` recibió el error

#### Scenario: Reintentos con espera creciente
- **WHEN** `save` sigue fallando tras elegir `en`
- **THEN** se reintenta a los 2000, 10000 y 30000 ms y después deja de reintentar solo

#### Scenario: Reintento que guarda
- **WHEN** el segundo reintento de `save` funciona
- **THEN** `isPending()` pasa a `false`, la cookie `locale-pending` se borra y no hay más reintentos

#### Scenario: Vuelve la red
- **WHEN** hay un pendiente y la ventana dispara `online`
- **THEN** se llama a `save` con el idioma pendiente

#### Scenario: Próxima carga
- **WHEN** la página carga con `locale-pending=en` y `resolve` devolvería `es`
- **THEN** el idioma es `en`, `resolve` no se llama y se reintenta `save('en')`

#### Scenario: El usuario elige otro idioma
- **WHEN** hay un pendiente `en` y el usuario elige `it` y `save` funciona
- **THEN** los reintentos de `en` se cancelan, `save` solo se volvió a llamar con `it` y no queda pendiente

#### Scenario: retrySave manual
- **WHEN** hay un pendiente y se llama a `retrySave()` dos veces a la vez
- **THEN** comparten un solo `save`; devuelve `true` si guardó y `false` si falló, y con nada pendiente devuelve `true`

#### Scenario: Pendiente ajeno o inválido
- **WHEN** otra pestaña deja `locale-pending=xx`
- **THEN** se ignora

### Requirement: Reintento de resolve en el cliente
Si `resolve` no responde en `resolveTimeout` o falla, el cliente SHALL reintentarla a 1000 ms y luego 3000 ms después, y SHALL aplicar su respuesta (también la tardía de la primera consulta) escribiendo la cookie y cambiando el idioma sin llamar a `save`, salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. Una respuesta sin idioma (`undefined` o `null`) SHALL detener los reintentos sin cambiar nada; agotados los reintentos SHALL quedar el idioma de la caché. En Next, `I18nProvider` SHALL reintentar desde el cliente cuando `loadI18n` devolvió `origin: 'fallback'` y `resolve` es una server action; aplicar SHALL ser escribir la cookie y `router.refresh()`.

#### Scenario: Reintento aplica
- **WHEN** el primer `resolve` falla con la cookie en `en` y el segundo devuelve `it`
- **THEN** `getLocale()` pasa a `it` al segundo 1 y la cookie queda en `it`

#### Scenario: Se rinde
- **WHEN** `resolve` falla siempre
- **THEN** se llama 3 veces en total (la carga y los reintentos a 1 s y a 4 s), `onError` recibe 3 errores y queda el idioma de la cookie

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined`
- **THEN** no se reintenta

#### Scenario: El usuario elige
- **WHEN** el primer `resolve` falla, el usuario elige `en` y el reintento devolvería `it`
- **THEN** el idioma sigue en `en` y no se reintenta

#### Scenario: Next reintenta desde el cliente
- **WHEN** el provider monta con `origin: 'fallback'` y una server action `resolve` que devuelve `en`
- **THEN** a 1000 ms se llama a `resolve()` sin argumentos, la cookie pasa a `en` y se ejecuta `router.refresh()`; con `origin: 'backend'` no se llama

### Requirement: Sincronía entre dispositivos y pestañas
Al volver a la pestaña (`visibilitychange` con la página visible) el paquete SHALL volver a consultar `resolve`, como mucho una vez por `revalidate.minInterval` (60000 ms por defecto, contados desde la carga; `revalidate: false` lo desactiva) y MUST NOT consultarla con un guardado pendiente, sin `resolve` o (en Next) con el idioma en la URL; aplica el idioma nuevo salvo que el usuario haya elegido otro mientras tanto. Las pestañas del mismo navegador SHALL avisarse del idioma elegido con un `BroadcastChannel` llamado `haui-i18n:<nombre de la cookie>`: la pestaña que recibe un idioma de `locales` distinto del suyo lo aplica sin llamar a `save` ni volver a avisar, y lo cuenta como elección del usuario. Un mensaje que no es un idioma válido MUST ignorarse, y sin `BroadcastChannel` (servidor, navegador viejo) todo SHALL funcionar sin error. No hay websockets ni consultas periódicas.

#### Scenario: Volver a la pestaña
- **WHEN** pasa un minuto, el backend ya tiene `en` y la pestaña vuelve a estar visible
- **THEN** se llama a `resolve` una vez y el idioma pasa a `en`; una segunda vuelta inmediata no la llama

#### Scenario: Revalidación desactivada o con otro intervalo
- **WHEN** `revalidate` es `false`, o `{ minInterval: 5000 }` y pasan 5 s
- **THEN** en el primer caso nunca se consulta al volver; en el segundo se consulta

#### Scenario: Con pendiente no se consulta
- **WHEN** hay un guardado pendiente y la pestaña vuelve a estar visible
- **THEN** no se llama a `resolve`

#### Scenario: Elección durante la consulta
- **WHEN** la consulta de `resolve` está en curso, el usuario elige `en` y luego responde `it`
- **THEN** el idioma sigue siendo `en`

#### Scenario: Otra pestaña elige
- **WHEN** otra pestaña publica `en` por el canal
- **THEN** esta pestaña pasa a `en` sin llamar a `save` y sin publicar de vuelta, y una respuesta tardía de `resolve` posterior no la pisa

#### Scenario: Mensajes hostiles
- **WHEN** el canal recibe `xx`, un número, un objeto o el idioma actual
- **THEN** no cambia nada y no lanza

#### Scenario: Sin BroadcastChannel
- **WHEN** el entorno no tiene `BroadcastChannel`
- **THEN** `setLocale` funciona y no lanza
