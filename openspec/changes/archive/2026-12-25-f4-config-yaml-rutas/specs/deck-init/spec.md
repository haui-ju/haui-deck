## MODIFIED Requirements

### Requirement: Config del deck
El sistema SHALL escribir `.haui-deck/config.yaml` con `version`, `design`, `product` y `paths`, y SHALL conservar sin cambios cualquier otra clave que ya exista (por ejemplo `libs` o `catalog`, definidas por otras suits). SHALL detectar `paths` (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`, `endpointDocs`) mirando las carpetas existentes (`lib` o `libs`, `views` o `pages`, `store` o `stores`) y SHALL conservar los valores que el usuario ya tenga.

#### Scenario: Clave de otra suit
- **WHEN** el config contiene `catalog: { ref: dev }` y se re-ejecuta init
- **THEN** el config conserva `catalog` tal cual

#### Scenario: Proyecto nuevo
- **WHEN** no existe el config
- **THEN** se crea con `version`, `design`, `product` y `paths` detectados con `approved: false`

#### Scenario: Ruta editada
- **WHEN** el usuario cambió `paths.lib` y se re-ejecuta init
- **THEN** `paths.lib` conserva su valor y, si el bloque estaba completo y aprobado, sigue aprobado

#### Scenario: Config JSON antiguo
- **WHEN** existe `.haui-deck/config.json`
- **THEN** no se lee y el resultado informa `legacyJson: true`

## ADDED Requirements

### Requirement: Aprobación de rutas
El sistema SHALL dejar `paths.approved: false` al crear o completar `paths` y SHALL ofrecer `approve`, que cambia solo la línea `approved` a `true` conservando los comentarios, y falla si no hay config o faltan rutas. Nunca SHALL aprobar por su cuenta.

#### Scenario: Aprobar
- **WHEN** se ejecuta `approve` sobre un config recién creado
- **THEN** el archivo es idéntico salvo `approved: true`

#### Scenario: Completar rutas faltantes
- **WHEN** el config aprobado tiene un `paths` incompleto y se re-ejecuta init
- **THEN** init agrega las rutas detectadas y deja `approved: false`

#### Scenario: Sin config
- **WHEN** se ejecuta `approve` sin `.haui-deck/config.yaml`
- **THEN** falla pidiendo `/deck-core-init` y no crea nada
