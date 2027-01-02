## ADDED Requirements

### Requirement: rutas aprobadas
`apply-tooling.mjs` SHALL exigir las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo) y, si no lo están o falta el config, salir con 1 y un JSON de error con la guía fija `/deck-core-init` y `/deck-core-init approve`, sin escribir `.haui-deck/tooling.json` ni archivos.

#### Scenario: sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** sale 1 y no existe `.haui-deck/tooling.json`
