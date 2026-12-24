## REMOVED Requirements

### Requirement: Config con rutas
**Reason**: `paths.core` y `paths.endpointDocs` son conceptos de la suit `front`; `deck-core-init` ya no los escribe ni los detecta.
**Migration**: los scripts de `front` usan `src/core` y `docs/endpoints` por defecto y leen `paths.*` si el usuario o `front` los definen; `deck-core-init` conserva esas claves.

## ADDED Requirements

### Requirement: Config del deck
El sistema SHALL escribir `.haui-deck/config.json` con `version`, `design` y `product`, y SHALL conservar sin cambios cualquier otra clave que ya exista (por ejemplo `paths`, definida por otras suits).

#### Scenario: Clave de otra suit
- **WHEN** el config contiene `paths: { core: "app/core" }` y se re-ejecuta init
- **THEN** el config conserva `paths` tal cual

#### Scenario: Proyecto nuevo
- **WHEN** no existe el config
- **THEN** se crea con `version`, `design` y `product` y sin `paths`

## MODIFIED Requirements

### Requirement: Reglas de lectura y hooks
El sistema SHALL instalar `.claude/rules/reading.md` y el hook `haui-domain-first.mjs` en `.claude/hooks/`, y registrarlo en `.claude/settings.json` sin duplicar ni borrar lo existente. MUST NOT instalar hooks ni reglas de otras suits.

#### Scenario: Registro idempotente
- **WHEN** se ejecuta `install-reading.mjs` dos veces
- **THEN** la primera registra 2 entradas (Pre y Post de `domain-first`) y la segunda 0

#### Scenario: Sin hook de endpoints
- **WHEN** se ejecuta `install-reading.mjs`
- **THEN** no existe `.claude/hooks/haui-refresh-index.mjs`

### Requirement: Hooks que no fallan si falta su archivo
Los comandos de hook registrados en `.claude/settings.json` SHALL ejecutarse solo si el archivo del hook existe (`if [ -f … ]; then node …; fi`) y el formato de comando anterior SHALL migrarse al nuevo aunque no falte ningún hook.

#### Scenario: Hook borrado
- **WHEN** se borra `.claude/hooks/haui-domain-first.mjs` y se ejecuta su comando
- **THEN** el comando termina con código 0 y sin trazas

#### Scenario: Migración sin hooks nuevos
- **WHEN** las dos entradas de `domain-first` existen con el comando antiguo
- **THEN** `settingsHooksAdded` es 0, `settingsHooksMigrated` es 2 y `settings.json` queda con el comando nuevo
