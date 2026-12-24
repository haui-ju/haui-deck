# deck-core-init Specification

## Purpose

Preparar un proyecto: configuración con rutas, reglas de lectura y hooks (F1.7, F1.8).

## Requirements

### Requirement: Config con rutas
El sistema SHALL escribir `.haui-deck/config.json` con `design`, `product` y `paths.endpointDocs` (por defecto `docs/endpoints`) y `paths.core` (detectado en `src/core` o `packages/common/src/core`; `src/core` por defecto si ninguno existe).

#### Scenario: Core detectado
- **WHEN** existe `src/core/` en el proyecto
- **THEN** `paths.core` vale `"src/core"`

#### Scenario: Proyecto nuevo sin core
- **WHEN** no existe ninguna carpeta de core
- **THEN** `paths.core` vale `"src/core"`

#### Scenario: Ruta editada por el usuario
- **WHEN** el usuario cambió `paths.endpointDocs` y se re-ejecuta init
- **THEN** el valor editado se conserva

#### Scenario: Re-ejecución sin cambios
- **WHEN** nada cambió
- **THEN** el estado no escribe el config (`wroteConfig` es `false`)

### Requirement: No inventar contexto
El sistema MUST NOT crear `DESIGN.md` ni `PRODUCT.md`; solo registra los que existen.

#### Scenario: Sin documentos de contexto
- **WHEN** el proyecto no tiene `DESIGN.md` ni `PRODUCT.md`
- **THEN** `design` y `product` valen `null`

### Requirement: Reglas de lectura y hooks
El sistema SHALL instalar `.claude/rules/reading.md` y los hooks `haui-domain-first.mjs` y `haui-refresh-index.mjs` en `.claude/hooks/`, y registrarlos en `.claude/settings.json` sin duplicar ni borrar lo existente.

#### Scenario: Registro idempotente
- **WHEN** se ejecuta `install-reading.mjs` dos veces
- **THEN** la segunda no agrega hooks (`settingsHooksAdded` es 0)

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
- **WHEN** los tres hooks existen con el comando antiguo
- **THEN** `settingsHooksAdded` es 0, `settingsHooksMigrated` es 3 y `settings.json` queda con el comando nuevo

### Requirement: settings.json inválido
Si `.claude/settings.json` no es JSON válido, el sistema MUST NOT modificarlo y SHALL indicar el archivo y la causa probable (comentarios o comas sobrantes).

#### Scenario: settings con comentarios
- **WHEN** `settings.json` contiene `// nota`
- **THEN** el comando falla con un mensaje que nombra `.claude/settings.json` y el archivo queda intacto
