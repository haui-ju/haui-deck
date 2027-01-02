# deck-core-init Specification

## Purpose

Preparar un proyecto: configuración con rutas, reglas de lectura y hooks (F1.7, F1.8).

## Requirements

### Requirement: No inventar contexto
El sistema MUST NOT crear `DESIGN.md` ni `PRODUCT.md`; solo registra los que existen.

#### Scenario: Sin documentos de contexto
- **WHEN** el proyecto no tiene `DESIGN.md` ni `PRODUCT.md`
- **THEN** `design` y `product` valen `null`

### Requirement: Reglas de lectura y hooks
El sistema SHALL instalar `.claude/rules/reading.md` y el hook `haui-domain-first.mjs` en `.claude/hooks/`, y registrarlo en `.claude/settings.json` sin duplicar ni borrar lo existente. MUST NOT instalar hooks ni reglas de otras suits.

#### Scenario: Registro idempotente
- **WHEN** se ejecuta `install-reading.mjs` dos veces
- **THEN** la primera registra 2 entradas (Pre y Post de `domain-first`) y la segunda 0

#### Scenario: Sin hook de endpoints
- **WHEN** se ejecuta `install-reading.mjs`
- **THEN** no existe `.claude/hooks/haui-refresh-index.mjs`

### Requirement: Leer DOMAIN.md antes de editar
El hook `domain-first` SHALL denegar `Edit|Write|MultiEdit` sobre un archivo cuyo directorio ancestro (dentro del proyecto) tenga un `DOMAIN.md` no leído en la sesión.

#### Scenario: Edición sin leer
- **WHEN** se edita `src/views/users/index.tsx` y `src/views/users/DOMAIN.md` no fue leído
- **THEN** el hook responde `permissionDecision: deny` con la ruta del `DOMAIN.md`

#### Scenario: Edición tras leer
- **WHEN** el `DOMAIN.md` fue leído con `Read` en la misma sesión
- **THEN** el hook no emite salida y la edición procede

### Requirement: Hooks que no fallan si falta su archivo
Los comandos de hook registrados en `.claude/settings.json` SHALL ejecutarse solo si el archivo del hook existe (`if [ -f … ]; then node …; fi`) y el formato de comando anterior SHALL migrarse al nuevo aunque no falte ningún hook.

#### Scenario: Hook borrado
- **WHEN** se borra `.claude/hooks/haui-domain-first.mjs` y se ejecuta su comando
- **THEN** el comando termina con código 0 y sin trazas

#### Scenario: Migración sin hooks nuevos
- **WHEN** las dos entradas de `domain-first` existen con el comando antiguo
- **THEN** `settingsHooksAdded` es 0, `settingsHooksMigrated` es 2 y `settings.json` queda con el comando nuevo

### Requirement: settings.json inválido
Si `.claude/settings.json` no es JSON válido, el sistema MUST NOT modificarlo y SHALL indicar el archivo y la causa probable (comentarios o comas sobrantes).

#### Scenario: settings con comentarios
- **WHEN** `settings.json` contiene `// nota`
- **THEN** el comando falla con un mensaje que nombra `.claude/settings.json` y el archivo queda intacto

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
El sistema SHALL ofrecer `set <clave> <ruta>`, que guarda en el config una ruta que el usuario confirmó (`paths.<clave>`, `packages.core` o `docs.endpoints`) editando solo esa línea. MUST rechazar claves desconocidas y rutas vacías, absolutas o con `..`. En `packages`, SHALL dejar el bloque aprobado. En un Turborepo (hay `workspace`), `set paths.<clave>` MUST fallar con un error que indica usar `packages.core`, sin modificar el config.

#### Scenario: Guardar una ruta
- **WHEN** se ejecuta `set paths.core lib/core`
- **THEN** solo cambia la línea `core` y los comentarios se conservan

#### Scenario: Ruta inválida
- **WHEN** se ejecuta `set paths.core ../core` o `set paths.nada x`
- **THEN** falla y el config queda intacto

#### Scenario: paths en un Turborepo
- **WHEN** el config tiene `workspace` y se ejecuta `set paths.lib src/lib`
- **THEN** falla diciendo que `paths` no aplica en un Turborepo y que use `packages.core`, y el config queda intacto

### Requirement: Respaldo de un config ilegible
Antes de reescribir un `.haui-deck/config.yaml` que no se puede leer como YAML, el sistema SHALL copiarlo a `.haui-deck/config.yaml.bak` e informarlo en `backup`; un config legible MUST NOT generar respaldo.

#### Scenario: Config corrupto
- **WHEN** el config tiene YAML inválido y se ejecuta init
- **THEN** `config.yaml.bak` contiene el texto original, el config nuevo es válido y `backup` apunta al respaldo

#### Scenario: Config legible
- **WHEN** el config es válido y se re-ejecuta init
- **THEN** `backup` es `null` y no se crea `config.yaml.bak`

### Requirement: Regla de src/ al aprobar
`ensure-haui-deck.mjs` SHALL informar `srcWarning` si la app (o una app del Turborepo) tiene `app/` o `pages/` en su raíz y no `src/`, y `approve` SHALL negarse con el mismo mensaje.

#### Scenario: App sin src
- **WHEN** la raíz tiene `app/` y no `src/` y se ejecuta `approve`
- **THEN** falla y `paths.approved` sigue en `false`

### Requirement: set seguro
`ensure-haui-deck.mjs set` SHALL rechazar rutas con caracteres de control (saltos de línea incluidos) y `packages.*` cuando no hay `workspace`; MUST NOT aprobar nunca el bloque (la aprobación es de `approve`).

#### Scenario: salto de línea
- **WHEN** se ejecuta `set paths.lib $'a\nb: c'`
- **THEN** sale 1 y `.haui-deck/config.yaml` no cambia

### Requirement: check con claves ausentes
`--check` SHALL tratar `design`/`product` ausentes del config como no configurados (aviso en `warnings`) y MUST fallar solo si están presentes y no coinciden con `DESIGN.md`/`PRODUCT.md`.

#### Scenario: config a mano
- **WHEN** el config no tiene `design` ni `product`
- **THEN** `--check` sale 0 con 2 `warnings`

### Requirement: errores en JSON
Los errores de `ensure-haui-deck.mjs` SHALL salir como `{ "ok": false, "errors": [...] }` con código 1.

#### Scenario: approve sin config
- **WHEN** se ejecuta `approve` sin `.haui-deck/config.yaml`
- **THEN** stderr es un JSON con `ok: false`
