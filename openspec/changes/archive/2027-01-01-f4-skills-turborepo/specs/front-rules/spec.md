## MODIFIED Requirements

### Requirement: Carga por ruta
Las reglas de arquitectura, estado y core SHALL declarar `paths:` en su frontmatter para cargarse solo al editar los archivos que corresponden; `code-quality` y `commits` SHALL cargarse siempre. En un Turborepo (`workspace` en `.haui-deck/config.yaml`) `apply-rules.mjs` SHALL reescribir esos `paths:` con el prefijo de cada app de `workspace.apps` y de `packages.core`.

#### Scenario: Regla de core
- **WHEN** se edita un archivo fuera de `core/`
- **THEN** `core.md` no se carga

#### Scenario: Globs de Turborepo
- **WHEN** `workspace.apps` tiene `web: apps/web` y `admin: apps/admin`, `packages.core` es `packages/core` y se ejecuta `apply-rules.mjs`
- **THEN** `.claude/rules/architecture.md` declara `apps/web/src/**/*.{ts,tsx}`, `apps/admin/src/**/*.{ts,tsx}` y `packages/core/src/**/*.{ts,tsx}`, y `core.md` solo `packages/core/src/**/*.{ts,tsx}`

## ADDED Requirements

### Requirement: Reglas en Turborepo
Las reglas SHALL instalarse en `.claude/rules/` de la raíz del monorepo; al agregar una app y volver a ejecutar, SHALL actualizar los globs (`updated`) sin pisar una regla editada a mano (`skipped`); las reglas sin `paths:` SHALL copiarse sin cambios. Sin `packages.core` SHALL imprimir `{ missing, suggestion }` y no escribir nada.

#### Scenario: App nueva
- **WHEN** se agrega `docs: apps/docs` a `workspace.apps` y se repite
- **THEN** `architecture.md` sale `updated` e incluye `apps/docs/src/**/*.{ts,tsx}`

#### Scenario: Regla editada
- **WHEN** el usuario editó `core.md` y se repite
- **THEN** `core.md` sale `skipped`

#### Scenario: Sin packages.core
- **WHEN** hay `workspace` y falta `packages.core`
- **THEN** el comando falla con `missing: "core"` y no existe `.claude/rules/`
