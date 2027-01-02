## ADDED Requirements

### Requirement: Regla de src/ al aprobar
`ensure-haui-deck.mjs` SHALL informar `srcWarning` si la app (o una app del Turborepo) tiene `app/` o `pages/` en su raíz y no `src/`, y `approve` SHALL negarse con el mismo mensaje.

#### Scenario: App sin src
- **WHEN** la raíz tiene `app/` y no `src/` y se ejecuta `approve`
- **THEN** falla y `paths.approved` sigue en `false`
