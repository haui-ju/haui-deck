## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Correcciones a mano
Una traducción editada a mano en un idioma generado SHALL reportarse como `edited` (y como `conflicts` si además cambió la clave en el idioma por defecto) y SHALL retraducirse con `sync`; `apply` sin un valor para esa clave MUST conservar lo escrito.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `conflicts` y en `retranslate`, y `apply` sin un valor para `title` conserva el valor corregido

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
