## ADDED Requirements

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
