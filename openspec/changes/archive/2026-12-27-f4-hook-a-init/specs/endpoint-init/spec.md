## ADDED Requirements

### Requirement: Hook de refresco
La skill `deck-front-endpoint-init` SHALL instalar con `hook` el hook `haui-refresh-index.mjs` y registrarlo en `.claude/settings.json` con el comando protegido, de forma idempotente, migrando el comando antiguo si existe; SHALL avisar si `deck-front-endpoint-index` no está instalada.

#### Scenario: Instalación idempotente
- **WHEN** se ejecuta `install-hook.mjs` dos veces
- **THEN** la primera registra 1 entrada y la segunda 0

#### Scenario: Regeneración al editar core
- **WHEN** se edita un `.ts` dentro de `paths.core` y el hook está instalado
- **THEN** se regeneran los `queries.yml`

#### Scenario: Sin endpoint-index
- **WHEN** `endpoint-index` no está instalada
- **THEN** `indexSkill` es `missing` y se avisa por stderr
