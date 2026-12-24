## ADDED Requirements

### Requirement: Hook de refresco instalado por front
La skill `deck-front-endpoint-index` SHALL instalar el hook `haui-refresh-index.mjs` y registrarlo en `.claude/settings.json` con el comando protegido, de forma idempotente, migrando el comando antiguo si existe.

#### Scenario: Instalación idempotente
- **WHEN** se ejecuta `install-hook.mjs` dos veces
- **THEN** la primera registra 1 entrada y la segunda 0

#### Scenario: Regeneración al editar core
- **WHEN** se edita un `.ts` dentro de `paths.core` y el hook está instalado
- **THEN** se regeneran `index.yml` y `pending.yml`

### Requirement: Configuración propia opcional
`paths.core` y `paths.endpointDocs` SHALL ser claves opcionales del config que define esta skill; sin ellas se usan `src/core` y `docs/endpoints`.

#### Scenario: Sin claves
- **WHEN** el config no tiene `paths`
- **THEN** el índice usa `src/core` y `docs/endpoints`
