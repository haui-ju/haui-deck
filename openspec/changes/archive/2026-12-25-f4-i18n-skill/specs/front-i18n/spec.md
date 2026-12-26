## MODIFIED Requirements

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
La skill SHALL traducir solo las claves nuevas o cambiadas del idioma por defecto (hash por clave en `.haui-deck/i18n.lock.json`), eliminar las sobrantes y crear el archivo de cada idioma nuevo en cada ámbito, y escribir `src/i18n/generated.ts` con el diccionario por defecto estático, los demás idiomas con `loadScopes` y el `Register` de tipos; cada ámbito lleva el prefijo de su carpeta dueña y `src/i18n-app/` el prefijo vacío.

#### Scenario: Una clave cambia
- **WHEN** solo cambia `title` en el idioma por defecto
- **THEN** `status` lista únicamente `title` como pendiente y `apply` no modifica las demás traducciones

#### Scenario: Prefijos
- **WHEN** existen `views/billing/invoices/i18n/es.locale.ts` y `src/i18n-app/es.locale.ts`
- **THEN** `generated.ts` los registra con los prefijos `billing.invoices` y `''` e importa por `@views/…` y `@i18n-app/…`

#### Scenario: generated.ts desactualizado
- **WHEN** se agrega un idioma al config
- **THEN** `status` informa `generated: stale` y `generate` lo reescribe

### Requirement: Idiomas huérfanos
`status` SHALL informar en `orphans` los archivos `*.locale.ts` de idiomas que ya no están en `locales`, sin borrarlos ni hacer fallar `check`.

#### Scenario: Idioma quitado
- **WHEN** se quita `en` del config
- **THEN** `orphans` lista `en.locale.ts` y el `generated.ts` regenerado ya no lo carga

## ADDED Requirements

### Requirement: Plantillas iniciales con init
`init` SHALL crear `src/i18n/config.ts`, `src/i18n/locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin sobrescribir los existentes (con `--next` también `src/i18n/actions/saveLocale.ts`) e indicar instalar `@haui-ju/i18n` con el gestor de paquetes.

#### Scenario: Primera vez
- **WHEN** se ejecuta `init --locales es,en --default es` en un proyecto vacío
- **THEN** crea esos archivos y `config.ts` contiene `locales: ['es', 'en'] as const` y `defaultLocale: 'es'`

#### Scenario: Archivo existente
- **WHEN** `src/i18n/config.ts` ya existe
- **THEN** `init` lo informa `exists` y no lo modifica

### Requirement: Escritura con rutas aprobadas
`init`, `generate` y `apply` SHALL exigir las rutas aprobadas; `check` y `status` no. Los archivos se escriben bajo `paths.src` y `locales`/`defaultLocale` se leen de `<paths.src>/i18n/config.ts`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app` y se ejecuta `init`
- **THEN** escribe `app/i18n/config.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `generate`
- **THEN** termina con error que pide `/deck-core-init` y no escribe

## REMOVED Requirements

### Requirement: Traducción en tiempo de ejecución
**Reason**: El runtime vive en el paquete; ver `i18n-package` («Traducción»).
**Migration**: ninguna.

### Requirement: Cambio de idioma sin parpadeo
**Reason**: Ver `i18n-package` («Cambio de idioma»).
**Migration**: ninguna.

### Requirement: Arranque en el idioma guardado
**Reason**: Ver `i18n-package` («Idioma inicial»).
**Migration**: ninguna.

### Requirement: Persistencia del idioma
**Reason**: Ver `i18n-package` («Formas de `persist`»).
**Migration**: ninguna.

### Requirement: Variables con renderer
**Reason**: Ver `i18n-package` («Hooks de React»).
**Migration**: ninguna.

### Requirement: Partes del texto
**Reason**: Ver `i18n-package` («Traducción»).
**Migration**: ninguna.

### Requirement: Idioma inicial del navegador
**Reason**: Ver `i18n-package` («Idioma inicial»).
**Migration**: ninguna.

### Requirement: Atributo lang del documento
**Reason**: Ver `i18n-package` («`<html lang>`»).
**Migration**: ninguna.

### Requirement: Claves de configuración booleanas
**Reason**: `detect` y `htmlLang` son opciones de `createI18n`, ya no de `config.yaml`.
**Migration**: ninguna.

### Requirement: Índices por ámbito
**Reason**: Ya no hay `index.ts` por ámbito: lo reemplaza `src/i18n/generated.ts` («Regenerado incremental»).
**Migration**: ninguna.

### Requirement: Sin texto literal en el JSX
**Reason**: El test `i18n-literals` ya no existe en el repo; vuelve en un change propio.
**Migration**: ninguna.

### Requirement: Excepciones configurables
**Reason**: Depende de `i18n-literals`, que ya no existe; vuelve con él.
**Migration**: ninguna.

### Requirement: Ubicación de los diccionarios
**Reason**: El test `i18n-scope` ya no existe en el repo; vuelve en un change propio.
**Migration**: ninguna.

### Requirement: Instalación de librería y hook
**Reason**: Reemplazado por `init` («Plantillas iniciales con init») y `generate`; la librería es el paquete `@haui-ju/i18n`.
**Migration**: ninguna.

### Requirement: Escribir solo con rutas aprobadas
**Reason**: Reemplazado por «Escritura con rutas aprobadas», que habla de `init`, `generate` y `paths.src`.
**Migration**: ninguna.
