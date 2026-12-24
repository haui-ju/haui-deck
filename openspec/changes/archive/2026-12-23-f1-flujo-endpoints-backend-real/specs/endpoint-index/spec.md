## ADDED Requirements

### Requirement: Funcionar sin init
Sin `.haui-deck/config.json` el sistema SHALL usar `src/core` y `docs/endpoints`.

#### Scenario: Proyecto sin config
- **WHEN** existe `src/core/` con services y `docs/endpoints/` con documentos y no existe config
- **THEN** el índice se genera y el endpoint emparejado no queda en `pending`

### Requirement: Errores de configuración explícitos
El sistema MUST fallar con un mensaje que nombre el problema cuando `config.json` no es JSON válido o `paths.core` no existe, sin mostrar trazas internas.

#### Scenario: paths.core inexistente
- **WHEN** `paths.core` vale `nope/core` y esa carpeta no existe
- **THEN** el error dice `paths.core no existe: nope/core`

### Requirement: Llamadas no reconocibles
El sistema SHALL listar en `unrecognized` (`archivo:línea`) las llamadas `Api.<método>(…)` cuyo primer argumento no es un path literal.

#### Scenario: Path en variable
- **WHEN** un service llama `Api.get(URL)`
- **THEN** `unrecognized` contiene `archivo:línea` de esa llamada

### Requirement: Raíz del proyecto
Los comandos SHALL ejecutarse sobre la raíz del proyecto (`CLAUDE_PROJECT_DIR`, o el ancestro con `.haui-deck`, o con `.git`) aunque se invoquen desde un subdirectorio.

#### Scenario: Desde un subdirectorio
- **WHEN** se ejecuta desde `src/views/users`
- **THEN** no se crea `.claude/` ni `.haui-deck/` en ese subdirectorio
