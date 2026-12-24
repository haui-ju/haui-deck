## ADDED Requirements

### Requirement: Regla de traza de endpoints
`deck-front-rules` SHALL instalar `endpoint-trace.md`, que indica usar `endpoint-find.mjs` para consultar la traza, no abrir completos `index.yml` ni `pending.yml`, y tratar el `.md` del endpoint como contrato.

#### Scenario: Instalación
- **WHEN** se ejecuta `apply-rules.mjs` en un proyecto nuevo
- **THEN** `.claude/rules/endpoint-trace.md` queda creado
