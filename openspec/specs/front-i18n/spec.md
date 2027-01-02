# front-i18n Specification

## Purpose

Mantener el i18n opcional de un proyecto sobre `@haui-ju/i18n`: leer `src/i18n/config.ts`, crear las plantillas iniciales, generar `generated.ts` y los demás idiomas a partir del idioma por defecto (F2.11, F4.15).

## Requirements

### Requirement: Validación previa del config
La skill SHALL leer `locales` y `defaultLocale` de `src/i18n/config.ts` (solo literales), validarlos antes de cualquier comando y MUST detenerse sin escribir nada si el archivo no existe, si no son literales, si hay un idioma inexistente, repetido o con región inexistente, o si `defaultLocale` no está en `locales`.

#### Scenario: Idiomas válidos
- **WHEN** `locales` contiene `es`, `pt-BR` y `es-PE`
- **THEN** la validación pasa

#### Scenario: Idioma inexistente
- **WHEN** `locales` contiene `xx`
- **THEN** `check`, `status`, `apply`, `generate` terminan con código 1, listan el error y no crean ni modifican archivos

#### Scenario: Sin config.ts
- **WHEN** no existe `src/i18n/config.ts`
- **THEN** `check` termina con 1 e indica ejecutar `init`

#### Scenario: Valores que no son literales
- **WHEN** `locales` es una variable
- **THEN** el error pide una lista de textos literales

### Requirement: Regenerado incremental
La skill SHALL traducir solo las claves nuevas o cambiadas del idioma por defecto (hash corto por clave e idioma en el lock del ámbito, dentro de `.haui-deck/i18n/`), eliminar las sobrantes y crear el archivo de cada idioma nuevo en cada ámbito, y escribir `src/i18n/generated.ts` con el diccionario por defecto estático, los demás idiomas cargados desde su bundle y el `Register` de tipos, además de un bundle por idioma no principal; cada ámbito lleva el prefijo de su carpeta dueña y `src/i18n-app/` el prefijo vacío.

#### Scenario: Una clave cambia
- **WHEN** solo cambia `title` en el idioma por defecto
- **THEN** `status` lista únicamente `title` para retraducir y `apply` no modifica las demás traducciones

#### Scenario: Prefijos
- **WHEN** existen `views/billing/invoices/i18n/es.locale.ts` y `src/i18n-app/es.locale.ts`
- **THEN** `generated.ts` y cada bundle los registran con los prefijos `billing.invoices` y `''` e importan por `@views/…` y `@i18n-app/…`

#### Scenario: generated.ts desactualizado
- **WHEN** se agrega un idioma al config
- **THEN** `status` informa `generated: stale` y `generate` reescribe `generated.ts` y crea el bundle del idioma nuevo

### Requirement: Validación de las traducciones
`apply` MUST rechazar, sin escribir nada, una traducción que pierda un `{valor}` del principal, cambie las reglas de una entrada o no cubra todas las claves pendientes. Si la entrada del idioma por defecto usa categorías de plural (`zero`, `one`, `two`, `few`, `many`), la traducción MUST tener exactamente las categorías de `Intl.PluralRules(idioma).resolvedOptions().pluralCategories` (más `other`) y las demás claves de la entrada, y cada categoría solo puede usar valores que aparezcan en la entrada original.

#### Scenario: Valor perdido
- **WHEN** `welcome` en inglés omite `{name}`
- **THEN** `apply` falla indicando que debe conservar `{name}`

#### Scenario: Categorías del ruso
- **WHEN** `files` en español tiene `one` y `other` y la traducción a ruso omite `few` o `many`
- **THEN** `apply` falla indicando las reglas que debe tener y no escribe nada

#### Scenario: Categoría que el idioma no usa
- **WHEN** la traducción a japonés trae `one`
- **THEN** `apply` falla porque japonés solo usa `other`

### Requirement: Correcciones a mano
Una traducción editada a mano en un idioma generado SHALL listarse en `retranslate` con su valor actual como `previous` y SHALL retraducirse con `sync`; `apply` sin un valor para esa clave MUST conservar lo escrito y dejar la clave en `retranslate`.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `retranslate`, y `apply` sin un valor para `title` conserva el valor corregido

### Requirement: Traducciones inválidas
`status` SHALL listar en `invalid` las claves de un idioma generado cuya traducción actual no conserva los `{valores}` o las reglas del principal, y `check` MUST fallar mientras existan.

#### Scenario: Corrección que pierde un valor
- **WHEN** alguien edita `en.welcome` a mano y borra `{name}`
- **THEN** `status` lista `welcome` en `invalid` y `check` termina con código 1

### Requirement: Idiomas huérfanos
`status` SHALL informar en `orphans` los archivos `*.locale.ts` de idiomas que ya no están en `locales`, sin borrarlos ni hacer fallar `check`; el `generated.ts` regenerado MUST dejar de cargarlos y `generate` MUST borrar el bundle del idioma quitado.

#### Scenario: Idioma quitado
- **WHEN** se quita `en` del config
- **THEN** `orphans` lista `en.locale.ts`, el `generated.ts` regenerado ya no carga `en` y `bundles/en.bundle.ts` se borra

### Requirement: Escritura con rutas aprobadas
`generate` y `apply` SHALL exigir las rutas aprobadas; `check` y `status` no. Los archivos se escriben bajo `paths.src` y `locales`/`defaultLocale` se leen de `<paths.src>/i18n/config.ts`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app` y se ejecuta `generate`
- **THEN** escribe `app/i18n/generated.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `generate`
- **THEN** termina con error que pide `/deck-core-init` y no escribe

### Requirement: Traducciones sin verificar
`status` SHALL listar en `retranslate` de cada ámbito e idioma las claves cuya traducción existe pero no coincide con el hash de su entrada en el lock del ámbito, o no tiene entrada. `check` MUST terminar con código 1 mientras exista alguna.

#### Scenario: Falta el lock
- **WHEN** existe `src/i18n-app/en.locale.ts` con todas las claves de `es.locale.ts` y no existe `.haui-deck/i18n/`
- **THEN** `status` lista cada clave en `retranslate` de `src/i18n-app`/`en` y `pending` queda vacío, y `check` termina con 1

#### Scenario: Cambio del idioma por defecto con lock
- **WHEN** existe el lock y cambia el texto de `nav.logout` en el idioma por defecto
- **THEN** `status` lista `nav.logout` en `retranslate` y no en `pending`

#### Scenario: Clonar no cambia nada
- **WHEN** se clona el repositorio, con `.haui-deck/i18n/` versionado, y los archivos tienen otras fechas, otro fin de línea o distinto formato de prettier
- **THEN** `status` no lista ninguna clave en `pending` ni `retranslate` y `check` termina con 0

#### Scenario: Fuente única
- **WHEN** `defaultLocale` es `pt` y `locales` es `['pt', 'es', 'en']`
- **THEN** `status` compara `es` y `en` contra `pt.locale.ts` de cada ámbito y nunca contra `es.locale.ts`

### Requirement: Adopción del estado existente
`adopt` SHALL crear en el lock del ámbito la entrada de cada clave de `retranslate` con el hash del valor actual del idioma por defecto y de la traducción actual, sin modificar ningún `*.locale.ts`, y SHALL exigir las rutas aprobadas. Tras `adopt`, un cambio de esa clave en el idioma por defecto MUST salir en `retranslate`.

#### Scenario: Adoptar
- **WHEN** `status` lista `nav.logout` en `retranslate` y se ejecuta `adopt`
- **THEN** el lock de `src/i18n-app` en `.haui-deck/i18n/` contiene la entrada de `nav.logout`, `en.locale.ts` queda igual y `check` termina con 0

#### Scenario: Cambio tras adoptar
- **WHEN** se adoptó `nav.logout` y luego cambia en el idioma por defecto
- **THEN** `status` lo lista en `retranslate`

#### Scenario: Retraducir
- **WHEN** se retraducen las claves de `retranslate` con `apply`
- **THEN** `apply` las escribe y deja su entrada en el lock con el hash de lo escrito

### Requirement: Lock versionado y estable
La skill SHALL escribir un lock por ámbito, `.haui-deck/i18n/<nombre>.lock.json`, con `scope` y, por idioma, un hash de 8 hex por clave (una por línea, en el orden del diccionario por defecto), y `.haui-deck/i18n/index.json`, que asigna cada carpeta i18n a su lock. `apply`, `adopt` y `tidy` MUST producir el mismo texto para el mismo estado, y el lock SHALL versionarse.

#### Scenario: Escritura determinista
- **WHEN** se ejecuta `apply` dos veces seguidas con el mismo estado
- **THEN** el contenido de cada archivo de `.haui-deck/i18n/` es idéntico byte a byte

#### Scenario: Una entrada por línea
- **WHEN** el lock de `src/i18n-app` tiene dos claves en `en`
- **THEN** cada clave ocupa una sola línea de `app.lock.json`

#### Scenario: Nombres
- **WHEN** existen `src/views/billing/invoices/i18n` y `src/views/reports/invoices/i18n` (nombre = últimas dos carpetas sin `i18n`; `app` para `src/i18n-app`; `-2`, `-3` si chocan)
- **THEN** los locks se llaman `billing-invoices.lock.json` y `reports-invoices.lock.json` y el índice los relaciona con sus carpetas

### Requirement: Modos de la skill
`/deck-front-i18n` SHALL aceptar `init`, `sync` o `add-broadcast-channel` como argumento; sin argumento SHALL comportarse como `sync`. `generate` MUST NOT ser un argumento de la skill; el comando `generate` de `i18n.mjs` SHALL seguir existiendo para uso interno.

#### Scenario: Sin argumento
- **WHEN** se invoca `/deck-front-i18n` sin argumentos
- **THEN** valida, traduce lo pendiente y resuelve estados como `sync`

#### Scenario: Argumento init
- **WHEN** se invoca `/deck-front-i18n init`
- **THEN** crea las plantillas y no traduce ni genera `generated.ts`

#### Scenario: Argumento add-broadcast-channel
- **WHEN** se invoca `/deck-front-i18n add-broadcast-channel`
- **THEN** ejecuta solo ese comando del script y no traduce ni genera nada

### Requirement: Plantillas iniciales con init
`i18n.mjs init` SHALL crear `<src>/i18n/config.ts`, `<src>/i18n/locale.map.ts`, `<src>/i18n-app/<defaultLocale>.locale.ts` y la carpeta `<src>/i18n/actions/` sin sobrescribir los existentes (`<src>` es la carpeta de código de la app, siempre `src`; una app con `app/` en su raíz y sin `src/` se rechaza con el paso a seguir), validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes, declarar los alias `@i18n/*`, `@i18n-app/*` y el de cada carpeta con diccionarios (`@views/*`…) y, en Next modo cookie, cablear `app/layout.tsx` (`loadI18n`, `<html lang dir>`, `<I18nProvider>`). `actions/` SHALL contener `resolveLocale.ts` y `saveLocale.ts` en React y en Next con el idioma en cookie (en Next con el idioma en la URL solo `saveLocale.ts`, porque el idioma sale de la URL): en React son funciones `async` y en Next server actions (`'use server'`), ambas con un `TODO` que explica qué implementar (sin backend, `resolveLocale` devuelve `undefined` y `saveLocale` no hace nada). En Next `saveLocale.ts` SHALL validar el idioma contra los cargadores de `generated.ts` sin importar `config.ts` y lanzar si no es válido. `config.ts` SHALL importarlos (`resolve: resolveLocale` y `persist: { storage: 'cookie', save: saveLocale }`; `persist` no cambia de forma). `init` MUST ejecutarse sin que exista `config.ts`. El tipo de app SHALL salir de su `package.json` (`next`, o `react` con `vite`); `--next` se conserva como sinónimo de `--routing cookie`. El `config.ts` creado SHALL escribir `resolveTimeout: 500` de forma explícita (en Next con el idioma en la URL no hay `resolve`) y, en React, también `loadTimeout: 5_000`; en Next cookie no escribe `loadTimeout`. Todos los modos SHALL escribir `dev: true, // TODO: leer de tu entorno`. `locale.map.ts` SHALL dar a cada idioma `label`, `lang` y `dir` (con `directionOf`).

#### Scenario: Primera vez
- **WHEN** se ejecuta `i18n.mjs init --locales es,en --default es` en una app React (Vite) vacía
- **THEN** crea esos archivos, `src/i18n/actions/resolveLocale.ts` y `saveLocale.ts` (funciones `async` sin `'use server'`), y `config.ts` los importa y contiene `locales: ['es', 'en'] as const`, `defaultLocale: 'es'`, `resolve: resolveLocale`, `resolveTimeout: 500`, `loadTimeout: 5_000` y `persist: { storage: 'cookie', save: saveLocale }`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** lo informa `exists` y no lo modifica

#### Scenario: Idioma inexistente
- **WHEN** `--locales es,xx`
- **THEN** termina con error y no escribe nada

#### Scenario: Next
- **WHEN** se ejecuta en una app Next con `--routing cookie` (o `--next`)
- **THEN** también crea `src/i18n/actions/resolveLocale.ts` y `saveLocale.ts` con `'use server'`, `config.ts` los importa como `resolve` y `save`, contiene `resolveTimeout: 500` y no contiene `loadTimeout`, y `next` trae el cableado de `app/layout.tsx`

#### Scenario: saveLocale valida
- **WHEN** se ejecuta en una app Next
- **THEN** `saveLocale.ts` comprueba `Object.hasOwn(loaders, locale)` con `loaders` de `../generated` y no importa `config`

#### Scenario: App sin src
- **WHEN** la app tiene `app/` en su raíz y no `src/`
- **THEN** `init` termina con error que dice que el código va en `src/` y explica el paso (mover `app/` a `src/app/` y ajustar los alias del `tsconfig`), no escribe nada y no mueve archivos

#### Scenario: Plantillas accesibles
- **WHEN** `init` crea `locale.map.ts` para `es,en`
- **THEN** cada idioma trae `label`, `lang` y `dir: directionOf(...)`, y `config.ts` contiene `dev: true, // TODO: leer de tu entorno`

### Requirement: Escritura de init con rutas aprobadas
`i18n.mjs init` SHALL exigir las rutas aprobadas y escribir bajo `paths.src` (en un Turborepo, bajo `src` de la app y exigiendo `packages.approved`).

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app`
- **THEN** escribe `app/i18n/config.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** termina con error que pide `/deck-core-init` y no escribe

### Requirement: Retraducción directa
`status` SHALL listar en `retranslate` de cada ámbito e idioma, como `{ clave: { value, previous } }`, las claves cuya traducción existe pero no coincide con el hash del lock (o no tiene entrada) o es `invalid`; `value` es el valor del idioma por defecto y `previous` el actual. `apply` SHALL escribir los valores recibidos y dejar en el lock el hash de lo escrito. `check` MUST terminar con 1 mientras exista algo en `pending` o `retranslate`.

#### Scenario: Conflicto
- **WHEN** cambia `nav.logout` en el idioma por defecto y `en.nav.logout` fue corregido a mano
- **THEN** `retranslate` lista `nav.logout` con el valor nuevo y el valor corregido como `previous`, y tras `apply` con su traducción `check` termina con 0

#### Scenario: Edición a mano sin cambio en el idioma por defecto
- **WHEN** `en.title` se edita a mano y `title` no cambió en el idioma por defecto
- **THEN** `status` lista `title` en `retranslate`, y `check` termina con 1

#### Scenario: Sin verificar
- **WHEN** una traducción existe pero no está en el lock
- **THEN** `retranslate` la lista con su valor actual como `previous`

### Requirement: Sync sin preguntas
La skill SHALL, en `sync`, traducir con un solo `apply` las claves de `pending` y de `retranslate`, sin pedir confirmación, y MUST listar al terminar cada valor pisado (`previous` y valor nuevo). `tidy` SHALL ejecutarse antes de traducir.

#### Scenario: Edición a mano retraducida sin preguntar
- **WHEN** `status` lista `title` en `retranslate`
- **THEN** la skill lo traduce, ejecuta `apply` y cierra listando el valor anterior y el nuevo

### Requirement: Idiomas quitados con tidy
`tidy` SHALL, sin preguntar y exigiendo las rutas aprobadas, borrar los `*.locale.ts` de idiomas que ya no están en `locales` y el bundle de cada idioma quitado, quitar sus entradas del lock, regenerar `generated.ts` y los bundles, rehacer `.haui-deck/i18n/index.json` y borrar los locks de ámbitos que ya no existen. MUST terminar con error, sin escribir ni borrar nada, si el config es inválido (incluido un `defaultLocale` que no está en `locales`).

#### Scenario: Idioma quitado
- **WHEN** se quita `en` de `locales` y se ejecuta `tidy`
- **THEN** `en.locale.ts` de cada ámbito y `bundles/en.bundle.ts` se borran, el lock ya no lo menciona y `generated.ts` no lo carga

#### Scenario: defaultLocale inexistente
- **WHEN** `defaultLocale` no está en `locales`
- **THEN** `tidy` termina con 1, lista el error y no borra ni escribe nada

### Requirement: Cambio de defaultLocale
`tidy` SHALL reescribir como diccionario propio (sin cabecera, `import` ni `satisfies`) el archivo del idioma por defecto de cada ámbito si venía generado, y quitar del lock las entradas de ese idioma; el idioma anterior MUST regenerarse desde el nuevo con `sync`.

#### Scenario: Cambio a otro idioma
- **WHEN** `defaultLocale` pasa de `es` a `en` y se ejecuta `tidy`
- **THEN** `en.locale.ts` queda como `export default { … } as const;` y `status` lista las claves de `es` en `retranslate` o `pending` con `en` como fuente

### Requirement: Migración del lock global
`tidy` SHALL convertir `.haui-deck/i18n.lock.json` (formato anterior) a los locks por ámbito: conservar una entrada solo si su traducción estaba al día, descartar el resto y borrar el archivo viejo.

#### Scenario: Migrar
- **WHEN** existe `.haui-deck/i18n.lock.json` con `nav.logout` al día y `title` editado a mano, y se ejecuta `tidy`
- **THEN** `.haui-deck/i18n/app.lock.json` contiene `nav.logout`, `status` lista `title` en `retranslate` y `.haui-deck/i18n.lock.json` ya no existe

### Requirement: Índice reconstruible
`.haui-deck/i18n/index.json` SHALL poder rehacerse a partir del campo `scope` de cada lock; si falta o no coincide, `tidy` MUST reconstruirlo conservando los nombres ya asignados.

#### Scenario: Índice borrado
- **WHEN** se borra `.haui-deck/i18n/index.json` y se ejecuta `tidy`
- **THEN** el índice vuelve con las mismas asignaciones y `status` no cambia

#### Scenario: Ámbito eliminado
- **WHEN** se borra la carpeta `src/views/users/i18n` y se ejecuta `tidy`
- **THEN** su lock se borra y el índice ya no lo menciona

### Requirement: Un archivo por idioma
La skill SHALL escribir, por cada idioma de `locales` que no es `defaultLocale`, `<src>/i18n/bundles/<idioma>.bundle.ts` (cabecera "Generado por /deck-front-i18n. No modificar.", sin otros comentarios), que importa de forma estática el archivo de ese idioma de cada ámbito y lo exporta por defecto como `{ '<prefijo>': <diccionario>, … }`, con los ámbitos en el mismo orden determinista que `generated.ts`. `generated.ts` MUST cargar cada idioma no principal con `() => import('./bundles/<idioma>.bundle').then((module) => loadScopes(module.default))` (una sola petición) y MUST NOT importar directamente los archivos de ámbito de ese idioma. Un bundle ausente o distinto del texto esperado MUST contar como `generated: stale`, y un bundle de un idioma que salió de `locales` MUST borrarse.

#### Scenario: Un bundle por idioma no principal
- **WHEN** `locales` es `['es', 'en', 'it']`, `defaultLocale` es `es` y se ejecuta `generate`
- **THEN** existen `bundles/en.bundle.ts` y `bundles/it.bundle.ts` con todos los ámbitos y sus prefijos, no existe `bundles/es.bundle.ts` y `generated.ts` carga cada idioma desde su bundle sin importar sus ámbitos

#### Scenario: Un solo idioma
- **WHEN** `locales` solo tiene el idioma por defecto
- **THEN** no se crea `bundles/` y `loaders` solo contiene el idioma por defecto

#### Scenario: Bundle desfasado o ausente
- **WHEN** se edita a mano o se borra `bundles/en.bundle.ts`
- **THEN** `status` informa `generated: stale`, `check` termina con 1 y `generate` lo reescribe

#### Scenario: Salida determinista
- **WHEN** se ejecuta `generate` dos veces con el mismo estado
- **THEN** `generated.ts` y cada bundle quedan idénticos byte a byte y la segunda ejecución no escribe nada

### Requirement: Escape de saltos de línea en el generador
El generador de `sync` SHALL escapar `\r`, `\u2028` y `\u2029` además de `\`, `'` y `\n` al escribir los archivos de idioma.

#### Scenario: Traducción con CRLF
- **WHEN** una traducción contiene `\r\n`
- **THEN** el archivo generado no contiene un retorno de carro literal y `node --check` lo acepta

### Requirement: Modo URL en init
En una app Next, `init` SHALL exigir `--routing cookie|url` y MUST NOT asumir el modo: sin él termina con un mensaje que pide elegir y no escribe nada. Con `--routing url` SHALL crear `config.ts` con `routing: { url: lang, param: 'lang' }` (`lang` de `next/root-params`) y `persist: { storage: 'cookie', save: saveLocale }`, `proxy.ts` con `createI18nProxy({ locales, defaultLocale, persist: 'cookie' })` y el `matcher` en `src/proxy.ts`, y `actions/saveLocale.ts` validada. El `matcher` SHALL ser el literal de `i18nMatcher` (deja pasar `_next`, `api`, `/.well-known/` y los archivos con una extensión conocida, y prefija una ruta con punto que no es un archivo), con el punto escapado dos veces dentro de la cadena de `proxy.ts` (`\\.`); el `matcher` viejo `.*\\..*` MUST NOT generarse. Devuelve en `next` los pasos para mover `app/*` a `app/[lang]/*`, `generateStaticParams` con `localeParams` y `<html lang={i18n.locale} dir={i18n.dir}>`; MUST NOT mover ni modificar archivos del usuario. En React no pregunta el modo y `--routing url` o `--next` se rechazan.

#### Scenario: Next sin modo
- **WHEN** `init` se ejecuta en una app Next sin `--routing`
- **THEN** termina con error que pide elegir cookie o url y no escribe nada

#### Scenario: Modo URL
- **WHEN** `init --routing url` en una app Next con `src/app`
- **THEN** crea `config.ts` con `routing`, `src/proxy.ts`, `actions/saveLocale.ts` (sin `resolveLocale.ts`) y devuelve en `next` los pasos de `app/[lang]`, `localeParams` y `dir`

#### Scenario: Matcher del proxy
- **WHEN** `init --routing url` crea `proxy.ts`
- **THEN** su `matcher` evaluado como cadena es igual a `i18nMatcher` de la librería (con `\.well-known` y la lista de extensiones), no coincide con `/logo.png` ni con `/.well-known/x` y sí con `/user/john.doe`

#### Scenario: Modo URL sin src
- **WHEN** `init --routing url` en una app Next con `app/` en la raíz y sin `src/`
- **THEN** termina con el error de `src/` obligatorio y no crea `proxy.ts` ni nada más

#### Scenario: React
- **WHEN** `init` en una app React (Vite)
- **THEN** no pregunta el modo y crea la config de `createI18n`

#### Scenario: Segunda vez
- **WHEN** se ejecuta `init` por segunda vez
- **THEN** todos los archivos salen `exists` y no se modifican

### Requirement: Proxy sincronizado con config
Si existe `proxy.ts` en `src/proxy.ts`, `check` SHALL informar su estado (`proxy`: `ok`, `stale`, `invalid` o `misplaced`) y fallar si no es `ok`; `misplaced` SHALL indicar un `proxy.ts` que está en la raíz de la app y que Next no carga. `tidy`, `generate` y `apply` SHALL reescribir en él la lista `locales` y `defaultLocale` para que igualen los de `config.ts`, sin tocar el resto del archivo.

#### Scenario: Proxy desfasado
- **WHEN** `config.ts` agrega un idioma y `proxy.ts` no
- **THEN** `check` informa `proxy: stale` y falla, y `tidy` reescribe la lista y `check` informa `ok`

#### Scenario: Proxy ilegible
- **WHEN** `proxy.ts` no tiene `locales` y `defaultLocale` literales
- **THEN** `check` informa `invalid` y falla

#### Scenario: Proxy donde Next no lo carga
- **WHEN** la app tiene `src/proxy.ts` pero no `src/app`
- **THEN** `check` informa `proxy: misplaced` y falla

### Requirement: i18n por app en Turborepo
Con `workspace` en `.haui-deck/config.yaml`, todos los comandos de `i18n.mjs` SHALL trabajar sobre la app resuelta (`--app <nombre>` o el directorio actual), usar `packages.approved` (no `paths`) y la carpeta de código de la app (siempre `src`), y guardar los locks en `.haui-deck/i18n/<app>/` de la raíz del monorepo. El config de la raíz MUST ganar sobre un `.haui-deck` suelto dentro de la app, y `tidy` SHALL traer a la raíz los locks que hayan quedado en `<app>/.haui-deck/i18n/`.

#### Scenario: Desde la carpeta de la app
- **WHEN** `apply` o `check` se ejecutan desde `apps/web` sin bloque `paths`
- **THEN** funcionan con `packages.approved` y escriben el lock en `.haui-deck/i18n/web/` de la raíz

#### Scenario: App no decidible
- **WHEN** se ejecuta desde la raíz sin `--app`
- **THEN** termina con error que lista las apps

#### Scenario: Lock dentro de la app
- **WHEN** existe `apps/web/.haui-deck/i18n/*.lock.json`
- **THEN** `tidy` lo migra a la raíz y borra el directorio de la app

#### Scenario: App sin src
- **WHEN** `apps/web` usa `app/` en su raíz y no tiene `src/`
- **THEN** `init` y `check` terminan con el error de `src/` obligatorio y no escriben nada

### Requirement: Conflictos de init
Si ya existe `config.ts` y el modo (`--routing`) o los idiomas (`--locales`, `--default`) que el usuario pidió explícitamente difieren de los del archivo, `init` SHALL devolver `conflicts` con una línea por diferencia y MUST NOT escribir ningún archivo (los ausentes salen `skipped`), para no dejar la app en un estado mixto. Las opciones no pedidas MUST NOT generar conflicto.

#### Scenario: Otro modo
- **WHEN** la app Next está en modo cookie y se ejecuta `init --routing url`
- **THEN** `conflicts` dice que `config.ts` está en modo cookie, no se crea `proxy.ts` y el resto sale `exists` o `skipped`

#### Scenario: Otros idiomas
- **WHEN** `config.ts` tiene `es, en` y se ejecuta `init --locales es,en,pt-BR`
- **THEN** `conflicts` informa ambas listas y nada se modifica

#### Scenario: Sin diferencias
- **WHEN** se repite `init` con las mismas opciones
- **THEN** `conflicts` es `[]` y los archivos salen `exists`

### Requirement: Generador estable con el prettier del deck
El generador SHALL escribir `generated.ts` y los bundles ya formateados como los deja el prettier del deck (`arrowParens: "avoid"`: `module => …` sin paréntesis), de modo que formatearlos no los deje `stale` en `check`.

#### Scenario: Formatear generated.ts
- **WHEN** se corre el prettier del deck sobre `generated.ts` y los bundles
- **THEN** `check` informa `generated: ok`

### Requirement: Categorías de plural en status
`status` SHALL informar, en cada ítem, `plurals`: por cada clave pendiente o a retraducir cuya entrada del idioma por defecto usa categorías de plural, las categorías que exige el idioma destino según `Intl.PluralRules`.

#### Scenario: es a ru
- **WHEN** `files` en `es` tiene `one` y `other` y `ru` no está traducido
- **THEN** el ítem de `ru` trae `plurals.files` igual a `one`, `few`, `many`, `other`

### Requirement: locale.map.ts sincronizado con config.ts
`check` SHALL marcar `locale.map.ts` como desfasado (`localeMap: "stale"`, `ok: false`) si faltan o sobran idiomas respecto de `locales` de `config.ts`; `tidy`, `generate` y `apply` SHALL agregar los que faltan (nombre nativo de `Intl.DisplayNames`, `lang` y `dir`) y quitar los que sobran, conservando las entradas ya editadas.

#### Scenario: Idioma nuevo
- **WHEN** `config.ts` agrega `ja` y `pt-BR` y se ejecuta `tidy`
- **THEN** `locale.map.ts` tiene `日本語` y `Português (Brasil)` y conserva una etiqueta editada a mano

#### Scenario: Idioma quitado
- **WHEN** `config.ts` quita `en` y se ejecuta `generate`
- **THEN** `en` desaparece de `locale.map.ts` y `check` informa `localeMap: "ok"`

### Requirement: Códigos de salida de init y check
`init` con `conflicts` y `check` con `ok: false` SHALL terminar con código 1; `check` con `ok: true`, con 0.

#### Scenario: Conflicto de init
- **WHEN** `init --routing url` se ejecuta sobre un `config.ts` en modo cookie
- **THEN** devuelve `conflicts` y sale con 1

### Requirement: cacheComponents en modo cookie
`init --routing cookie` en una app Next con `cacheComponents: true` SHALL devolver `cacheComponents` en `conflicts` y, en `next`, dos salidas (desactivarlo o `--routing url`), sin escribir nada; la primera MUST mencionar `partialPrefetching`, que exige `cacheComponents`. Con `--write-next-config` SHALL escribir `cacheComponents: false` y `partialPrefetching: false` (si estaba en `true`) en `next.config` y crear las plantillas; sin esa opción nunca edita `next.config`. El modo URL no se ve afectado.

#### Scenario: Conflicto
- **WHEN** `next.config.ts` tiene `cacheComponents: true` y se ejecuta `init --routing cookie`
- **THEN** sale con 1, `conflicts` empieza por `cacheComponents:`, `next` menciona `partialPrefetching` y no se crea `src/i18n`

#### Scenario: Escribir la config
- **WHEN** `next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true` y se repite con `--write-next-config`
- **THEN** `next.config.ts` queda con `cacheComponents: false` y `partialPrefetching: false` y `files` lo marca `updated`

#### Scenario: Modo URL
- **WHEN** se ejecuta `init --routing url` con `cacheComponents: true`
- **THEN** funciona y `next.config.ts` no cambia

### Requirement: Plantilla saveLocale de React
Las plantillas `saveLocale` (React y Next) SHALL importar `LOCALE_MAP` de `@i18n/locale.map` (nunca con `../`) y lanzar si el idioma no es una clave de `LOCALE_MAP`.

#### Scenario: Plantilla
- **WHEN** `init` crea `src/i18n/actions/saveLocale.ts` en cualquier modo
- **THEN** importa `LOCALE_MAP` de `@i18n/locale.map` y valida con `Object.hasOwn(LOCALE_MAP, locale)`

### Requirement: I18nAppProvider creado por init
`init` SHALL crear siempre `<src>/providers/I18nAppProvider.tsx` (React, Next en modo cookie y Next en modo URL) sin pisarlo si existe (`exists`): en React envuelve `I18nProvider i18n={i18n}` de `@haui-ju/i18n/react` con `children`; en Next es `type Props = ComponentProps<typeof I18nProvider>` de `@haui-ju/i18n/next/client` y no lleva `'use client'` ni `broadcast`. Los pasos de `next` SHALL indicar que `main.tsx` (Vite) y el layout (Next) usan `I18nAppProvider` de `@providers/I18nAppProvider` y SHALL incluir la nota fija del alias `@providers/*` → `<src>/providers/*`.

#### Scenario: React
- **WHEN** se ejecuta `init` en una app Vite
- **THEN** `src/providers/I18nAppProvider.tsx` se crea con `I18nProvider i18n={i18n}` y `next` pide usarlo en `src/main.tsx` y declarar `@providers/*`

#### Scenario: Next
- **WHEN** se ejecuta `init --routing cookie` o `--routing url`
- **THEN** el provider se crea sin `'use client'` y `next` indica `<I18nAppProvider {...i18n}>` en el layout

#### Scenario: Archivo editado
- **WHEN** `I18nAppProvider.tsx` ya existe con otro contenido
- **THEN** `files` lo marca `exists` y no se modifica

### Requirement: add-broadcast-channel
`i18n.mjs add-broadcast-channel` SHALL, en este orden: (0) salir con 1 si falta `<src>/i18n/config.ts`; (1) si el config tiene `routing` (modo URL), imprimir un texto fijo que explica que broadcast no cambia nada (cada pestaña sigue su URL), salir con 0 y no modificar nada; (2) detenerse con 1, sin modificar nada, en el primer paso que falte, con `guide` fija que lista los pasos que quedan con su comando exacto: `@haui-ju/web` ausente del `package.json` de la app (`/deck-core-add web`), la skill `deck-front-web` no instalada en `.claude/skills/` del proyecto ni en `~/.claude/skills/` (`npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y`), y `<src>/web/broadcast-channel/config.ts` ausente (`/deck-front-web init broadcast-channel`); (3) conectar: en Next (cookie) reescribir `<src>/providers/I18nAppProvider.tsx` a la versión con `'use client'`, `Broadcast`, `Omit<…, 'broadcast'>` y `broadcast={Broadcast}` solo si es la versión de `init` (si falta, lo crea; si es la versión con broadcast, no cambia nada; si otro, lo rechaza con 1 y muestra las 4 ediciones a mano), y en Vite agregar `import { Broadcast } from '@haui-ju/web/broadcast-channel';` y `broadcast: Broadcast,` al `createI18n({…})` de `<src>/i18n/config.ts` (o rechazar con 1 y las 2 ediciones si no hay esa llamada o ya hay otra opción `broadcast`). Repetirlo SHALL informar `status: "already"` (texto fijo "Ya conectado") sin cambiar archivos. Los textos MUST estar escritos en el script y la skill MUST mostrarlos tal cual. Con `--app` en un Turborepo SHALL trabajar sobre esa app, buscando la skill en el proyecto raíz.

#### Scenario: Falta el paquete
- **WHEN** `@haui-ju/web` no está en el `package.json`
- **THEN** sale con 1, `guide` lista los 3 pasos empezando por `/deck-core-add web` y no cambia ningún archivo

#### Scenario: Falta la skill
- **WHEN** el paquete está y `deck-front-web` no está en el proyecto ni en `~/.claude/skills`
- **THEN** `guide` empieza por el comando `npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y` y sigue con `/deck-front-web init broadcast-channel`

#### Scenario: Falta el config de web
- **WHEN** paquete y skill están y falta `src/web/broadcast-channel/config.ts`
- **THEN** `guide` trae solo `/deck-front-web init broadcast-channel`

#### Scenario: Modo URL
- **WHEN** `config.ts` tiene `routing`
- **THEN** sale con 0, imprime el texto fijo, `files` va vacío y no cambia nada aunque falten los pasos

#### Scenario: Next conecta
- **WHEN** todo está y `I18nAppProvider.tsx` es el de `init`
- **THEN** queda igual al de `assets/I18nAppProvider.next.broadcast.tsx.tmpl` y la segunda vez dice `already`

#### Scenario: Next editado
- **WHEN** `I18nAppProvider.tsx` tiene otro contenido
- **THEN** sale con 1, lista las 4 ediciones y no lo toca

#### Scenario: Vite conecta
- **WHEN** todo está en una app Vite
- **THEN** `src/i18n/config.ts` tiene el import y `broadcast: Broadcast,` al final del objeto de `createI18n`, y la segunda vez dice `already`

#### Scenario: Vite sin createI18n
- **WHEN** `config.ts` no tiene `createI18n({` o ya trae otro `broadcast`
- **THEN** sale con 1, muestra las 2 ediciones y no lo modifica

#### Scenario: Turborepo
- **WHEN** se usa `--app web` y la skill está en el `.claude/skills/` de la raíz
- **THEN** valida el `package.json` de `apps/web` y conecta sus archivos

### Requirement: apply solo escribe en ámbitos reales
`apply` SHALL aceptar únicamente los ámbitos que el script descubre (carpetas de diccionarios bajo `<src>/`) y MUST rechazar cualquier otro con un error JSON sin escribir nada. Antes de escribir MUST validar toda la entrada (estructura, ámbitos, idiomas, claves y formas).

#### Scenario: ámbito fuera del proyecto
- **WHEN** el JSON trae `{"../outside": { "en": {…} }}`
- **THEN** sale con 1, `ok` es false y no se crea `../outside/en.locale.ts`

#### Scenario: estructura inválida
- **WHEN** el JSON es `{"src/views/products/i18n": {"en": null}}`, `"x"` o `null`
- **THEN** sale con 1 con un error JSON y `en.locale.ts` no cambia

### Requirement: apply informa los fallos de escritura
Si una escritura falla, `apply` SHALL salir con 1 informando `written` y `errors`, y MUST dejar en el lock los archivos ya escritos.

#### Scenario: carpeta de solo lectura
- **WHEN** la segunda carpeta de ámbito no se puede escribir
- **THEN** `written` contiene el primer `en.locale.ts` y `status` solo deja pendiente el segundo ámbito

### Requirement: diccionarios leídos sin ejecutar código
El script SHALL leer `*.locale.ts` con un lector de literales (objetos, listas, textos con `'`, `"` o `` ` `` sin `${}`, números, booleanos, `null`, comas finales, comentarios, `export default … as const` y `satisfies …`) y MUST NOT ejecutar código. Lo demás MUST fallar con JSON que nombra el archivo y la línea.

#### Scenario: código en un diccionario
- **WHEN** `src/views/products/i18n/es.locale.ts` contiene una llamada a función
- **THEN** `status` sale con 1, el error nombra `es.locale.ts:<línea>` y no se ejecuta nada

### Requirement: comentarios ignorados en config.ts
`add-broadcast-channel`, `init` y el modo SHALL ignorar comentarios y el contenido de textos al buscar `createI18n({`, `routing:` y el import de `Broadcast`.

#### Scenario: createI18n en un comentario
- **WHEN** `src/i18n/config.ts` solo tiene `createI18n({` dentro de un comentario
- **THEN** `add-broadcast-channel` sale con 1 con las ediciones a mano y no modifica el archivo

### Requirement: tidy respalda antes de borrar
`tidy` SHALL copiar cada `<idioma>.locale.ts` de un idioma que salió de `config.ts` a `.haui-deck/i18n/removed/<fecha>/<misma ruta>` antes de borrarlo e informarlo en `backedUp`. En un Turborepo la carpeta es `.haui-deck/i18n/<app>/removed/<fecha>/`.

#### Scenario: idioma que sale
- **WHEN** `en` sale de `locales` y `src/views/products/i18n/en.locale.ts` tenía ediciones
- **THEN** la copia existe bajo `.haui-deck/i18n/removed/` con el mismo contenido y `backedUp` la lista

### Requirement: guías con --app
En un Turborepo, todo comando de los textos fijos (`/deck-core-add …`, `/deck-front-web init broadcast-channel …`, `/deck-front-i18n …`) SHALL llevar `--app <nombre>`; `npx skills add` no cambia. `init` MUST incluir `app` en su salida. Desde la raíz sin `--app`, el error SHALL añadir el comando exacto por app (`/deck-front-i18n <comando> --app <app>`).

#### Scenario: falta la config de broadcast
- **WHEN** se ejecuta `add-broadcast-channel --app docs` en un Turborepo sin `src/i18n/config.ts`
- **THEN** el error trae `/deck-front-i18n init --app docs` y `/deck-front-i18n add-broadcast-channel --app docs`

#### Scenario: raíz sin --app
- **WHEN** se ejecuta `add-broadcast-channel` en la raíz de un Turborepo con las apps `web` y `docs`
- **THEN** el error lista `/deck-front-i18n add-broadcast-channel --app web` y `/deck-front-i18n add-broadcast-channel --app docs`

### Requirement: generated.ts seguro
`generated.ts` y los bundles SHALL usar identificadores únicos (sufijo `_2`, `_3`…) y escapar los import; una carpeta con espacios, comillas, comillas invertidas o barras invertidas MUST rechazarse con un error JSON sin escribir `generated.ts`.

#### Scenario: foo-bar y foo_bar
- **WHEN** hay ámbitos `src/views/foo-bar/i18n` y `src/views/foo_bar/i18n`
- **THEN** `generated.ts` importa `es_foo_bar` y `es_foo_bar_2`

### Requirement: notas según el estado real
`init` SHALL pedir instalar `@haui-ju/i18n` solo si falta en el `package.json` de la app y con el comando `/deck-core-add i18n`; `check` y `status` SHALL incluir `warnings` con ese comando si falta. `check` y `status` MUST informar el error real de las rutas del config en lugar de pedir `init`.

#### Scenario: paquete instalado
- **WHEN** el `package.json` declara `@haui-ju/i18n`
- **THEN** `next` de `init` no pide instalarlo y `check` no trae `warnings`

### Requirement: argumentos y errores en JSON
El script SHALL validar los argumentos (valor faltante, opción desconocida, comando desconocido, `package.json` que no es un objeto) y MUST emitir todo fallo como JSON con `ok: false`, `errors` y `nota` (y `uso` en errores de argumentos).

#### Scenario: opción desconocida
- **WHEN** se ejecuta `init --bogus`
- **THEN** sale con 1 con JSON que trae `errors` y `uso`

### Requirement: escrituras sin seguir enlaces simbólicos
El script SHALL resolver los enlaces simbólicos antes de escribir y MUST rechazar con un error JSON (`ok: false`, `nota`) toda escritura cuyo destino, o su ancestro existente, salga de la app (o del proyecto en un Turborepo). `apply` y `tidy` MUST comprobarlo antes de tocar ningún archivo.

#### Scenario: diccionario enlazado hacia fuera
- **WHEN** `src/views/products/i18n/en.locale.ts` es un enlace simbólico a un archivo fuera del proyecto y se ejecuta `apply`
- **THEN** sale 1 con un error que menciona el enlace simbólico y el archivo de fuera no cambia

#### Scenario: lock o respaldos enlazados hacia fuera
- **WHEN** `.haui-deck/i18n` o `.haui-deck/i18n/removed` apuntan fuera y se ejecuta `apply` o `tidy`
- **THEN** sale 1, no se escribe nada fuera y `tidy` no borra el `<idioma>.locale.ts` huérfano

### Requirement: lectura de config.ts
`locales`, `defaultLocale` y `routing` SHALL leerse solo del primer nivel del objeto de configuración (`createI18n({…})`, `createI18nProxy({…})` o `i18nConfig`), sobre código sin comentarios ni contenido de textos. El enmascarado MUST seguir plantillas anidadas.

#### Scenario: señuelo antes de createI18n
- **WHEN** `src/i18n/config.ts` tiene antes un objeto con `locales: ['fr', 'de']`
- **THEN** `check` informa los idiomas del `createI18n` y `generate` no crea bundles de `fr`

#### Scenario: plantilla anidada en add-broadcast-channel
- **WHEN** el `createI18n` contiene ``label: `a${ `}` }b` ``
- **THEN** `broadcast: Broadcast,` queda dentro del objeto, el archivo queda balanceado y, si no puede leerse con seguridad, se rechaza con las ediciones a mano

#### Scenario: routing anidado
- **WHEN** `persist: { routing: 'x' }` está anidado en el `createI18n`
- **THEN** el modo sigue siendo `vite` (no `url`)

### Requirement: claves, prefijos y profundidad
Las claves `constructor`, `toString`, `valueOf` y `hasOwnProperty` SHALL tratarse como claves normales (`pending`). Una clave `__proto__` en un diccionario MUST dar un error con archivo y línea; una carpeta de ámbito `__proto__` MUST generar `['__proto__']:`. Dos carpetas con el mismo prefijo MUST detener `check`, `status`, `generate` y `apply` con un error que nombra ambas. Un diccionario anidado a más de 200 niveles MUST dar un error con archivo y línea.

#### Scenario: prefijos repetidos
- **WHEN** existen `src/components/Home/i18n` y `src/views/home/i18n`
- **THEN** `check` sale 1 con un error que nombra las dos carpetas y `generated.ts` no se escribe

### Requirement: satisfies, CRLF y claves Unicode
Tras `satisfies` el script SHALL leer la expresión de tipo (`<>`, `{}`, `()`, `[]`, textos, `|`, `&`) y exigir solo espacios, comentarios o `;` después. `add-broadcast-channel` MUST conservar CRLF. Las claves sin comillas SHALL aceptar identificadores Unicode; getters, setters, métodos y propiedades abreviadas MUST rechazarse con un mensaje que lo diga.

#### Scenario: satisfies sin punto y coma
- **WHEN** `es.locale.ts` termina en ``satisfies Foo`` seguido de `console.log(1)`
- **THEN** el script falla con `hay código después del diccionario` y la línea

### Requirement: Alias de React según el tsconfig
En React (Vite), `init` SHALL incluir una nota fija con el fragmento exacto de `compilerOptions.paths` y de `resolve.alias` de `vite.config.ts` para `@i18n/*`, `@i18n-app/*` y `@providers/*`. Si `tsconfig.json` es solution-style (`"files": []` y `references`), MUST apuntar al tsconfig referenciado que incluye `src` (`tsconfig.app.json`) y explicar el fallo TS2307.

#### Scenario: Solution-style
- **WHEN** `tsconfig.json` tiene `"files": []` y referencia `./tsconfig.app.json` con `"include": ["src"]`
- **THEN** `next` dice «En tsconfig.app.json, dentro de compilerOptions:» con los tres `paths` y el bloque `resolve.alias`

### Requirement: locale.map.ts con un solo símbolo
`locale.map.ts` SHALL exportar únicamente `LOCALE_MAP` (`Record<Locale, { label, lang, dir }>`), sin `mapLocale` ni `mapLocales`.

#### Scenario: Plantilla
- **WHEN** `init` crea `src/i18n/locale.map.ts`
- **THEN** tiene un solo `export` y `check` informa `localeMap: "ok"`

### Requirement: I18nAppProvider con prettier
Las plantillas de `I18nAppProvider` SHALL pasar `prettier --check` con `printWidth: 100` del `.prettierrc` del deck.

#### Scenario: React
- **WHEN** `init` crea `src/providers/I18nAppProvider.tsx` en una app Vite
- **THEN** ninguna línea supera 100 caracteres y `prettier --check` pasa
