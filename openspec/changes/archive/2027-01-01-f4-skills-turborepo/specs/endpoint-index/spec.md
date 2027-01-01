## MODIFIED Requirements

### Requirement: Escribir solo con rutas aprobadas
`index-endpoints` SHALL negarse a escribir `index.yml` y `pending.yml` mientras `paths.approved` no sea `true` (o falte el config), pidiendo `/deck-core-init`; en un Turborepo (`workspace` en el config) la aprobación SHALL ser `packages.approved`; `--check` y la búsqueda SHALL seguir funcionando; el hook `refresh-index` SHALL no hacer nada con las rutas sin aprobar.

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `index-endpoints`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Hook sin aprobar
- **WHEN** el hook corre con las rutas sin aprobar
- **THEN** sale sin regenerar nada

#### Scenario: Turborepo sin aprobar
- **WHEN** hay `workspace` y `packages.approved` es `false`
- **THEN** `index-endpoints` termina con error que menciona `packages.approved` y no escribe ningún `queries.yml`

## ADDED Requirements

### Requirement: Traza en Turborepo
Con `workspace` en el config, el core SHALL ser `<packages.core>/src` y `usedBy` SHALL juntar los archivos de todas las apps de `workspace.apps` que usan los hooks del endpoint, con rutas relativas a la raíz; el comando SHALL funcionar desde la raíz o desde cualquier carpeta de una app. Sin `packages.core` SHALL imprimir `{ missing, suggestion }`.

#### Scenario: Dos apps usan el hook
- **WHEN** `apps/web/src/views/users/index.tsx` y `apps/admin/src/views/team/index.tsx` usan `useGetUsersList`, y el core está en `packages/core/src/users/v2/list.get`
- **THEN** `packages/core/src/users/v2/queries.yml` lista ambos archivos en `usedBy` y su `core` es `packages/core/src/users/v2/list.get`

#### Scenario: Desde una app
- **WHEN** se ejecuta `index-endpoints.mjs` desde `apps/web/src`
- **THEN** se escribe `packages/core/src/users/v2/queries.yml` y no se crea `.haui-deck/` en `apps/web`

#### Scenario: Ruta del core que falta
- **WHEN** hay `workspace` y falta `packages.core`
- **THEN** el error es un JSON con `missing: "core"` y `suggestion: "packages/core"`

### Requirement: Hook de regeneración por core
El hook `refresh-index` SHALL regenerar el índice al editar un `.ts`/`.tsx` dentro de `packages.core/src` en un Turborepo (o `paths.core` en una app normal), y no SHALL hacerlo al editar archivos de una app.

#### Scenario: Edición del core
- **WHEN** se edita `packages/core/src/users/v2/list.get/getUsersList.ts`
- **THEN** se actualiza `packages/core/src/users/v2/queries.yml`

#### Scenario: Edición de una vista
- **WHEN** se edita `apps/web/src/views/users/index.tsx`
- **THEN** el hook sale sin regenerar nada
