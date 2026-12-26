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

### Requirement: Validación de las traducciones
`apply` MUST rechazar, sin escribir nada, una traducción que pierda un `{valor}` del principal, cambie las reglas de una entrada o no cubra todas las claves pendientes.

#### Scenario: Valor perdido
- **WHEN** `welcome` en inglés omite `{name}`
- **THEN** `apply` falla indicando que debe conservar `{name}`

### Requirement: Correcciones a mano
Una traducción editada a mano SHALL conservarse y reportarse como `edited`; si además cambia la clave en el principal SHALL reportarse como conflicto y no sobrescribirse.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `conflicts` y `apply` conserva el valor corregido

### Requirement: Traducciones inválidas
`status` SHALL listar en `invalid` las claves de un idioma generado cuya traducción actual no conserva los `{valores}` o las reglas del principal, y `check` MUST fallar mientras existan.

#### Scenario: Corrección que pierde un valor
- **WHEN** alguien edita `en.welcome` a mano y borra `{name}`
- **THEN** `status` lista `welcome` en `invalid` y `check` termina con código 1

### Requirement: Idiomas huérfanos
`status` SHALL informar en `orphans` los archivos `*.locale.ts` de idiomas que ya no están en `locales`, sin borrarlos ni hacer fallar `check`.

#### Scenario: Idioma quitado
- **WHEN** se quita `en` del config
- **THEN** `orphans` lista `en.locale.ts` y el `generated.ts` regenerado ya no lo carga

### Requirement: Lock sin ámbitos eliminados
`apply` SHALL eliminar del lock los ámbitos cuyo archivo del idioma principal ya no existe.

#### Scenario: Diccionario movido
- **WHEN** un diccionario de sección se reemplaza por uno de vista
- **THEN** tras `apply` el lock solo contiene los ámbitos vigentes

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
