## MODIFIED Requirements

### Requirement: Plantillas iniciales con init
`i18n.mjs init` SHALL crear `src/i18n/config.ts`, `src/i18n/locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin sobrescribir los existentes, validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes. En una app Next (modo cookie o URL) también SHALL crear `src/i18n/actions/saveLocale.ts`, que SHALL validar el idioma contra los cargadores de `generated.ts` sin importar `config.ts` y lanzar si no es válido, con un `TODO` para autenticar al usuario. `init` MUST ejecutarse sin que exista `config.ts`. El tipo de app SHALL salir de su `package.json` (`next`, o `react` con `vite`); `--next` se conserva como sinónimo de `--routing cookie`. El `config.ts` creado SHALL escribir `resolveTimeout: 1_500` de forma explícita y, en React, también `loadTimeout: 5_000`; en Next cookie no escribe `loadTimeout`.

#### Scenario: Primera vez
- **WHEN** se ejecuta `i18n.mjs init --locales es,en --default es` en una app React (Vite) vacía
- **THEN** crea esos archivos y `config.ts` contiene `locales: ['es', 'en'] as const`, `defaultLocale: 'es'`, `resolveTimeout: 1_500` y `loadTimeout: 5_000`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** lo informa `exists` y no lo modifica

#### Scenario: Idioma inexistente
- **WHEN** `--locales es,xx`
- **THEN** termina con error y no escribe nada

#### Scenario: Next
- **WHEN** se ejecuta en una app Next con `--routing cookie` (o `--next`)
- **THEN** también crea `src/i18n/actions/saveLocale.ts`, `config.ts` lo importa como `save`, contiene `resolveTimeout: 1_500` y no contiene `loadTimeout`

#### Scenario: saveLocale valida
- **WHEN** se ejecuta en una app Next
- **THEN** `saveLocale.ts` comprueba `Object.hasOwn(loaders, locale)` con `loaders` de `../generated` y no importa `config`

### Requirement: Escritura de init con rutas aprobadas
`i18n.mjs init` SHALL exigir las rutas aprobadas y escribir bajo `paths.src` (en un Turborepo, bajo `src` de la app y exigiendo `packages.approved`).

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app`
- **THEN** escribe `app/i18n/config.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** termina con error que pide `/deck-core-init` y no escribe

## ADDED Requirements

### Requirement: Modo URL en init
En una app Next, `init` SHALL exigir `--routing cookie|url` y MUST NOT asumir el modo: sin él termina con un mensaje que pide elegir y no escribe nada. Con `--routing url` SHALL crear `config.ts` con `routing: { url: lang, param: 'lang' }` (`lang` de `next/root-params`) y `persist: { storage: 'cookie', save: saveLocale }`, `src/proxy.ts` con `createI18nProxy({ locales, defaultLocale, persist: 'cookie' })` y el `matcher`, y `saveLocale.ts` validada. Devuelve en `next` los pasos para mover `app/*` a `app/[lang]/*`, `generateStaticParams` con `localeParams` y `<html lang={i18n.locale} dir={i18n.dir}>`; MUST NOT mover ni modificar archivos del usuario. En React no pregunta el modo y `--routing url` o `--next` se rechazan.

#### Scenario: Next sin modo
- **WHEN** `init` se ejecuta en una app Next sin `--routing`
- **THEN** termina con error que pide elegir cookie o url y no escribe nada

#### Scenario: Modo URL
- **WHEN** `init --routing url` en una app Next
- **THEN** crea `config.ts` con `routing`, `src/proxy.ts`, `saveLocale.ts` y devuelve en `next` los pasos de `app/[lang]`, `localeParams` y `dir`

#### Scenario: React
- **WHEN** `init` en una app React (Vite)
- **THEN** no pregunta el modo y crea la config de `createI18n`

#### Scenario: Segunda vez
- **WHEN** se ejecuta `init` por segunda vez
- **THEN** todos los archivos salen `exists` y no se modifican

### Requirement: Proxy sincronizado con config
Si existe `src/proxy.ts`, `check` SHALL informar su estado (`proxy`: `ok`, `stale` o `invalid`) y fallar si no es `ok`; `tidy`, `generate` y `apply` SHALL reescribir en él la lista `locales` y `defaultLocale` para que igualen los de `config.ts`, sin tocar el resto del archivo.

#### Scenario: Proxy desfasado
- **WHEN** `config.ts` agrega un idioma y `proxy.ts` no
- **THEN** `check` informa `proxy: stale` y falla, y `tidy` reescribe la lista y `check` informa `ok`

#### Scenario: Proxy ilegible
- **WHEN** `proxy.ts` no tiene `locales` y `defaultLocale` literales
- **THEN** `check` informa `invalid` y falla

### Requirement: i18n por app en Turborepo
Con `workspace` en `.haui-deck/config.yaml`, todos los comandos de `i18n.mjs` SHALL trabajar sobre la app resuelta (`--app <nombre>` o el directorio actual), usar `packages.approved` (no `paths`) y la carpeta `src` de la app, y guardar los locks en `.haui-deck/i18n/<app>/` de la raíz del monorepo. El config de la raíz MUST ganar sobre un `.haui-deck` suelto dentro de la app, y `tidy` SHALL traer a la raíz los locks que hayan quedado en `<app>/.haui-deck/i18n/`.

#### Scenario: Desde la carpeta de la app
- **WHEN** `apply` o `check` se ejecutan desde `apps/web` sin bloque `paths`
- **THEN** funcionan con `packages.approved` y escriben el lock en `.haui-deck/i18n/web/` de la raíz

#### Scenario: App no decidible
- **WHEN** se ejecuta desde la raíz sin `--app`
- **THEN** termina con error que lista las apps

#### Scenario: Lock dentro de la app
- **WHEN** existe `apps/web/.haui-deck/i18n/*.lock.json`
- **THEN** `tidy` lo migra a la raíz y borra el directorio de la app
