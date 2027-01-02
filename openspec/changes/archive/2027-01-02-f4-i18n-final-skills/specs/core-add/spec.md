## ADDED Requirements

### Requirement: Regla de src/ en plan y apply
`plan` y `apply` SHALL negarse en una app (normal o de Turborepo) con `app/` o `pages/` en su raíz y sin `src/`, también para un paquete.

#### Scenario: App sin src
- **WHEN** la raíz tiene `app/` y no `src/`
- **THEN** `plan` y `apply` salen con 1 y no escriben el candado

### Requirement: Peers fuera de rango en plan
El `plan` de un paquete SHALL informar `peersOutOfRange` (`name`, `required`, `found`) con los peers del paquete que el proyecto ya declara (versión instalada o declarada) y no cumplen su rango, y repetirlo en `notes`.

#### Scenario: react 18 frente a ^19
- **WHEN** el paquete exige `react ^19.0.0` y el proyecto declara `^18.3.0`
- **THEN** `peersOutOfRange` lista `react` y `notes` lo avisa
