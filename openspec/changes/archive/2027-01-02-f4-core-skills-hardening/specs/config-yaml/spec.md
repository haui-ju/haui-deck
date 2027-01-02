## ADDED Requirements

### Requirement: rutas de workspace.apps
`resolveApp` SHALL rechazar una ruta de `workspace.apps.<nombre>` que no sea un texto relativo a la raíz del proyecto, o que sea absoluta o contenga `..`, con un error que nombra la clave (`workspace.apps.<nombre>`); MUST NOT permitir que una skill escriba fuera del repo.

#### Scenario: app fuera del repo
- **WHEN** `.haui-deck/config.yaml` tiene `workspace.apps.web: ../x` (o `/tmp/x`)
- **THEN** `resolveApp` lanza un error que menciona `workspace.apps.web`

### Requirement: rutas aprobadas para escribir
`requireApproved` SHALL exigir `packages.approved: true` en un Turborepo y `paths.approved: true` en una app normal, con la guía fija `/deck-core-init` y `/deck-core-init approve`.

#### Scenario: sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** el error contiene `/deck-core-init y, tras revisar las rutas, /deck-core-init approve`
