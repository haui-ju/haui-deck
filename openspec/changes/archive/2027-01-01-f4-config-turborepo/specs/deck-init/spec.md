## MODIFIED Requirements

### Requirement: Config del deck
El sistema SHALL escribir `.haui-deck/config.yaml` con `version`, `design`, `product`, `docs` y `paths` (o `workspace` y `packages` en un Turborepo), y SHALL conservar sin cambios cualquier otra clave que ya exista (por ejemplo `libs` o `catalog`, definidas por otras suits). SHALL detectar `paths` (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`) mirando las carpetas existentes (`lib` o `libs`, `views` o `pages`, `store` o `stores`) y SHALL conservar los valores que el usuario ya tenga.

#### Scenario: Clave de otra suit
- **WHEN** el config contiene `catalog: { ref: dev }` y se re-ejecuta init
- **THEN** el config conserva `catalog` tal cual

#### Scenario: Proyecto nuevo
- **WHEN** no existe el config
- **THEN** se crea con `version`, `design`, `product`, `docs.endpoints` y `paths` detectados con `approved: false`

#### Scenario: Ruta editada
- **WHEN** el usuario cambió `paths.lib` y se re-ejecuta init
- **THEN** `paths.lib` conserva su valor y, si el bloque estaba completo y aprobado, sigue aprobado

#### Scenario: Config JSON antiguo
- **WHEN** existe `.haui-deck/config.json`
- **THEN** no se lee y el resultado informa `legacyJson: true`

### Requirement: Aprobación de rutas
El sistema SHALL dejar `approved: false` en `paths` (o en `packages` en un Turborepo) al crear o completar el bloque y SHALL ofrecer `approve`, que cambia solo la línea `approved` a `true` conservando los comentarios, y falla si no hay config o faltan rutas. Nunca SHALL aprobar por su cuenta.

#### Scenario: Aprobar
- **WHEN** se ejecuta `approve` sobre un config recién creado
- **THEN** el archivo es idéntico salvo `approved: true`

#### Scenario: Completar rutas faltantes
- **WHEN** el config aprobado tiene un `paths` incompleto y se re-ejecuta init
- **THEN** init agrega las rutas detectadas y deja `approved: false`

#### Scenario: Sin config
- **WHEN** se ejecuta `approve` sin `.haui-deck/config.yaml`
- **THEN** falla pidiendo `/deck-core-init` y no crea nada

#### Scenario: Aprobar en Turborepo
- **WHEN** se ejecuta `approve` sobre un config de Turborepo recién creado
- **THEN** el archivo es idéntico salvo `packages.approved: true`

## ADDED Requirements

### Requirement: Config de Turborepo
Si existe `turbo.json` en la raíz, el sistema SHALL escribir `workspace: { tool: turborepo, apps: { <nombre>: apps/<nombre> } }` y `packages: { approved: false, core: packages/core }` en lugar de `paths`. SHALL incluir como apps las carpetas de `apps/*` cuyo `package.json` tenga `next`, o `react` y `vite`, y SHALL omitir las demás informándolas con su motivo. SHALL proponer `packages.core` aunque la carpeta no exista y conservar los valores que el usuario ya tenga.

#### Scenario: Monorepo con tres apps
- **WHEN** `apps/web` usa `next`, `apps/admin` usa `react` y `vite`, y `apps/blog` usa `vue`
- **THEN** `workspace.apps` contiene `web` y `admin`, el resultado informa `apps/blog` como omitida con su motivo y no hay `paths`

#### Scenario: Ruta de core editada
- **WHEN** el usuario cambió `packages.core` y se re-ejecuta init
- **THEN** `packages.core` conserva su valor y el config no se reescribe

### Requirement: Carpeta de fichas de endpoints
El sistema SHALL guardar la carpeta de las fichas de endpoints en `docs.endpoints` (por defecto `docs/endpoints`) y SHALL migrar el `paths.endpointDocs` antiguo a `docs.endpoints` editando el texto, de modo que se conserven los comentarios.

#### Scenario: Migración
- **WHEN** el config tiene `paths.endpointDocs: docs/api # fichas` y se ejecuta init
- **THEN** la clave antigua desaparece, `docs.endpoints` vale `docs/api` y conserva su comentario `# fichas` y el resto del archivo no cambia

### Requirement: Guardar una ruta confirmada
El sistema SHALL ofrecer `set <clave> <ruta>`, que guarda en el config una ruta que el usuario confirmó (`paths.<clave>`, `packages.core` o `docs.endpoints`) editando solo esa línea. MUST rechazar claves desconocidas y rutas vacías, absolutas o con `..`. En `packages`, SHALL dejar el bloque aprobado.

#### Scenario: Guardar una ruta
- **WHEN** se ejecuta `set paths.core lib/core`
- **THEN** solo cambia la línea `core` y los comentarios se conservan

#### Scenario: Ruta inválida
- **WHEN** se ejecuta `set paths.core ../core` o `set paths.nada x`
- **THEN** falla y el config queda intacto
