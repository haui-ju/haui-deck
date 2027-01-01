## ADDED Requirements

### Requirement: Core en el paquete compartido de Turborepo
Con `workspace` en `.haui-deck/config.yaml`, `plan-folder.mjs` SHALL planificar la carpeta bajo `<packages.core>/src` (relativa a la raíz del monorepo), SHALL devolver `import` con el módulo desde el que las vistas importan (`@repo/core/<servicio>/<raíz>/<versión>/…`; en una app normal, `@core/…`) y MUST fallar nombrando la app si `--app` no está en `workspace.apps`. Sin `packages.core`, SHALL imprimir `{ missing, suggestion }` en lugar de un error de texto.

#### Scenario: Carpeta en packages/core
- **WHEN** el servicio `users` expone `GET /v2/users/list` (arreglo) y se ejecuta `plan-folder.mjs --app web` desde `apps/web`
- **THEN** `folder` es `packages/core/src/users/users/v2/list/list.get` e `import` es `@repo/core/users/users/v2/list`

#### Scenario: App normal
- **WHEN** el config no tiene `workspace`
- **THEN** `folder` empieza por `src/core/users/` e `import` por `@core/users/`

#### Scenario: App inexistente
- **WHEN** se ejecuta con `--app nada`
- **THEN** termina con error que nombra `nada` y lista las apps

#### Scenario: Ruta que falta
- **WHEN** hay `workspace` y el config no tiene `packages.core`
- **THEN** el error es un JSON con `missing: "core"` y `suggestion: "packages/core"`

### Requirement: Paquete del core y dependencia de la app
`core-package.mjs` SHALL informar, en un Turborepo, si falta `packages/core/package.json` y la dependencia `"@repo/core": "workspace:*"` en el `package.json` de la app resuelta; solo con `--write` SHALL crear el primero (`name` `@repo/core`, `private`, `type` `module`, `exports` `{ "./*": "./src/*/index.ts" }`) y agregar la dependencia conservando las demás, sin repetir nada si ya existe. En una app normal SHALL devolver `applies: false` sin escribir.

#### Scenario: Solo informar
- **WHEN** se ejecuta sin `--write` con `app: web`
- **THEN** informa `core.status` `missing` y `dependency.status` `missing` y no existe `packages/core/package.json`

#### Scenario: Escribir con aprobación
- **WHEN** se ejecuta con `--write` con `app: web`
- **THEN** existe `packages/core/package.json` con `@repo/core` y `apps/web/package.json` declara `@repo/core` como `workspace:*` sin perder `next`; `apps/admin/package.json` no cambia

#### Scenario: Repetir
- **WHEN** se repite con `--write`
- **THEN** `written` está vacío
