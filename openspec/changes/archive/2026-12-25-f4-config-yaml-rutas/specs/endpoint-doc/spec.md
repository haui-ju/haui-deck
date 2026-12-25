## ADDED Requirements

### Requirement: Escribir solo con rutas aprobadas
`make-endpoint-doc` SHALL negarse a escribir documentos mientras `paths.approved` no sea `true`, pidiendo `/deck-core-init`; con `--dry-run` SHALL seguir funcionando; la carpeta de salida por defecto SHALL ser `paths.endpointDocs`.

#### Scenario: Sin init
- **WHEN** no existe `.haui-deck/config.yaml` y se genera un doc sin `--dry-run`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Dry run
- **WHEN** las rutas no están aprobadas y se usa `--dry-run`
- **THEN** informa lo que escribiría sin error
