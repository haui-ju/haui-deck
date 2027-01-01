## ADDED Requirements

### Requirement: Respaldo de un config ilegible
Antes de reescribir un `.haui-deck/config.yaml` que no se puede leer como YAML, el sistema SHALL copiarlo a `.haui-deck/config.yaml.bak` e informarlo en `backup`; un config legible MUST NOT generar respaldo.

#### Scenario: Config corrupto
- **WHEN** el config tiene YAML inválido y se ejecuta init
- **THEN** `config.yaml.bak` contiene el texto original, el config nuevo es válido y `backup` apunta al respaldo

#### Scenario: Config legible
- **WHEN** el config es válido y se re-ejecuta init
- **THEN** `backup` es `null` y no se crea `config.yaml.bak`

## MODIFIED Requirements

### Requirement: Guardar una ruta confirmada
El sistema SHALL ofrecer `set <clave> <ruta>`, que guarda en el config una ruta que el usuario confirmó (`paths.<clave>`, `packages.core` o `docs.endpoints`) editando solo esa línea. MUST rechazar claves desconocidas y rutas vacías, absolutas o con `..`. En `packages`, SHALL dejar el bloque aprobado. En un Turborepo (hay `workspace`), `set paths.<clave>` MUST fallar con un error que indica usar `packages.core`, sin modificar el config.

#### Scenario: Guardar una ruta
- **WHEN** se ejecuta `set paths.core lib/core`
- **THEN** solo cambia la línea `core` y los comentarios se conservan

#### Scenario: Ruta inválida
- **WHEN** se ejecuta `set paths.core ../core` o `set paths.nada x`
- **THEN** falla y el config queda intacto

#### Scenario: paths en un Turborepo
- **WHEN** el config tiene `workspace` y se ejecuta `set paths.lib src/lib`
- **THEN** falla diciendo que `paths` no aplica en un Turborepo y que use `packages.core`, y el config queda intacto
