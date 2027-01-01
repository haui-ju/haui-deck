## MODIFIED Requirements

### Requirement: Plantillas iniciales con init
`i18n.mjs init` SHALL crear `<src>/i18n/config.ts`, `<src>/i18n/locale.map.ts`, `<src>/i18n-app/<defaultLocale>.locale.ts` y la carpeta `<src>/i18n/actions/` sin sobrescribir los existentes (`<src>` es la carpeta de código de la app: `src` o, si la app no la usa, su raíz), validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes, declarar los alias `@i18n/*`, `@i18n-app/*` y el de cada carpeta con diccionarios (`@views/*`…) y, en Next modo cookie, cablear `app/layout.tsx` (`loadI18n`, `<html lang dir>`, `<I18nProvider>`). `actions/` SHALL contener `resolveLocale.ts` y `saveLocale.ts` en React y en Next con el idioma en cookie (en Next con el idioma en la URL solo `saveLocale.ts`, porque el idioma sale de la URL): en React son funciones `async` y en Next server actions (`'use server'`), ambas con un `TODO` que explica qué implementar (sin backend, `resolveLocale` devuelve `undefined` y `saveLocale` no hace nada). En Next `saveLocale.ts` SHALL validar el idioma contra los cargadores de `generated.ts` sin importar `config.ts` y lanzar si no es válido. `config.ts` SHALL importarlos (`resolve: resolveLocale` y `persist: { storage: 'cookie', save: saveLocale }`; `persist` no cambia de forma). `init` MUST ejecutarse sin que exista `config.ts`. El tipo de app SHALL salir de su `package.json` (`next`, o `react` con `vite`); `--next` se conserva como sinónimo de `--routing cookie`. El `config.ts` creado SHALL escribir `resolveTimeout: 500` de forma explícita (en Next con el idioma en la URL no hay `resolve`) y, en React, también `loadTimeout: 5_000`; en Next cookie no escribe `loadTimeout`.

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
- **WHEN** la app de un Turborepo tiene `app/` en su raíz y no `src/`
- **THEN** los archivos se crean en `<app>/i18n/…` y `<app>/i18n-app/…`, y no se crea `<app>/src`

### Requirement: Modo URL en init
En una app Next, `init` SHALL exigir `--routing cookie|url` y MUST NOT asumir el modo: sin él termina con un mensaje que pide elegir y no escribe nada. Con `--routing url` SHALL crear `config.ts` con `routing: { url: lang, param: 'lang' }` (`lang` de `next/root-params`) y `persist: { storage: 'cookie', save: saveLocale }`, `proxy.ts` con `createI18nProxy({ locales, defaultLocale, persist: 'cookie' })` y el `matcher` donde Next lo carga (`src/proxy.ts` si existe `src/app`, si no `proxy.ts` en la raíz de la app), y `actions/saveLocale.ts` validada. El `matcher` SHALL ser el literal de `i18nMatcher` (deja pasar `_next`, `api`, `/.well-known/` y los archivos con una extensión conocida, y prefija una ruta con punto que no es un archivo), con el punto escapado dos veces dentro de la cadena de `proxy.ts` (`\\.`); el `matcher` viejo `.*\\..*` MUST NOT generarse. Devuelve en `next` los pasos para mover `app/*` a `app/[lang]/*`, `generateStaticParams` con `localeParams` y `<html lang={i18n.locale} dir={i18n.dir}>`; MUST NOT mover ni modificar archivos del usuario. En React no pregunta el modo y `--routing url` o `--next` se rechazan.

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
- **THEN** crea `proxy.ts` en la raíz de la app, no `src/proxy.ts`

#### Scenario: React
- **WHEN** `init` en una app React (Vite)
- **THEN** no pregunta el modo y crea la config de `createI18n`

#### Scenario: Segunda vez
- **WHEN** se ejecuta `init` por segunda vez
- **THEN** todos los archivos salen `exists` y no se modifican
