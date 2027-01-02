# i18n-package Specification

## Purpose

Comportamiento del paquete `@haui-ju/i18n` (`project/libs/packages/i18n`): idioma inicial decidido por el backend, guardado con `persist`, traducción con diccionarios por ámbito y los hooks de React (F4.15).

## Requirements

### Requirement: Configuración
`createI18n` SHALL recibir `locales` (lista de idiomas), `defaultLocale` (uno de ellos) y `loaders`, y MUST validarse al crear (también en `loadI18n` y `createI18nProxy`, con un `Error` que nombra la opción y el valor recibido, sin corregir nada en silencio): `locales` una lista no vacía de etiquetas de idioma válidas (`Intl.getCanonicalLocales`: `pt_BR` se rechaza con un mensaje que pide `pt-BR`) sin repetidos (se guarda una copia congelada), `persist` con una forma válida (ver «Formas de `persist`»), `dev` un booleano, `defaultLocale` uno de ellos, un cargador (función o diccionarios por ámbito) por cada idioma de `locales` y, en los tipos, `Loaders` exige todos los idiomas; `resolveTimeout`, `loadTimeout`, `saveTimeout` y `revalidate.minInterval` enteros entre 1 y 2147483647; `maxAge` de la cookie un número finito mayor que 0 (uno menor a 1000 ms avisa con `console.warn` una vez por valor: probable error de unidades); `sameSite` de la cookie `lax`, `strict` o `none`. Las demás opciones (`resolve`, `resolveTimeout`, `revalidate`, `loadTimeout`, `saveTimeout`, `persist`, `detect`, `htmlLang`, `onError`, `onMissingKey`, `dev`) SHALL ser opcionales, con `detect` y `htmlLang` en `true`, `resolveTimeout` en 500 milisegundos, `revalidate` en `{ minInterval: 60000 }` (`false` lo desactiva), `loadTimeout` en 5000 milisegundos, `saveTimeout` en 10000 milisegundos `dev` en `false` y sin `persist`. Todo tiempo del paquete SHALL expresarse en milisegundos, y los valores por defecto SHALL definirse en un solo módulo compartido por React y Next.

#### Scenario: Idioma por defecto inexistente
- **WHEN** `defaultLocale` es `fr` y `locales` es `['es', 'en']`
- **THEN** `createI18n` lanza un error que nombra `defaultLocale`

#### Scenario: Sin persist
- **WHEN** se crea sin `persist` y se llama a `setLocale('en')`
- **THEN** no se escribe en cookie, `localStorage` ni `sessionStorage` y no se llama a ninguna función de guardado

#### Scenario: Valores por defecto únicos
- **WHEN** se leen las constantes de valores por defecto del paquete
- **THEN** `resolveTimeout` es 500, `loadTimeout` es 5000, `saveTimeout` es 10000, el intervalo de revalidación es 60000, `maxAge` es 604800000 (7 días en milisegundos) y el nombre es `locale`

#### Scenario: Tiempos y maxAge inválidos
- **WHEN** `resolveTimeout`, `loadTimeout` o `saveTimeout` es `0`, `-5`, `NaN`, `Infinity` o `1e12`, o `maxAge` es `0`, `-1`, `NaN` o `Infinity`
- **THEN** `createI18n` lanza un error que nombra la opción y el valor

#### Scenario: Revalidación y sameSite inválidos
- **WHEN** `revalidate.minInterval` es `0` o `sameSite` es `weird`
- **THEN** `createI18n` lanza un error que nombra `revalidate.minInterval` o `sameSite`; `revalidate: false` y `{ minInterval: 5000 }` son válidos

#### Scenario: Locales y cargadores
- **WHEN** falta `locales`, está vacío o repetido, o falta el cargador de un idioma
- **THEN** `createI18n` lanza un error que nombra `locales` o `loaders`, y el array de `locales` se guarda como copia congelada

#### Scenario: persist con forma inválida
- **WHEN** `persist` es `'cookies'`, `{ type: 'cookies' }`, `42` o `{}`
- **THEN** `createI18n`, `loadI18n` y `createI18nProxy` lanzan un error que nombra `persist`

#### Scenario: dev no booleano
- **WHEN** `dev` es `'false'`
- **THEN** `createI18n` lanza un error que nombra `dev`

#### Scenario: Etiqueta de idioma inválida
- **WHEN** `locales` es `['pt_BR']`
- **THEN** lanza un error que nombra `pt_BR` y pide usar guion; `['pt-BR']` es válido

#### Scenario: maxAge probablemente en segundos
- **WHEN** `persist` es `{ storage: { type: 'cookie', maxAge: 60 } }`
- **THEN** se avisa con `console.warn` que `maxAge` va en milisegundos, una sola vez por valor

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
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge?, sameSite? }`), una función `save`, o `{ storage?, save? }`; la forma de `persist` MUST NOT cambiar al mover `resolve` y `save` a archivos aparte. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, 7 días de duración por defecto, `SameSite=Lax` por defecto y `Secure` cuando `location.protocol` es `https:` o cuando `sameSite` es `'none'` (salvo con `dev: true`, ver la opción `dev`). `sameSite` SHALL aceptar `'lax'`, `'strict'` o `'none'` (`SameSite=None; Secure`, necesario en un iframe de otro sitio, solo funciona en https y en `localhost`) y aplicarse también a la cookie de guardado pendiente. `persist` MUST validarse al crear: un tipo de almacenamiento desconocido, un objeto sin `type`, `storage` ni `save`, un `save` que no es función o un valor que no es texto, función ni objeto lanza un error que nombra `persist`. Leer la cookie o el storage MUST NOT lanzar: un valor malformado se trata como ausente. `maxAge` SHALL expresarse en milisegundos, ser un número finito mayor que 0 (`0` no se vuelve el valor por defecto) y el paquete SHALL convertirlo a segundos solo al escribir `max-age`. Escribir la cookie MUST NOT lanzar (cookies bloqueadas, iframe sin acceso): el idioma se aplica en memoria.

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
- **THEN** la cookie se escribe con `max-age=604800` (7 días)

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
`setLocale(locale)` SHALL normalizar el idioma como `matchLocale` (`'EN'` y `'en-US'` dan `en`; si no coincide devuelve `false`), cargar el diccionario (como máximo `loadTimeout`), aplicar el idioma y escribir `persist.storage` en cuanto el diccionario está cargado, sin esperar a `persist.save`, y devolver `true`; devuelve `false` si el idioma no existe, si no se pudo cargar en `loadTimeout` o si un cambio más nuevo lo reemplazó. `persist.save` SHALL correr por detrás (ver «Fallo al guardar» y «Guardado pendiente»). Si dos cambios se solapan, SHALL ganar el último: el cambio anterior MUST NOT llamar a `save` si todavía no empezó y ya hay uno más nuevo, y los `save` (elecciones y reintentos del pendiente) SHALL encadenarse en una misma cola (cada uno empieza cuando terminó el anterior); pedir el mismo guardado que ya espera o corre MUST NOT repetirlo. Un `save` que tarda más de `saveTimeout` SHALL darse por fallido y MUST NOT bloquear los siguientes. Un cambio SHALL avisar a las demás pestañas por `BroadcastChannel`. Si la carga del diccionario vence `loadTimeout`, `setLocale` devuelve `false` y llama a `onError`, pero cuando el diccionario llegue SHALL aplicarse el idioma (y guardarse) salvo que el usuario haya elegido otro mientras tanto; una carga vencida MUST NOT reutilizarse colgada: el siguiente intento vuelve a pedirla.

#### Scenario: Orden
- **WHEN** `persist` es `{ storage: 'localStorage', save }`, `save` nunca resuelve y se llama a `setLocale('en')`
- **THEN** en cuanto carga el diccionario devuelve `true`, `getLocale()` es `en` y `localStorage` vale `en`, y `save('en')` se llamó por detrás

#### Scenario: Dos cambios seguidos
- **WHEN** se llama a `setLocale('en')` y enseguida a `setLocale('es')`
- **THEN** el idioma final es `es`

#### Scenario: Guardado en orden
- **WHEN** `save('en')` tarda más que `save('es')` y se llama a `setLocale('en')` y, mientras guarda, a `setLocale('es')`
- **THEN** `save('es')` empieza cuando terminó `save('en')` y el idioma y el backend quedan en `es`

#### Scenario: Reintento lento y nueva elección
- **WHEN** `save('en')` falló, el reintento a los 2 s tarda 5 s y el usuario elige `it`
- **THEN** `save('it')` empieza cuando terminó el reintento y el backend queda en `it`

#### Scenario: Idioma normalizado
- **WHEN** `locales` es `['es','en']` y se llama a `setLocale('EN')` o `setLocale('en-US')`
- **THEN** devuelve `true` y el idioma es `en`; `setLocale('de')` devuelve `false`

#### Scenario: Carga colgada
- **WHEN** el cargador de `en` nunca resuelve y se llama a `setLocale('en')`
- **THEN** al vencer `loadTimeout` devuelve `false`, llama a `onError` y el idioma no cambia; un segundo `setLocale('en')` vuelve a llamar al cargador

#### Scenario: Carga tardía
- **WHEN** el diccionario de `en` llega a los 30 s con `loadTimeout` de 5 s
- **THEN** `setLocale('en')` devuelve `false` a los 5 s y, al llegar el diccionario, el idioma pasa a `en`; si el usuario eligió otro idioma mientras tanto, no se pisa

#### Scenario: Save colgado
- **WHEN** `save` nunca resuelve, vence `saveTimeout` y luego se llama a `setLocale('fr')`
- **THEN** el primero ya devolvió `true` con el idioma aplicado y queda pendiente de guardar, y el segundo se ejecuta y devuelve `true`

### Requirement: Fallo al guardar
Si `save` lanza un error o vence `saveTimeout`, `save` corre por detrás y el idioma ya está aplicado (diccionario, `persist.storage` y `<html lang>`); `setLocale` SHALL registrar el error con `console.error`, llamar a `onError(error, locale)` si existe, dejar el idioma como guardado pendiente y no rechazar nunca. Si `onError` lanza, el error SHALL ignorarse (se muestra con `console.error`) y `setLocale` no rechaza.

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

### Requirement: `<html lang>`
Con `htmlLang` en `true`, el paquete SHALL mantener `document.documentElement.lang` igual al idioma activo; con `false` MUST NOT tocarlo.

#### Scenario: Cambio de idioma
- **WHEN** `htmlLang` es `true` y se llama a `setLocale('en')`
- **THEN** `document.documentElement.lang` es `en`

### Requirement: Traducción
La traducción SHALL insertar valores en `{nombre}`, elegir por valor exacto con `other` de respaldo, aplicar reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`) de arriba hacia abajo con `{value}`, y devolver la clave si no existe. Una variable ausente, `undefined` o `null` MUST pintarse como texto vacío (sin dejar `{nombre}`); `0` y el texto vacío SHALL pintarse.

#### Scenario: Variable ausente
- **WHEN** el texto es `Vas a eliminar {name}.` y no llega `name`
- **THEN** el resultado es `Vas a eliminar .`

#### Scenario: Valor cero
- **WHEN** el texto es `{count} cosas` y `count` es `0`
- **THEN** el resultado es `0 cosas`

#### Scenario: Reglas numéricas
- **WHEN** las reglas son `=0`, `=1`, `<=10` y `>10` y el valor es 7
- **THEN** se elige la regla `<=10` y `{value}` vale 7

#### Scenario: Regla distinta de
- **WHEN** las reglas son `!=12` y `other` y el valor es 3
- **THEN** se elige la regla `!=12`; con el valor 12 se elige `other`

### Requirement: Diccionarios por ámbito
`loadScopes` SHALL cargar bajo demanda y una sola vez los diccionarios de un idioma, y las claves del conjunto SHALL ser `<prefijo>.<clave>`, o la clave sola si el prefijo es `''`. El diccionario del idioma pedido SHALL estar cargado antes de que `setLocale` cambie el idioma (sin parpadeo).

#### Scenario: Prefijo
- **WHEN** el ámbito `products` tiene la clave `header.title`
- **THEN** la clave completa es `products.header.title`

#### Scenario: Carga única
- **WHEN** se pide dos veces el mismo idioma
- **THEN** cada cargador se ejecuta una sola vez

### Requirement: Entradas del paquete
`@haui-ju/i18n` SHALL exponer la entrada `.` (`createI18n`, `loadScopes`, `directionOf` y los tipos, sin importar `react` ni `next`), `/react` (`I18nProvider`, `useT`, `useLocale`), `/next` (`loadI18n`, `getT`, `localeParams`, `alternates`, `localePath`), `/next/client` (`I18nProvider`, `Link`, `useLocalePath`) y `/next/proxy` (`createI18nProxy`, `i18nMatcher`), con `next` como peer opcional, y `dist/react.mjs` y `dist/next-client.mjs` MUST empezar con `'use client'`.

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

#### Scenario: localePath en servidor
- **WHEN** se importa `localePath` de `@haui-ju/i18n/next`
- **THEN** `localePath('en', '/about?tab=1')` devuelve `/en/about?tab=1`

### Requirement: Hooks de React
`useT()` SHALL devolver una función `t` y `t.rich` con claves, variables y valores tipados desde `Register`, leyendo el idioma del contexto de `I18nProvider`; `useLocale()` SHALL devolver `{ locale, dir, locales, defaultLocale, pending, setLocale, applyLocale, retrySave, clearPending }`, con `pending: boolean` (hay un idioma elegido sin guardar en el backend) y `retrySave(): Promise<boolean>` (`true` si ya quedó guardado). Ambos SHALL repintar al cambiar el idioma (`useLocale` también al cambiar `pending`) y MUST lanzar un error claro si no hay `I18nProvider`.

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

#### Scenario: clearPending
- **WHEN** hay un guardado pendiente y el componente llama a `clearPending()`
- **THEN** `pending` pasa a `false`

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

### Requirement: Traducción en server components
`getT(config)` SHALL devolver la función de traducción (`t` y `t.rich`) del idioma de la petición, con las mismas claves tipadas que `useT`, compartiendo el resultado de `loadI18n` de la misma petición.

#### Scenario: Texto en servidor
- **WHEN** un server component llama a `await getT(config)` y luego `t('products.header.title')`
- **THEN** devuelve el texto en el idioma de la petición

### Requirement: Provider de Next
El `I18nProvider` de `/next/client` SHALL repartir por contexto lo que devuelve `loadI18n`; `setLocale` SHALL normalizar el idioma como `matchLocale`, escribir la cookie, avisar a las demás pestañas y ejecutar `router.refresh()` (con `routing`, ver «Idioma en la URL (Next)») sin esperar a `save`, devolviendo `true`; `save` (como mucho 10000 ms) SHALL correr por detrás en una cola con los reintentos del pendiente (gana el último clic y el mismo guardado no se repite); si falla o vence SHALL avisar a `onError` y dejar el idioma como guardado pendiente (ver «Guardado pendiente»); `applyLocale` SHALL escribir la cookie y refrescar sin llamar a `save` y borrar el pendiente; y al hidratar SHALL comparar la cookie con el idioma del servidor: si el servidor decidió por cookie o `Accept-Language` (`origin` `local` o `fallback`) y la cookie cambió desde entonces, SHALL aplicar la de la cookie (una pestaña que no escuchaba el canal no queda desfasada); si decidió el backend, SHALL corregir la cookie. Los reintentos y revalidaciones MUST NOT reiniciarse porque cambie la identidad de `resolve`, y el reintento del guardado pendiente MUST NOT repetirse en cada reinicio. Además SHALL reintentar `resolve` desde el cliente, revalidar y escuchar a las demás pestañas (ver «Reintento de resolve en el cliente» y «Sincronía entre dispositivos y pestañas»).

#### Scenario: Cambio de idioma
- **WHEN** el usuario elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.refresh()`

#### Scenario: `save` falla
- **WHEN** `save` rechaza
- **THEN** `setLocale` devuelve `true`, la cookie queda en `en`, se escribe `locale-pending=en`, `useLocale().pending` es `true` y se refresca

#### Scenario: Otro dispositivo
- **WHEN** el servidor recibe `locale` `en` por `resolve` y la cookie dice `es`
- **THEN** al montar el provider la cookie pasa a `en`

#### Scenario: Dos elecciones seguidas
- **WHEN** el usuario elige `en` (save de 3 s) y enseguida `fr` (save de 10 ms)
- **THEN** la cookie final es `fr`, hay un `router.refresh()` por elección y el backend queda en `fr`

#### Scenario: Idioma en otras mayúsculas
- **WHEN** se llama a `setLocale('EN')`
- **THEN** devuelve `true` y la cookie queda en `en`

#### Scenario: Pestaña que no hidrató a tiempo
- **WHEN** otra pestaña cambió la cookie a `en` mientras esta cargaba con `origin` `local` en `es`
- **THEN** al hidratar se aplica `en` (`router.refresh()`)

#### Scenario: resolve cambia de identidad
- **WHEN** hay un pendiente y el provider se renderiza cinco veces con una función `resolve` distinta cada vez
- **THEN** `save` se llamó una sola vez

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
`createI18n` SHALL aceptar `loadTimeout` (milisegundos, 5000 por defecto). Si el diccionario del idioma inicial tarda más, `ready()` SHALL resolver con `defaultLocale` pintado, llamar a `onError` con un error que nombra `loadTimeout`, y aplicar el idioma inicial cuando termine la carga, salvo que el usuario haya cambiado de idioma mientras tanto. Cada idioma se carga una sola vez (las cargas se comparten) y `ready()` MUST NOT colgar nunca: si es el diccionario de `defaultLocale` el que tarda, `ready()` resuelve al vencer `loadTimeout` con diccionario vacío, avisa a `onError` y el diccionario se aplica cuando llegue. Cuando el idioma inicial no es `defaultLocale`, el diccionario de `defaultLocale` SHALL pedirse en paralelo, de modo que `ready()` tarde como mucho `loadTimeout` aunque ambos cargadores cuelguen. `loadI18n` MUST NOT aceptar esta opción: en Next el diccionario se carga en el servidor.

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

#### Scenario: Los dos cargadores colgados
- **WHEN** `resolve` devuelve `en` y los cargadores de `en` y `es` nunca resuelven
- **THEN** `ready()` resuelve a los `loadTimeout` (no al doble) con `defaultLocale`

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
`Config` y `NextConfig` SHALL aceptar `onMissingKey?: (key, locale) => void`. Cuando una traducción pide una clave que no existe, el paquete SHALL devolver la clave sin cambios y avisar una sola vez por clave e idioma: con `console.warn` solo si `dev` es `true` y, si `onMissingKey` existe, llamándolo siempre (con `dev` o sin él). Aplica a `useT`, `I18n.translator()`, `I18n.parts()` y `getT`. Un `onMissingKey` que lanza MUST NOT romper la traducción. `MissingKey` SHALL recordar como mucho las últimas 1000 claves (una clave antigua puede avisar otra vez) para no crecer sin límite en un servidor. Una clave de caso que empieza como una regla (`<`, `>`, `=`, `!`) pero no se reconoce (`=>5`) SHALL tratarse como texto exacto y, con `dev: true`, avisar con `console.warn` una vez. El traductor compartido de `useT` SHALL seguir siendo el mismo para el mismo diccionario, ámbito e instancia.

#### Scenario: Aviso único
- **WHEN** se llama cinco veces a `t('clave.que.no.existe')` con `dev: true`
- **THEN** devuelve la clave las cinco veces y `console.warn` se llama una vez

#### Scenario: Otro idioma vuelve a avisar
- **WHEN** la misma clave falta en `es` y luego en `en`
- **THEN** se avisa una vez por cada idioma

#### Scenario: Callback en producción
- **WHEN** `dev` es `false` (producción) y falta una clave con `onMissingKey` configurado
- **THEN** se llama `onMissingKey(key, locale)` una vez y no se llama a `console.warn`

#### Scenario: Clave existente
- **WHEN** se pide una clave que existe
- **THEN** no se avisa ni se llama a `onMissingKey`

#### Scenario: Server components
- **WHEN** `getT(config)` traduce una clave inexistente
- **THEN** avisa una vez por clave e idioma y llama a `config.onMissingKey(key, locale)`

#### Scenario: Tope de claves
- **WHEN** faltan 1500 claves distintas y luego vuelve a faltar la primera
- **THEN** la primera avisa otra vez y la última no

#### Scenario: Regla no reconocida
- **WHEN** una entrada tiene la clave `=>5` y `dev` es `true`
- **THEN** se avisa con `console.warn` una vez y la clave se usa como texto exacto

### Requirement: Idioma en la URL (Next)
Con `routing: { url, param? }` en `NextConfig`, `loadI18n` y `getT` SHALL tomar el idioma de `routing.url()` (el getter de `next/root-params`), comparado tal cual con `locales` (`EN` o `en-US` no son idiomas), sin llamar a `resolve` y sin leer cookies ni cabeceras, de modo que la página pueda generarse estática; un idioma que no está en `locales` o `undefined` MUST responder 404 con `notFound()`. `loadI18n` SHALL devolver `routing: true` y `dir`. `localeParams(config)` SHALL devolver `[{ [param]: locale }, …]` (con `param` por defecto `lang`) para `generateStaticParams`. En el cliente, con `routing`, `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.replace` a la misma ruta, query y hash con el idioma nuevo, sin `router.refresh()` y sin esperar a `save`; si `save` falla SHALL navegar igual y dejar el idioma como guardado pendiente; un idioma que no está en `locales` SHALL devolver `false` sin navegar. La cookie del último idioma SHALL actualizarse solo al mostrar una página que existe: en una página 404 (carga inicial con estado 404 o `<meta name="robots" content="noindex">`) MUST NOT actualizarse. Con `routing` el cliente MUST NOT abrir el canal entre pestañas ni consultar `resolve`: cada pestaña sigue a su URL.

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

#### Scenario: Página 404
- **WHEN** el provider monta con `routing` en una página de no encontrado y la cookie vale `en`
- **THEN** la cookie sigue en `en`

#### Scenario: Un solo guardado por elección
- **WHEN** el usuario elige `en` y recarga de inmediato con `routing`
- **THEN** hay un solo `save('en')` (el reintento del pendiente no repite el de la elección en curso)

### Requirement: Proxy de idioma
`createI18nProxy(config)` de `/next/proxy` SHALL devolver el `proxy` de Next 16 que, si la ruta empieza con un idioma de `locales` (exacto), `_next`, `api`, `/.well-known/` o un archivo con una extensión conocida (lista de imágenes, `.js`, `.css`, `.json`, fuentes, etc.), o una ruta de metadatos de Next (`/opengraph-image`, `/twitter-image`, `/icon`, `/apple-icon`, con número o hash, y `/__nextjs…` de desarrollo) continúa; si el primer segmento es un idioma de `locales` pero con otras mayúsculas (`/ES/about`) redirige (308) a la forma canónica (`/es/about`) conservando ruta y query; y en otro caso redirige (307) a `/<idioma><ruta><query>`. El idioma SHALL ser el de la cookie de `persist` si está en `locales`, luego el de `Accept-Language` (por `q`, ignorando `q=0`; salvo `detect: false`) y por último `defaultLocale`, y MUST salir siempre de `locales`, nunca de un dato de la petición. La ruta MUST reducirse a una sola `/` inicial para que el destino nunca sea otro host (`//evil.com` termina en `/<idioma>/evil.com`). La redirección SHALL llevar `Cache-Control: private, no-store` y `Vary: Cookie, Accept-Language`. Una ruta con punto que no es un archivo (`/user/john.doe`, `/docs/v1.2`) SHALL prefijarse. `createI18nProxy` SHALL validar `locales`, `defaultLocale` y `maxAge` al crearse. El proxy MUST NOT llamar a `resolve`, y SHALL recibir solo `locales`, `defaultLocale`, `persist` y `detect` (`ProxyConfig`) porque `next/root-params` no existe en el proxy. `i18nMatcher` SHALL ser el texto del `matcher` para copiar en `proxy.ts`, con la misma regla de archivos y de rutas de metadatos.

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

#### Scenario: Idioma en mayúsculas
- **WHEN** la ruta es `/ES/about?x=1`
- **THEN** redirige (308) a `/es/about?x=1`

#### Scenario: Rutas de metadatos
- **WHEN** la ruta es `/opengraph-image`, `/icon`, `/apple-icon` o `/__nextjs_original-stack-frame`
- **THEN** el proxy continúa sin prefijar; `/iconography` sí se prefija

### Requirement: Enlaces y metadatos por idioma
`localePath(locale, path)`, `stripLocale(locales, path)` y `swapLocale(locales, locale, path)` SHALL construir rutas que empiezan siempre con una sola `/` (o `/<locale>`), conservando query y hash, sin depender de Next. El `Link` de `/next/client` SHALL envolver `next/link` y anteponer el idioma activo (o el de su prop `locale` si está en `locales`), dejando intactas las direcciones con esquema (`https:`, `mailto:`), las que empiezan con `#` o `?` y las relativas a la página actual (`''`, `.`, `..`, `./x`, `../x`, que `localePath` devuelve igual), y tratando `//host` como ruta interna. `alternates(config, path)` SHALL devolver `{ canonical, languages }` con rutas relativas al idioma de la petición y una entrada por idioma más `x-default` apuntando a `defaultLocale`.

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

#### Scenario: Ruta relativa
- **WHEN** se llama `localePath('es', '../x')` o `localePath('es', '')`, o se renderiza `<Link href="">`
- **THEN** devuelven `../x` y `''` sin prefijar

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
`t()` y `t.rich()` MUST NOT lanzar: una entrada del diccionario que no es texto ni un objeto de casos (número, `null`, lista, cíclica), un caso que no es texto o una variable que no se puede convertir a texto SHALL devolver la clave y avisar como clave faltante. Solo SHALL leerse claves propias del diccionario, y en `t.rich` solo renderers propios que sean función (`{__proto__}`, `{valueOf}` o `{toString}` se insertan como texto y no lanzan), y `loadScopes` SHALL copiar las claves como propias para que `__proto__` no altere el resultado. Un cargador que no devuelve un objeto plano (`null`, número, lista, texto) SHALL tratarse como fallo de carga y reportarse a `onError`.

#### Scenario: Entradas inválidas
- **WHEN** el diccionario tiene `{ a: null, b: 5, c: { other: null } }` y se llama `t('a')`, `t('b')` o `t('c')`
- **THEN** devuelve la clave sin lanzar

#### Scenario: Prototipo
- **WHEN** un diccionario trae `{"__proto__":{"polluted":"YES"}}`
- **THEN** `t('polluted')` devuelve `polluted`

#### Scenario: Cargador inválido
- **WHEN** el cargador de `en` devuelve `null`, `42`, una lista o un texto y se llama a `setLocale('en')`
- **THEN** devuelve `false` y `onError` recibe el error

#### Scenario: Renderers heredados
- **WHEN** el texto es `a {__proto__} b` (o `{valueOf}`, `{hasOwnProperty}`, `{toString}`) y se llama `t.rich('k', {}, {})`
- **THEN** no lanza y pinta `a  b`

### Requirement: Coincidencia de idiomas
`matchLocale(locales, tag)` SHALL preferir la coincidencia exacta (sin distinguir mayúsculas), luego la del mismo idioma con la misma región o escritura, y al final el idioma base (preferiendo el idioma sin región); SHALL ignorar valores que no son texto. Un elemento de `navigator.languages` que no es texto MUST NOT hacer rechazar `ready()`.

#### Scenario: Región antes que el primer idioma igual
- **WHEN** `locales` es `['zh-CN','zh-TW']` y la etiqueta es `zh-Hant-TW`
- **THEN** devuelve `zh-TW`

#### Scenario: Navegador con valores raros
- **WHEN** `navigator.languages` es `[42, null, 'en']`
- **THEN** `ready()` resuelve con idioma `en`

### Requirement: Guardado pendiente
Si `save` falla o vence `saveTimeout`, el idioma elegido SHALL quedar como pendiente de guardar: se escribe `<nombre>-pending=<idioma>` en el mismo almacenamiento y con los mismos atributos que el idioma (cookie, `localStorage` o `sessionStorage`; sin `storage` solo se recuerda en memoria) y se reintenta `save` al volver la red (`online`), en la próxima carga y con espera creciente de 2000, 10000 y 30000 milisegundos. El reintento SHALL pasar por la misma cola de guardados que las elecciones (un reintento lento no pisa una elección posterior; un reintento del mismo idioma que ya se está guardando no se repite) y descartarse si hay una elección más nueva. Todos los reintentos SHALL cancelarse si el usuario elige otro idioma; un `save` correcto SHALL borrar el pendiente y, si fue un reintento, avisar por el `BroadcastChannel` para que las demás pestañas dejen de estar pendientes. Mientras haya pendiente, `resolve` MUST NOT pisarlo (ni en la carga, ni en un reintento, ni al volver a la pestaña) y el servidor de Next SHALL usar la cookie sin consultar al backend. `useLocale()` SHALL exponer `pending`, `retrySave()` y `clearPending()`; la instancia, `isPending()`, `retrySave()` y `clearPending()`. Reiniciar el provider de Next MUST NOT repetir el reintento de la carga. Un valor pendiente que no está en `locales` SHALL ignorarse.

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

#### Scenario: Otra pestaña sigue pendiente
- **WHEN** la pestaña A falla al guardar `en` y B queda pendiente, y luego el reintento de A guarda
- **THEN** B deja de estar pendiente y vuelve a revalidar

#### Scenario: Mismo idioma en curso
- **WHEN** el reintento de `en` está guardando y el usuario vuelve a elegir `en`
- **THEN** `save` no se vuelve a llamar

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
Al volver a la pestaña (`visibilitychange` con la página visible) el paquete SHALL volver a consultar `resolve`, como mucho una vez por `revalidate.minInterval` (60000 ms por defecto, contados desde la carga; `revalidate: false` lo desactiva) y MUST NOT consultarla con un guardado pendiente, sin `resolve` o (en Next) con el idioma en la URL; aplica el idioma nuevo salvo que el usuario haya elegido otro mientras tanto. Las pestañas del mismo navegador SHALL sincronizarse solo con la opción `broadcast` (la clase `Broadcast` de `@haui-ju/web/broadcast-channel`, un tipo estructural `BroadcastLike`: i18n MUST NOT depender de `@haui-ju/web`) y, sin ella, cada pestaña va por su cuenta (no hay ningún `BroadcastChannel` interno). Con `broadcast` usan el namespace `i18n` y el canal `locale-<nombre de la cookie codificado>` (sin `:`): la pestaña que recibe un idioma de `locales` distinto del suyo lo aplica sin llamar a `save` ni volver a avisar, y lo cuenta como elección del usuario; si recibe el suyo, solo vuelve a leer el guardado pendiente. Al elegir un idioma y al terminar un guardado pendiente SHALL avisar a las demás. Una pestaña nueva SHALL preguntar el idioma actual con `ask` y responder con el suyo a las que preguntan; aplica una respuesta de `locales` solo si el backend no respondió (`resolve` no devolvió un idioma), el usuario no eligió nada mientras esperaba y no hay un guardado pendiente. Un mensaje repetido del mismo idioma no se vuelve a aplicar. Un mensaje o respuesta que no es un idioma válido MUST ignorarse y un `broadcast` que lanza MUST NOT romper nada. Con el idioma en la URL (`routing`) no hay sincronía. No hay websockets ni consultas periódicas.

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
- **WHEN** no se pasa `broadcast` y otra pestaña publica `en`
- **THEN** esta pestaña no cambia, no abre ningún canal y `setLocale` funciona

#### Scenario: Pestaña nueva
- **WHEN** otra pestaña responde `en` a la pregunta y esta abre con `es`, sin backend ni guardado pendiente
- **THEN** pasa a `en`; con un `resolve` que devolvió un idioma, un guardado pendiente o una elección durante la espera, no se pregunta o no se aplica

#### Scenario: Canal por cookie
- **WHEN** dos instancias usan cookies distintas (`uno`, `dos`)
- **THEN** sus canales son `locale-uno` y `locale-dos` del namespace `i18n` y no se mezclan

#### Scenario: Tipo de la clase real
- **WHEN** se pasa `Broadcast` de `@haui-ju/web` a `createI18n` y al `I18nProvider` de Next, sin canales declarados o con `Channels` y `Namespaces` declarados
- **THEN** compila

#### Scenario: Mensaje repetido
- **WHEN** el canal entrega dos veces `en` a una pestaña de Next
- **THEN** se aplica una sola vez

### Requirement: Modo desarrollo
`Config` y `NextConfig` SHALL aceptar `dev?: boolean`, por defecto `false` (producción); el paquete MUST NOT detectarlo por `NODE_ENV`: quien lo activa lo pasa desde su entorno. Con `dev: true`, una cookie con `sameSite: 'none'` SHALL escribirse `SameSite=Lax` sin `Secure` (funciona en http y en Safari) y las claves faltantes SHALL avisar con `console.warn`. El vencimiento de `resolveTimeout` se avisa siempre a `onError`, pero a `console.error` solo con `dev: true` (en móvil con red lenta es normal); los demás errores (save, carga) siguen en consola. Con `dev: false`, `sameSite: 'none'` SHALL escribir `SameSite=None; Secure` y no SHALL haber avisos por consola (`onMissingKey` se sigue llamando). `dev` MUST NOT bajar la seguridad de otro valor de `sameSite` (`lax` y `strict` no cambian). En Next, `loadI18n` SHALL devolver `dev` (un booleano serializable) para que `I18nProvider` lo use en el cliente.

#### Scenario: none con dev true
- **WHEN** `persist` es una cookie con `sameSite: 'none'`, `dev` es `true` y se llama a `setLocale('en')`
- **THEN** la cookie (y la de pendiente) se escribe con `SameSite=Lax` y sin `Secure`

#### Scenario: none con dev false
- **WHEN** `persist` es una cookie con `sameSite: 'none'` y `dev` no se indica
- **THEN** la cookie se escribe con `SameSite=None; Secure`

#### Scenario: strict con dev true
- **WHEN** `sameSite` es `'strict'` y `dev` es `true`
- **THEN** la cookie lleva `SameSite=Strict`

#### Scenario: dev llega al cliente de Next
- **WHEN** `loadI18n` recibe `dev: true`
- **THEN** su resultado trae `dev: true`; sin la opción trae `dev: false`

#### Scenario: resolveTimeout sin dev
- **WHEN** `resolve` tarda más de `resolveTimeout` con `dev` en `false`
- **THEN** `onError` recibe el error y `console.error` no se llama; con `dev: true` sí

### Requirement: Categorías de plural
Con un número como argumento, una entrada de selección SHALL resolverse en este orden: las reglas numéricas (`=`, `!=`, `<`, `<=`, `>`, `>=`) y las claves exactas, en el orden escrito; luego la categoría de `Intl.PluralRules(idioma activo).select(valor)` (`zero`, `one`, `two`, `few`, `many`) si la entrada tiene esa clave; por último `other`. Con un argumento que no es número SHALL NOT usarse categorías: una clave `one` de una selección por texto sigue siendo exacta. `Intl.PluralRules` SHALL crearse una vez por idioma; un idioma inválido o sin idioma activo MUST NOT lanzar y SHALL usar `other`. Los tipos SHALL aceptar esas claves con un selector numérico, y una traducción (`Translation<typeof es>`) SHALL poder usar categorías de plural aunque el idioma por defecto no las use. El idioma activo SHALL llegar a la traducción desde `useT`, `getT` y la instancia.

#### Scenario: Ruso
- **WHEN** la entrada tiene `one`, `few`, `many` y `other` y el idioma es `ru`
- **THEN** 1, 21 y 101 eligen `one`; 2, 22 y 24 `few`; 5, 11, 25 y 111 `many`, igual que `Intl.PluralRules`

#### Scenario: Árabe
- **WHEN** la entrada tiene las seis categorías y el idioma es `ar`
- **THEN** 0 elige `zero`, 1 `one`, 2 `two`, 3 y 10 `few`, 11 `many` y 100 `other`

#### Scenario: Una regla exacta manda
- **WHEN** la entrada tiene `=0`, `one` y `other`, el idioma es `es` y el valor es 0
- **THEN** se elige `=0`; con 1 se elige `one` y con 7 `other`

#### Scenario: Selección por texto
- **WHEN** la entrada tiene `book`, `one` y `other` y el argumento es el texto `one`
- **THEN** se elige la clave exacta `one`, sin consultar categorías

#### Scenario: Categorías en otro idioma
- **WHEN** `es` tiene `{ '=0', other }` y `ru` define además `one`, `few` y `many`
- **THEN** `Translation<typeof es>` acepta el diccionario de `ru`

### Requirement: Liberar recursos
La instancia de `createI18n` SHALL exponer `dispose()`, que deja de escuchar y de responder en `broadcast`, quita los listeners de `visibilitychange` y `online` y detiene los reintentos del guardado pendiente y de `resolve`. Llamarlo antes de que `ready()` termine MUST NOT dejar listeners.

#### Scenario: Muchas instancias
- **WHEN** se crean 50 instancias y se llama a `dispose()` en cada una
- **THEN** se quitaron los 50 listeners de `visibilitychange` y las 100 suscripciones y respuestas de `broadcast` quedaron cerradas

#### Scenario: Reintentos detenidos
- **WHEN** hay un guardado pendiente y se llama a `dispose()`
- **THEN** no hay más llamadas a `save`

### Requirement: Cerrar sesión sin dejar guardados ajenos
La instancia (React y Next) y `useLocale()` SHALL exponer `clearPending()`, que borra la cookie o el valor `<nombre>-pending` y detiene sus reintentos; se llama al cerrar la sesión para que un idioma pendiente de un usuario no se guarde en la cuenta del siguiente si comparten navegador.

#### Scenario: Cierre de sesión
- **WHEN** hay un pendiente `en` con reintentos programados y se llama a `clearPending()`
- **THEN** `isPending()` es `false`, la cookie `locale-pending` se borra y `save` no se vuelve a llamar

### Requirement: Compatibilidad de versiones
`@haui-ju/i18n` SHALL declarar `peerDependencies` de `react` como `>=19.0.0 <20` y de `next` como `>=16.0.0 <17`.

#### Scenario: Rango de peers
- **WHEN** se lee el `package.json` del paquete
- **THEN** `react` es `>=19.0.0 <20` y `next` es `>=16.0.0 <17`

### Requirement: Navegación del idioma en la URL de una en una
Con el idioma en la URL (`routing`), `NextI18nProvider` SHALL esperar 150 ms a la última elección y navegar con `router.replace` de una navegación en una: mientras una está en vuelo (aún no cambió el `locale` recibido) las nuevas elecciones MUST solo recordar el último idioma pedido, y al confirmarse la navegación SHALL navegar una sola vez al último si difiere del que se muestra. Una navegación que no se confirma en 5000 ms SHALL darse por perdida. Pedir el idioma que ya se muestra sin navegación en vuelo SHALL NOT navegar. El modo cookie no cambia.

#### Scenario: Ráfaga de cambios
- **WHEN** el usuario elige `en`, `es`, `en`, `es`, `en` sin esperar y la página muestra `es`
- **THEN** tras 150 ms `router.replace` se llama una vez (`/en/about`) y, al llegar `locale` `en`, no se vuelve a llamar

#### Scenario: La navegación en vuelo confirma otro idioma
- **WHEN** el usuario elige `en` y luego `es` sin esperar, y la primera navegación se confirma con `locale` `en`
- **THEN** se navega una segunda vez a `/es/about`, y la página termina en el último idioma elegido

#### Scenario: Navegación que no se confirma
- **WHEN** una navegación no se confirma en 5000 ms
- **THEN** la siguiente elección navega de nuevo en vez de quedar esperando

### Requirement: Refrescos del idioma en cookie de uno en uno
Con el idioma en cookie (sin `routing`), `NextI18nProvider` SHALL llamar a `router.refresh()` de uno en uno: el primer cambio refresca enseguida y mientras ese refresco está en vuelo (aún no cambió el `locale` recibido) las nuevas elecciones MUST solo recordar el último idioma pedido; al confirmarse SHALL refrescar una sola vez más si el último pedido difiere del que se muestra. Una elección que llega a menos de 100 ms de la anterior, o la persecución al confirmarse un refresco, MUST esperar 100 ms de calma desde la última elección antes de refrescar, para no pintar un idioma intermedio leído de la cookie durante una ráfaga. Un refresco que no cambia el `locale` en 1500 ms SHALL darse por terminado y repetirse (hasta 2 veces) si el último pedido difiere del mostrado. El guardado (`save`) y el pendiente no cambian.

#### Scenario: Ráfaga que termina en el idioma mostrado tras el primer refresco
- **WHEN** el usuario elige `en`, `es`, `en`, `es`, `en` sin esperar y la página muestra `es`
- **THEN** `router.refresh` se llama una vez y, al llegar `locale` `en`, no se vuelve a llamar

#### Scenario: El refresco en vuelo confirma otro idioma
- **WHEN** el usuario elige `en`, `es`, `en`, `es` sin esperar y el primer refresco se confirma con `locale` `en`
- **THEN** tras 100 ms sin nuevas elecciones se refresca una segunda vez y la página termina en `es`

#### Scenario: Elección pegada a la anterior sin nada en vuelo
- **WHEN** el primer refresco ya se confirmó y, a menos de 100 ms de la elección anterior, el usuario elige `es` y enseguida `en`
- **THEN** no se refresca con `es` y la página no pasa por ese idioma intermedio

#### Scenario: Refresco que no cambia el idioma mostrado
- **WHEN** un refresco no cambia el `locale` recibido en 1500 ms y el último idioma pedido difiere del mostrado
- **THEN** se vuelve a refrescar, hasta 2 veces por elección

### Requirement: Opción broadcast
`Config` y el `I18nProvider` de `/next/client` SHALL aceptar `broadcast?: BroadcastLike`, donde `BroadcastLike` es `{ in(namespace: string): BroadcastScope }` y `BroadcastScope` declara como métodos `subscribe`, `send`, `ask` y `answer` (comparación bivariante) para que la clase `Broadcast` real de `@haui-ju/web` se pueda pasar aunque el proyecto declare `Channels` o `Namespaces`. `NextConfig` MUST NOT aceptarla (una clase no viaja del servidor al cliente). `validateConfig` SHALL lanzar un `Error` que nombra `broadcast` si no es un objeto o función con un método `in`.

#### Scenario: Valor inválido
- **WHEN** `createI18n` recibe `broadcast: { in: 'x' }`
- **THEN** lanza un error que empieza por `broadcast debe ser la clase Broadcast`

#### Scenario: Una declaración con propiedades de función no sirve
- **WHEN** un tipo declara `in` y `ask` como propiedades de función y el proyecto declara `Namespaces`
- **THEN** la clase real no es asignable, por eso los tipos de i18n son métodos

### Requirement: Ráfaga alternada entre pestañas en modo cookie
En modo cookie de Next con `broadcast`, una ráfaga de elecciones alternadas en una pestaña (`en, es, en, es, en`) SHALL dejar todas las pestañas, su selector y la cookie en el último idioma. Un mensaje del canal MUST compararse con el idioma al que va la página (la última elección o el último mensaje adoptado, mientras no se pinte) y no solo con el pintado; `reconcile` MUST NOT adoptar la cookie ni reescribirla mientras la página va hacia un idioma elegido que aún no pinta.

#### Scenario: mensajes intermedios tras repintar
- **WHEN** otra pestaña publica `en`, esta repinta en `en` y luego llegan `es` y `en`
- **THEN** se adopta `en`, `es` y `en` en ese orden y la pestaña termina en `en`

#### Scenario: reconcile durante el tránsito
- **WHEN** el usuario eligió `en`, la página aún pinta `es` y corre `reconcile`
- **THEN** no se adopta ningún idioma ni cambia el contador de elecciones

#### Scenario: ráfaga en el navegador
- **WHEN** la pestaña A selecciona `en, es, en, es, en` sin esperas con otra pestaña B abierta
- **THEN** A y B muestran `en`, `<html lang>` es `en`, ambos selectores valen `en` y la cookie vale `en`

### Requirement: `wanted` de Next caduca
`NextSync` SHALL dejar de esperar el idioma elegido (`wanted`) a los 10 000 ms de la última elección o del último mensaje adoptado si la página no lo pinta (refresco perdido, servidor que pinta otro idioma); elegir otro idioma reinicia el plazo y detener el sync lo cancela. Pasado el plazo MUST volver a aplicarse una respuesta de `resolve` igual al idioma elegido, un mensaje de otra pestaña con ese idioma y la corrección de la cookie con `reconcile('backend')`.

#### Scenario: resolve tras la caducidad
- **WHEN** el usuario eligió `en`, la página sigue en `es`, pasan 11 s y `resolve` responde `en` al volver a la pestaña
- **THEN** se adopta `en`; a los 5 s no se adopta

#### Scenario: Mensaje tras la caducidad
- **WHEN** el usuario eligió `en`, pasan 11 s y otra pestaña publica `en` con una versión mayor
- **THEN** se adopta `en`

#### Scenario: reconcile con el backend
- **WHEN** el usuario eligió `en` con la cookie en `en` y la página sigue en `es` del backend, y pasan 11 s
- **THEN** `reconcile('backend', false)` deja la cookie en `es`

### Requirement: Mensajes de idioma versionados
Los mensajes de idioma entre pestañas (React y Next) SHALL ser `{ locale, version: { wall, counter, tab } }`, con `wall` en milisegundos enteros (`Date.now()`), `counter` para elecciones del mismo milisegundo y `tab` un id aleatorio por página. Cada elección propia MUST tomar una versión mayor que todo lo aceptado. Una pestaña MUST aplicar un idioma recibido solo si su versión es mayor que la de su elección vigente y el reloj MUST avanzar solo con versiones aceptadas. MUST rechazarse una versión con `wall` fuera de `[0, max(Date.now(), mayor wall aceptado) + 60 000]` o no entero, `counter` no entero o negativo, `tab` vacío o de más de 64 caracteres, o ausente. Las respuestas de `ask` SHALL llevar `{ locale, version }` y aplicarse con la misma regla; una pestaña sin elecciones responde la versión cero. Con `broadcast`, todas las pestañas MUST terminar en el idioma de la elección de mayor versión con cualquier orden y latencia de entrega.

#### Scenario: Elecciones simultáneas
- **WHEN** 2 a 4 pestañas eligen `es`, `en` e `it` de forma alternada durante 300 semillas con mensajes entregados en orden aleatorio, inmediatos o con latencia
- **THEN** todas las pestañas muestran el idioma de la versión mayor (pruebas `I18nConvergence.test.ts` y `NextSyncConvergence.test.ts`); en Next también la cookie

#### Scenario: Mensaje viejo o inválido
- **WHEN** llega un mensaje con una versión menor que la de mi elección, sin versión o con una versión mal formada
- **THEN** no cambia el idioma ni el reloj

#### Scenario: Respuesta de ask
- **WHEN** una pestaña nueva pregunta y otra responde `{ locale: 'en', version }`
- **THEN** se aplica `en`; una respuesta sin versión no se aplica

#### Scenario: Repintado viejo en Next
- **WHEN** con `broadcast` llega un repintado de un refresco anterior con otro idioma después de adoptar un mensaje
- **THEN** `reconcile` vuelve a adoptar el idioma de la última elección versionada y no sigue a la cookie

### Requirement: Cambiar de idioma sin red en React
Si el diccionario de `setLocale` no carga por falta de red (`navigator.onLine` en `false`, un `TypeError` o un `ChunkLoadError`), `setLocale` SHALL devolver `false` y la elección MUST quedar esperando: al llegar `online` se repite la carga y, si funciona, se aplica, se guarda y se avisa a las demás pestañas. Una elección posterior, `clearPending` o `dispose` MUST anular la espera. Un error que no es de red MUST NOT reintentarse.

#### Scenario: Vuelve la red
- **WHEN** `setLocale('en')` falla con `TypeError` y luego el cargador funciona y llega `online`
- **THEN** el idioma pasa a `en`, se llama a `save('en')` y las otras pestañas reciben `en`

#### Scenario: Elección posterior
- **WHEN** tras el fallo el usuario elige `it` con éxito y luego llega `online`
- **THEN** el idioma sigue en `it`

### Requirement: Reloj de `LocaleClock` basado en `Date.now()`
`LocaleClock` SHALL usar `Date.now()` como hora, con monotonía por pestaña: la hora de una elección propia MUST ser `max(Date.now(), wall vigente)`. Un mensaje recibido MUST aceptarse solo si su `wall` no pasa de `max(Date.now(), mayor wall aceptado) + 60 000` ms. Si el contador superaría `Number.MAX_SAFE_INTEGER`, `tick` SHALL devolver `wall + 1` con contador 0.

#### Scenario: El reloj del sistema retrocede
- **WHEN** una pestaña elige y luego el reloj del sistema retrocede una hora y elige otra vez
- **THEN** la segunda versión es mayor que la primera

#### Scenario: Tope relativo tras un salto
- **WHEN** una pestaña aceptó `wall = ahora + 50 000` y el reloj del sistema retrocede una hora
- **THEN** acepta `wall + 59 000` y rechaza `wall + 61 000`

#### Scenario: Contador al máximo
- **WHEN** la pestaña aceptó `{ wall: W, counter: Number.MAX_SAFE_INTEGER }` y elige
- **THEN** la versión es `{ wall: W + 1, counter: 0 }`, válida para `LocaleClock.parse` y mayor que la anterior

### Requirement: Id de pestaña validado y perezoso
`new LocaleClock(tab)` MUST lanzar `RangeError` si `tab` no es una cadena de 1 a 64 caracteres. Sin `tab`, el id aleatorio SHALL crearse la primera vez que se usa y MUST NOT crearse al construir el reloj, al renderizar en el servidor ni al evaluar módulos (no se llama a `crypto.randomUUID`).

#### Scenario: Id inválido
- **WHEN** se construye `new LocaleClock('')`, `new LocaleClock('x'.repeat(65))` o con un valor que no es texto
- **THEN** lanza `RangeError`; con 64 caracteres se acepta

#### Scenario: Id perezoso
- **WHEN** se construye `new LocaleClock()` y luego se llama a `tick()`
- **THEN** `crypto.randomUUID` no se llamó al construir y se llama una sola vez en el primer uso

#### Scenario: Prerender de Next
- **WHEN** `renderToString` renderiza `NextI18nProvider` (`src/components/NextI18nProvider/__test__/NextI18nProviderServer.test.tsx`)
- **THEN** `crypto.randomUUID` no se llama

### Requirement: `wanted` de Next no caduca con un guardado en curso
`SaveQueue` SHALL exponer `isBusy()` (hay un guardado esperando o en curso) y `onIdle(listener)` (se llama cada vez que la cola queda libre). `NextSync` MUST NOT borrar `wanted` ni `target` mientras haya un guardado en curso: el plazo de `WANTED_TTL` se aplaza y se rearma completo al quedar libre la cola. Mientras haya un guardado en curso una respuesta de `resolve` MUST NOT aplicarse.

#### Scenario: Guardado más largo que el plazo
- **WHEN** el usuario eligió `en`, su guardado dura 15 s y a los 11 s se consulta `resolve`
- **THEN** `wanted` sigue en `en`; 10 s después de terminar el guardado vuelve a `undefined`

#### Scenario: resolve con el idioma viejo
- **WHEN** el usuario eligió `en` con el guardado en curso y `resolve` responde `es`
- **THEN** no se adopta `es`

#### Scenario: Estado de la cola
- **WHEN** se encola un guardado
- **THEN** `isBusy()` es `true` hasta que termina y `onIdle` se llama una vez al terminar
