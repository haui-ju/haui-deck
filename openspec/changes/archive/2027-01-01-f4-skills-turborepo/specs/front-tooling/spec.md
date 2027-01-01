## ADDED Requirements

### Requirement: Tooling por app en Turborepo
Con `workspace` en el config, `apply-tooling.mjs` SHALL instalar las plantillas en cada app de `workspace.apps` (o solo en la de `--app`; una app inexistente falla listando las apps), guardar un único manifiesto `.haui-deck/tooling.json` en la raíz con rutas desde ella (`apps/web/tests/architecture/support.ts`), agrupar el resultado por app con sus `missing` y `warnings` (sin exigir el alias `@core`) y no crear `.haui-deck` dentro de las apps; el comportamiento sobre una app normal SHALL ser el de siempre.

#### Scenario: Todas las apps
- **WHEN** se ejecuta sin `--app` con las apps `web` y `admin`
- **THEN** existen `apps/web/tests/architecture/support.ts` y `apps/admin/.oxlintrc.json`, no existe `tests/architecture` en la raíz y `apps` del resultado tiene `web` y `admin`

#### Scenario: Una app
- **WHEN** se ejecuta con `--app admin`
- **THEN** solo se instala en `apps/admin` y una edición local de `apps/admin/.prettierrc` sale `skipped` hasta usar `--force`

#### Scenario: App inexistente
- **WHEN** se ejecuta con `--app nada`
- **THEN** el error nombra `nada` y lista las apps
