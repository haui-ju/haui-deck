## MODIFIED Requirements

### Requirement: Reglas en Turborepo
Las reglas SHALL instalarse en `.claude/rules/` de la raíz del monorepo con los globs según la carpeta de código real de cada app (`<app>/src/**` si usa `src/` y `<app>/**` si no); al agregar una app y volver a ejecutar, SHALL actualizar los globs (`updated`) sin pisar una regla editada a mano (`skipped`); las reglas sin `paths:` SHALL copiarse sin cambios. Sin `packages.core` SHALL imprimir `{ missing, suggestion }` y no escribir nada.

#### Scenario: App nueva
- **WHEN** se agrega `docs: apps/docs` (con `src/`) a `workspace.apps` y se repite
- **THEN** `architecture.md` sale `updated` e incluye `apps/docs/src/**/*.{ts,tsx}`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** los globs de `apps/web` no llevan `src/`

#### Scenario: Regla editada
- **WHEN** el usuario editó `core.md` y se repite
- **THEN** `core.md` sale `skipped`

#### Scenario: Sin packages.core
- **WHEN** hay `workspace` y falta `packages.core`
- **THEN** el comando falla con `missing: "core"` y no existe `.claude/rules/`
