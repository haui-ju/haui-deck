## MODIFIED Requirements

### Requirement: Regenerado incremental
La skill SHALL traducir solo las claves nuevas o cambiadas del idioma por defecto (hash corto por clave e idioma en el lock del ámbito, dentro de `.haui-deck/i18n/`), eliminar las sobrantes y crear el archivo de cada idioma nuevo en cada ámbito, y escribir `src/i18n/generated.ts` con el diccionario por defecto estático, los demás idiomas con `loadScopes` y el `Register` de tipos; cada ámbito lleva el prefijo de su carpeta dueña y `src/i18n-app/` el prefijo vacío.

#### Scenario: Una clave cambia
- **WHEN** solo cambia `title` en el idioma por defecto
- **THEN** `status` lista únicamente `title` para retraducir y `apply` no modifica las demás traducciones

#### Scenario: Prefijos
- **WHEN** existen `views/billing/invoices/i18n/es.locale.ts` y `src/i18n-app/es.locale.ts`
- **THEN** `generated.ts` los registra con los prefijos `billing.invoices` y `''` e importa por `@views/…` y `@i18n-app/…`

#### Scenario: generated.ts desactualizado
- **WHEN** se agrega un idioma al config
- **THEN** `status` informa `generated: stale` y `generate` lo reescribe

### Requirement: Correcciones a mano
Una traducción editada a mano en un idioma generado SHALL listarse en `retranslate` con su valor actual como `previous` y SHALL retraducirse con `sync`; `apply` sin un valor para esa clave MUST conservar lo escrito y dejar la clave en `retranslate`.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `retranslate`, y `apply` sin un valor para `title` conserva el valor corregido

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

### Requirement: Idiomas quitados con tidy
`tidy` SHALL, sin preguntar y exigiendo las rutas aprobadas, borrar los `*.locale.ts` de idiomas que ya no están en `locales`, quitar sus entradas del lock, regenerar `generated.ts`, rehacer `.haui-deck/i18n/index.json` y borrar los locks de ámbitos que ya no existen. MUST terminar con error, sin escribir ni borrar nada, si el config es inválido (incluido un `defaultLocale` que no está en `locales`).

#### Scenario: Idioma quitado
- **WHEN** se quita `en` de `locales` y se ejecuta `tidy`
- **THEN** `en.locale.ts` de cada ámbito se borra, el lock ya no lo menciona y `generated.ts` no lo carga

#### Scenario: defaultLocale inexistente
- **WHEN** `defaultLocale` no está en `locales`
- **THEN** `tidy` termina con 1, lista el error y no borra ni escribe nada

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Lock sin ámbitos eliminados
**Reason**: `tidy` borra el lock de un ámbito que ya no existe (requisito «Idiomas quitados con tidy» e «Índice reconstruible»).
