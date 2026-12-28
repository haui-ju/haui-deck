## ADDED Requirements

### Requirement: Un subcomando por paso del flujo de endpoints
La skill `deck-front-endpoint` SHALL aceptar `init`, `doc`, `core` e `index` como primer argumento y leer `references/<subcomando>.md`; con un subcomando ausente o desconocido MUST mostrar `[init | doc | core | index]` y no ejecutar nada.

#### Scenario: Subcomando desconocido
- **WHEN** el usuario ejecuta `/deck-front-endpoint foo`
- **THEN** responde `[init | doc | core | index]` y no ejecuta ningún script de `suit/front/deck-front-endpoint/scripts/`

#### Scenario: El hook usa la skill unificada
- **WHEN** `install-hook.mjs` instala `.claude/hooks/haui-refresh-index.mjs`
- **THEN** el hook ejecuta `.claude/skills/deck-front-endpoint/scripts/index-endpoints.mjs`

## REMOVED Requirements

### Requirement: Skills `deck-front-endpoint-{init,doc,core,index}` separadas
**Reason**: el flujo pasa a una sola skill con subcomandos.
**Migration**: `/deck-front-endpoint <subcomando>`; en un proyecto con el hook instalado, `/deck-front-endpoint init hook`.
