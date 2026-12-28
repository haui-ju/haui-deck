## ADDED Requirements

### Requirement: Modos de la skill
`/deck-front-i18n` SHALL aceptar `init` o `sync` como argumento; sin argumento SHALL comportarse como `sync`. `generate` MUST NOT ser un argumento de la skill; el comando `generate` de `i18n.mjs` SHALL seguir existiendo para uso interno.

#### Scenario: Sin argumento
- **WHEN** se invoca `/deck-front-i18n` sin argumentos
- **THEN** valida, traduce lo pendiente y resuelve estados como `sync`

#### Scenario: Argumento init
- **WHEN** se invoca `/deck-front-i18n init`
- **THEN** crea las plantillas y no traduce ni genera `generated.ts`

### Requirement: Plantillas iniciales con init
`i18n.mjs init` SHALL crear `src/i18n/config.ts`, `src/i18n/locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin sobrescribir los existentes (con `--next` también `src/i18n/actions/saveLocale.ts`), validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes. `init` MUST ejecutarse sin que exista `config.ts`.

#### Scenario: Primera vez
- **WHEN** se ejecuta `i18n.mjs init --locales es,en --default es` en un proyecto vacío
- **THEN** crea esos archivos y `config.ts` contiene `locales: ['es', 'en'] as const` y `defaultLocale: 'es'`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** lo informa `exists` y no lo modifica

#### Scenario: Idioma inexistente
- **WHEN** `--locales es,xx`
- **THEN** termina con error y no escribe nada

#### Scenario: Next
- **WHEN** se ejecuta con `--next`
- **THEN** también crea `src/i18n/actions/saveLocale.ts` y `config.ts` lo importa como `save`

### Requirement: Escritura de init con rutas aprobadas
`i18n.mjs init` SHALL exigir las rutas aprobadas y escribir bajo `paths.src`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app`
- **THEN** escribe `app/i18n/config.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** termina con error que pide `/deck-core-init` y no escribe
