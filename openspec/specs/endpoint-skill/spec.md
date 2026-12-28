# endpoint-skill Specification

## Purpose

Una sola skill, `/deck-front-endpoint`, con un subcomando por paso del flujo de endpoints (F4.39).

## Requirements

### Requirement: Un subcomando por paso del flujo de endpoints
La skill `deck-front-endpoint` SHALL aceptar `init`, `doc`, `core` e `index` como primer argumento y leer `references/<subcomando>.md`; con un subcomando ausente o desconocido MUST mostrar `[init | doc | core | index]` y no ejecutar nada.

#### Scenario: Subcomando desconocido
- **WHEN** el usuario ejecuta `/deck-front-endpoint foo`
- **THEN** responde `[init | doc | core | index]` y no ejecuta ningún script de `suit/front/deck-front-endpoint/scripts/`

#### Scenario: El hook usa la skill unificada
- **WHEN** `install-hook.mjs` instala `.claude/hooks/haui-refresh-index.mjs`
- **THEN** el hook ejecuta `.claude/skills/deck-front-endpoint/scripts/index-endpoints.mjs`
