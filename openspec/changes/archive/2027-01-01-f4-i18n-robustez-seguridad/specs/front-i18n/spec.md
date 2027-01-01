## MODIFIED Requirements

### Requirement: Plantillas iniciales con init
`i18n.mjs init` SHALL crear `src/i18n/config.ts`, `src/i18n/locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin sobrescribir los existentes (con `--next` también `src/i18n/actions/saveLocale.ts`, que SHALL validar el idioma contra los cargadores de `generated.ts` sin importar `config.ts` y lanzar si no es válido, con un `TODO` para autenticar al usuario), validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes. `init` MUST ejecutarse sin que exista `config.ts`. El `config.ts` creado SHALL escribir `resolveTimeout: 1_500` de forma explícita y, en React (sin `--next`), también `loadTimeout: 5_000`; con `--next` no escribe `loadTimeout`.

#### Scenario: Primera vez
- **WHEN** se ejecuta `i18n.mjs init --locales es,en --default es` en un proyecto vacío
- **THEN** crea esos archivos y `config.ts` contiene `locales: ['es', 'en'] as const`, `defaultLocale: 'es'`, `resolveTimeout: 1_500` y `loadTimeout: 5_000`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** lo informa `exists` y no lo modifica

#### Scenario: Idioma inexistente
- **WHEN** `--locales es,xx`
- **THEN** termina con error y no escribe nada

#### Scenario: Next
- **WHEN** se ejecuta con `--next`
- **THEN** también crea `src/i18n/actions/saveLocale.ts`, `config.ts` lo importa como `save`, contiene `resolveTimeout: 1_500` y no contiene `loadTimeout`

#### Scenario: saveLocale valida
- **WHEN** se ejecuta con `--next`
- **THEN** `saveLocale.ts` comprueba `Object.hasOwn(loaders, locale)` con `loaders` de `../generated` y no importa `config`
