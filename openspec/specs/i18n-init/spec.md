# i18n-init Specification

## Purpose

Crear las plantillas iniciales de i18n sobre `@haui-ju/i18n` sin pisar nada (F4.27).

## Requirements

### Requirement: Plantillas iniciales con init
`deck-front-i18n-init` SHALL crear `src/i18n/config.ts`, `src/i18n/locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin sobrescribir los existentes (con `--next` también `src/i18n/actions/saveLocale.ts`), validar los idiomas antes de escribir e indicar instalar `@haui-ju/i18n` con el gestor de paquetes.

#### Scenario: Primera vez
- **WHEN** se ejecuta `init.mjs --locales es,en --default es` en un proyecto vacío
- **THEN** crea esos archivos y `config.ts` contiene `locales: ['es', 'en'] as const` y `defaultLocale: 'es'`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** lo informa `exists` y no lo modifica

#### Scenario: Idioma inexistente
- **WHEN** `--locales es,xx`
- **THEN** termina con error y no escribe nada

### Requirement: Escritura con rutas aprobadas
`init.mjs` SHALL exigir las rutas aprobadas y escribir bajo `paths.src`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app`
- **THEN** escribe `app/i18n/config.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** termina con error que pide `/deck-core-init` y no escribe
