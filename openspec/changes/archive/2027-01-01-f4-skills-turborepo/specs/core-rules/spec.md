## ADDED Requirements

### Requirement: Regla común en Turborepo
En un Turborepo, `deck-core-rules` SHALL reescribir los `paths:` de `architecture-base.md` con el prefijo de cada app de `workspace.apps` y de `packages.core/src`, con el mismo manifiesto de hashes; sin `packages.core` SHALL imprimir `{ missing, suggestion }` sin escribir nada.

#### Scenario: Globs de Turborepo
- **WHEN** hay las apps `web` y `admin` y `packages.core` es `packages/core`
- **THEN** `architecture-base.md` declara `apps/web/src/**/*.{ts,tsx}`, `apps/admin/src/**/*.{ts,tsx}` y `packages/core/src/**/*.{ts,tsx}`

#### Scenario: App normal
- **WHEN** el config no tiene `workspace`
- **THEN** `architecture-base.md` es idéntico al del deck
