## MODIFIED Requirements

### Requirement: Errores de configuración explícitos
El sistema MUST fallar con un mensaje que nombre el problema cuando `config.yaml` no es YAML válido o `paths.core` no existe, sin mostrar trazas internas.

#### Scenario: paths.core inexistente
- **WHEN** `paths.core` vale `nope/core` y esa carpeta no existe
- **THEN** el error dice `paths.core no existe: nope/core`

## REMOVED Requirements

### Requirement: Funcionar sin init
**Reason**: las rutas deben estar aprobadas antes de escribir; sin config no hay valores por defecto que escribir.
**Migration**: ejecutar `/deck-core-init` y aprobar las rutas.

## ADDED Requirements

### Requirement: Escribir solo con rutas aprobadas
`index-endpoints` SHALL negarse a escribir `index.yml` y `pending.yml` mientras `paths.approved` no sea `true` (o falte el config), pidiendo `/deck-core-init`; `--check` y la búsqueda SHALL seguir funcionando; el hook `refresh-index` SHALL no hacer nada con las rutas sin aprobar.

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `index-endpoints`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Hook sin aprobar
- **WHEN** el hook corre con las rutas sin aprobar
- **THEN** sale sin regenerar nada
