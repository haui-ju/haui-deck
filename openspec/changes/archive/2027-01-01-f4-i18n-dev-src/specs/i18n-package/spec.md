## ADDED Requirements
### Requirement: Modo desarrollo
`Config` y `NextConfig` SHALL aceptar `dev?: boolean`, por defecto `false` (producción); el paquete MUST NOT detectarlo por `NODE_ENV`: quien lo activa lo pasa desde su entorno. Con `dev: true`, una cookie con `sameSite: 'none'` SHALL escribirse `SameSite=Lax` sin `Secure` (funciona en http y en Safari) y las claves faltantes SHALL avisar con `console.warn`. Con `dev: false`, `sameSite: 'none'` SHALL escribir `SameSite=None; Secure` y no SHALL haber avisos por consola (`onMissingKey` se sigue llamando). `dev` MUST NOT bajar la seguridad de otro valor de `sameSite` (`lax` y `strict` no cambian). En Next, `loadI18n` SHALL devolver `dev` (un booleano serializable) para que `I18nProvider` lo use en el cliente.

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

## MODIFIED Requirements
### Requirement: Configuración
`createI18n` SHALL recibir `locales` (lista de idiomas), `defaultLocale` (uno de ellos) y `loaders`, y MUST validarse al crear (también en `loadI18n` y `createI18nProxy`, con un `Error` que nombra la opción y el valor recibido, sin corregir nada en silencio): `locales` una lista no vacía de textos sin repetidos (se guarda una copia congelada), `defaultLocale` uno de ellos, un cargador (función o diccionarios por ámbito) por cada idioma de `locales` y, en los tipos, `Loaders` exige todos los idiomas; `resolveTimeout`, `loadTimeout`, `saveTimeout` y `revalidate.minInterval` enteros entre 1 y 2147483647; `maxAge` de la cookie un número finito mayor que 0; `sameSite` de la cookie `lax`, `strict` o `none`. Las demás opciones (`resolve`, `resolveTimeout`, `revalidate`, `loadTimeout`, `saveTimeout`, `persist`, `detect`, `htmlLang`, `onError`, `onMissingKey`, `dev`) SHALL ser opcionales, con `detect` y `htmlLang` en `true`, `resolveTimeout` en 500 milisegundos, `revalidate` en `{ minInterval: 60000 }` (`false` lo desactiva), `loadTimeout` en 5000 milisegundos, `saveTimeout` en 10000 milisegundos `dev` en `false` y sin `persist`. Todo tiempo del paquete SHALL expresarse en milisegundos, y los valores por defecto SHALL definirse en un solo módulo compartido por React y Next.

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

### Requirement: Formas de `persist`
`persist` SHALL aceptar `null`, un `storage` (`'cookie'`, `'localStorage'`, `'sessionStorage'` o `{ type, name?, maxAge?, sameSite? }`), una función `save`, o `{ storage?, save? }`; la forma de `persist` MUST NOT cambiar al mover `resolve` y `save` a archivos aparte. El nombre por defecto SHALL ser `locale`, y la cookie SHALL llevar ruta `/`, 7 días de duración por defecto, `SameSite=Lax` por defecto y `Secure` cuando `location.protocol` es `https:` o cuando `sameSite` es `'none'` (salvo con `dev: true`, ver la opción `dev`). `sameSite` SHALL aceptar `'lax'`, `'strict'` o `'none'` (`SameSite=None; Secure`, necesario en un iframe de otro sitio, solo funciona en https y en `localhost`) y aplicarse también a la cookie de guardado pendiente. Leer la cookie o el storage MUST NOT lanzar: un valor malformado se trata como ausente. `maxAge` SHALL expresarse en milisegundos, ser un número finito mayor que 0 (`0` no se vuelve el valor por defecto) y el paquete SHALL convertirlo a segundos solo al escribir `max-age`. Escribir la cookie MUST NOT lanzar (cookies bloqueadas, iframe sin acceso): el idioma se aplica en memoria.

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

### Requirement: Claves faltantes
`Config` y `NextConfig` SHALL aceptar `onMissingKey?: (key, locale) => void`. Cuando una traducción pide una clave que no existe, el paquete SHALL devolver la clave sin cambios y avisar una sola vez por clave e idioma: con `console.warn` solo si `dev` es `true` y, si `onMissingKey` existe, llamándolo siempre (con `dev` o sin él). Aplica a `useT`, `I18n.translator()`, `I18n.parts()` y `getT`. Un `onMissingKey` que lanza MUST NOT romper la traducción. El traductor compartido de `useT` SHALL seguir siendo el mismo para el mismo diccionario, ámbito e instancia.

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
