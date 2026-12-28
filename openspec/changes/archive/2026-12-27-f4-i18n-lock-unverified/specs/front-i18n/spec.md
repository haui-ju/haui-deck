## ADDED Requirements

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
`adopt` SHALL crear en el lock la entrada de cada clave `unverified` con el hash del valor actual del idioma por defecto y `out: null`, sin modificar ningún `*.locale.ts`, y SHALL exigir las rutas aprobadas. Tras `adopt`, un cambio de esa clave en el idioma por defecto MUST salir como `conflicts`, no como `pending`.

#### Scenario: Adoptar
- **WHEN** `status` lista `nav.logout` en `unverified` y se ejecuta `adopt`
- **THEN** `.haui-deck/i18n.lock.json` contiene la entrada de `nav.logout`, `en.locale.ts` queda igual y `check` termina con 0

#### Scenario: Cambio tras adoptar
- **WHEN** se adoptó `nav.logout` y luego cambia en el idioma por defecto
- **THEN** `status` lo lista en `conflicts`

#### Scenario: Retraducir
- **WHEN** el usuario elige retraducir las claves `unverified`
- **THEN** `apply` con sus traducciones las escribe y deja su entrada en el lock con `out` igual al hash de lo escrito

### Requirement: Lock versionado y estable
La skill SHALL escribir `.haui-deck/i18n.lock.json` con los ámbitos y los idiomas ordenados alfabéticamente, las claves en el orden del diccionario por defecto y una entrada por línea; `apply` y `adopt` MUST producir el mismo texto para el mismo estado. El lock SHALL tratarse como parte del proyecto y versionarse.

#### Scenario: Escritura determinista
- **WHEN** se ejecuta `apply` dos veces seguidas con el mismo estado
- **THEN** el contenido de `.haui-deck/i18n.lock.json` es idéntico byte a byte

#### Scenario: Una entrada por línea
- **WHEN** el lock tiene dos claves en `src/i18n-app`/`en`
- **THEN** cada clave ocupa una sola línea del archivo
