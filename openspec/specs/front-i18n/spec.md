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
Una traducción editada a mano en un idioma generado SHALL reportarse como `edited` (y como `conflicts` si además cambió la clave en el idioma por defecto) y SHALL retraducirse con `sync`; `apply` sin un valor para esa clave MUST conservar lo escrito.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `conflicts` y en `retranslate`, y `apply` sin un valor para `title` conserva el valor corregido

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

### Requirement: Escritura con rutas aprobadas
`generate` y `apply` SHALL exigir las rutas aprobadas; `check` y `status` no. Los archivos se escriben bajo `paths.src` y `locales`/`defaultLocale` se leen de `<paths.src>/i18n/config.ts`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app` y se ejecuta `generate`
- **THEN** escribe `app/i18n/generated.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `generate`
- **THEN** termina con error que pide `/deck-core-init` y no escribe

### Requirement: Traducciones sin verificar
`status` SHALL listar en `unverified` de cada ámbito e idioma las claves del idioma por defecto que ya existen en el archivo del idioma generado, tienen la forma correcta y no tienen entrada en `.haui-deck/i18n.lock.json`, como `{ clave: valorPorDefecto }`. `check` MUST terminar con código 1 mientras exista alguna, e informar `unverified` (cantidad de ítems afectados).

#### Scenario: Falta el lock
- **WHEN** existe `src/i18n-app/en.locale.ts` con todas las claves de `es.locale.ts` y no existe `.haui-deck/i18n.lock.json`
- **THEN** `status` lista cada clave en `unverified` de `src/i18n-app`/`en` y `pending` queda vacío, y `check` termina con 1

#### Scenario: Cambio del idioma por defecto con lock
- **WHEN** existe el lock y cambia el texto de `nav.logout` en el idioma por defecto
- **THEN** `status` lista `nav.logout` en `pending` y no en `unverified`

#### Scenario: Clonar no cambia nada
- **WHEN** se clona el repositorio, con `.haui-deck/i18n.lock.json` versionado, y los archivos tienen otras fechas, otro fin de línea o distinto formato de prettier
- **THEN** `status` no lista ninguna clave en `pending` ni `unverified` y `check` termina con 0

#### Scenario: Fuente única
- **WHEN** `defaultLocale` es `pt` y `locales` es `['pt', 'es', 'en']`
- **THEN** `status` compara `es` y `en` contra `pt.locale.ts` de cada ámbito y nunca contra `es.locale.ts`

### Requirement: Adopción del estado existente
`adopt` SHALL crear en el lock la entrada de cada clave `unverified` con el hash del valor actual del idioma por defecto y `out` igual al hash de la traducción actual, sin modificar ningún `*.locale.ts`, y SHALL exigir las rutas aprobadas. Tras `adopt`, un cambio de esa clave en el idioma por defecto MUST salir como `pending`.

#### Scenario: Adoptar
- **WHEN** `status` lista `nav.logout` en `unverified` y se ejecuta `adopt`
- **THEN** `.haui-deck/i18n.lock.json` contiene la entrada de `nav.logout`, `en.locale.ts` queda igual y `check` termina con 0

#### Scenario: Cambio tras adoptar
- **WHEN** se adoptó `nav.logout` y luego cambia en el idioma por defecto
- **THEN** `status` lo lista en `pending`

#### Scenario: Retraducir
- **WHEN** se retraducen las claves `unverified` con `apply`
- **THEN** `apply` las escribe y deja su entrada en el lock con `out` igual al hash de lo escrito

### Requirement: Lock versionado y estable
La skill SHALL escribir `.haui-deck/i18n.lock.json` con los ámbitos y los idiomas ordenados alfabéticamente, las claves en el orden del diccionario por defecto y una entrada por línea; `apply` y `adopt` MUST producir el mismo texto para el mismo estado. El lock SHALL tratarse como parte del proyecto y versionarse.

#### Scenario: Escritura determinista
- **WHEN** se ejecuta `apply` dos veces seguidas con el mismo estado
- **THEN** el contenido de `.haui-deck/i18n.lock.json` es idéntico byte a byte

#### Scenario: Una entrada por línea
- **WHEN** el lock tiene dos claves en `src/i18n-app`/`en`
- **THEN** cada clave ocupa una sola línea del archivo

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

### Requirement: Retraducción directa
`status` SHALL listar en `retranslate` de cada ámbito e idioma, como `{ clave: { value, previous } }`, las claves en `conflicts`, `edited`, `unverified` o `invalid`, con `value` igual al valor del idioma por defecto y `previous` igual al valor actual del idioma. `apply` SHALL escribir los valores recibidos para esas claves y dejar su entrada en el lock con el hash de lo escrito. `check` MUST terminar con 1 mientras exista algo en `pending` o `retranslate`.

#### Scenario: Conflicto
- **WHEN** cambia `nav.logout` en el idioma por defecto y `en.nav.logout` fue corregido a mano
- **THEN** `retranslate` lista `nav.logout` con el valor nuevo y el valor corregido como `previous`, y tras `apply` con su traducción `check` termina con 0

#### Scenario: Edición a mano sin cambio en el idioma por defecto
- **WHEN** `en.title` se edita a mano y `title` no cambió en el idioma por defecto
- **THEN** `status` lista `title` en `edited` y en `retranslate`, y `check` termina con 1

#### Scenario: Sin verificar
- **WHEN** una traducción existe pero no está en el lock, o su entrada tiene `out: null`
- **THEN** `retranslate` la lista con su valor actual como `previous`

### Requirement: Sync sin preguntas
La skill SHALL, en `sync`, traducir con un solo `apply` las claves de `pending` y de `retranslate`, sin pedir confirmación, y MUST listar al terminar cada valor pisado (`previous` y valor nuevo). `tidy` SHALL ejecutarse antes de traducir.

#### Scenario: Edición a mano retraducida sin preguntar
- **WHEN** `status` lista `title` en `retranslate`
- **THEN** la skill lo traduce, ejecuta `apply` y cierra listando el valor anterior y el nuevo

### Requirement: Idiomas quitados con tidy
`tidy` SHALL, sin preguntar y exigiendo las rutas aprobadas, borrar los `*.locale.ts` de idiomas que ya no están en `locales`, quitar sus entradas del lock y regenerar `generated.ts`. MUST terminar con error, sin escribir ni borrar nada, si el config es inválido (incluido un `defaultLocale` que no está en `locales`).

#### Scenario: Idioma quitado
- **WHEN** se quita `en` de `locales` y se ejecuta `tidy`
- **THEN** `en.locale.ts` de cada ámbito se borra, el lock ya no lo menciona y `generated.ts` no lo carga

#### Scenario: defaultLocale inexistente
- **WHEN** `defaultLocale` no está en `locales`
- **THEN** `tidy` termina con 1, lista el error y no borra ni escribe nada

### Requirement: Cambio de defaultLocale
`tidy` SHALL reescribir como diccionario propio (sin cabecera, `import` ni `satisfies`) el archivo del idioma por defecto de cada ámbito si venía generado, y quitar del lock las entradas de ese idioma; el idioma anterior MUST regenerarse desde el nuevo con `sync`.

#### Scenario: Cambio a otro idioma
- **WHEN** `defaultLocale` pasa de `es` a `en` y se ejecuta `tidy`
- **THEN** `en.locale.ts` queda como `export default { … } as const;` y `status` lista las claves de `es` en `retranslate` o `pending` con `en` como fuente
