## ADDED Requirements

### Requirement: rutas aprobadas y errores de escritura
`apply-rules.mjs` SHALL exigir las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo) con la guía fija `/deck-core-init` y `/deck-core-init approve`, y no escribir nada si faltan. Si una regla no se puede escribir, MUST seguir con las demás, dejar el manifiesto coherente con lo escrito y salir con 1 y un JSON `{ "ok": false, "errors", "written" }`.

#### Scenario: rutas sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** sale 1 con un JSON de error y no existe `.claude/rules/`

#### Scenario: regla de solo lectura
- **WHEN** una regla existente no se puede sobrescribir
- **THEN** `written` marca esa regla como `error`, las demás como escritas y el manifiesto tiene el hash de lo que quedó en disco
