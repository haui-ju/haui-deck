## ADDED Requirements

### Requirement: Regla de src/ en una app normal
`deck-core-rules` y `deck-front-rules` SHALL negarse, sin escribir nada, en una app normal con `app/` o `pages/` en su raíz y sin `src/`.

#### Scenario: App normal sin src
- **WHEN** la raíz tiene `app/` y no `src/`
- **THEN** el script sale con 1, explica el paso y no crea `.claude/rules`
