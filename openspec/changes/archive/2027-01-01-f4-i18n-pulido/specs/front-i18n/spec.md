## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Categorías de plural en status
`status` SHALL informar, en cada ítem, `plurals`: por cada clave pendiente o a retraducir cuya entrada del idioma por defecto usa categorías de plural, las categorías que exige el idioma destino según `Intl.PluralRules`.

#### Scenario: es a ru
- **WHEN** `files` en `es` tiene `one` y `other` y `ru` no está traducido
- **THEN** el ítem de `ru` trae `plurals.files` igual a `one`, `few`, `many`, `other`
