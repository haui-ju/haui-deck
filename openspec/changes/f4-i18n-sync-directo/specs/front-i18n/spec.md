## ADDED Requirements

### Requirement: Retraducción directa
`status` SHALL listar en `retranslate` de cada ámbito e idioma, como `{ clave: { value, previous } }`, las claves en `conflicts`, `unverified` o `invalid`, con `value` igual al valor del idioma por defecto y `previous` igual al valor actual del idioma. `apply` SHALL escribir los valores recibidos para esas claves y dejar su entrada en el lock con el hash de lo escrito, de modo que `check` termine con 0.

#### Scenario: Conflicto
- **WHEN** cambia `nav.logout` en el idioma por defecto y `en.nav.logout` fue corregido a mano
- **THEN** `retranslate` lista `nav.logout` con el valor nuevo y el valor corregido como `previous`, y tras `apply` con su traducción `check` termina con 0

#### Scenario: Sin verificar
- **WHEN** una traducción existe pero no está en el lock
- **THEN** `retranslate` la lista con su valor actual como `previous`

#### Scenario: Corrección respetada
- **WHEN** `en.title` fue corregido a mano y `title` no cambió en el idioma por defecto
- **THEN** `title` está en `edited` y no en `retranslate`

### Requirement: Sync sin preguntas
La skill SHALL, en `sync`, traducir con un solo `apply` las claves de `pending` y de `retranslate`, sin pedir confirmación, y MUST listar al terminar cada valor pisado (`previous` y valor nuevo). Los idiomas huérfanos SHALL informarse sin borrarse.

#### Scenario: Conflicto resuelto sin preguntar
- **WHEN** `status` lista `nav.logout` en `retranslate`
- **THEN** la skill lo traduce, ejecuta `apply` y cierra listando el valor anterior y el nuevo
