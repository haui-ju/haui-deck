## MODIFIED Requirements

### Requirement: Escribir solo con rutas aprobadas
`make-endpoint-doc` SHALL negarse a escribir documentos mientras `paths.approved` no sea `true` (en un Turborepo, `packages.approved`), pidiendo `/deck-core-init`; con `--dry-run` SHALL seguir funcionando; la carpeta de salida por defecto SHALL ser `docs.endpoints` del config (o `paths.endpointDocs` de un config antiguo, o `docs/endpoints`), relativa a la raíz del proyecto.

#### Scenario: Sin init
- **WHEN** no existe `.haui-deck/config.yaml` y se genera un doc sin `--dry-run`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Dry run
- **WHEN** las rutas no están aprobadas y se usa `--dry-run`
- **THEN** informa lo que escribiría sin error

#### Scenario: Turborepo sin aprobar
- **WHEN** hay `workspace` y `packages.approved` es `false`
- **THEN** termina con error que menciona `packages.approved` y no crea `docs/`

## ADDED Requirements

### Requirement: Contratos en la raíz del Turborepo
En un Turborepo los documentos SHALL escribirse en `docs.endpoints` de la raíz aunque el comando se ejecute desde la carpeta de una app.

#### Scenario: Desde una app
- **WHEN** se ejecuta desde `apps/web` con `docs.endpoints: docs/endpoints`
- **THEN** `written` contiene `docs/endpoints/users/v2/users/list.get.md` y no existe `apps/web/docs`
