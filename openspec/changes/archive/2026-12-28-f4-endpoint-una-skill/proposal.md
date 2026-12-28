## Why

Las cuatro skills de endpoint (`init`, `doc`, `core`, `index`) son un solo flujo y ya hay precedente de una skill con subcomandos (`/deck-front-i18n [init | sync]`). Separadas, cada una arrastra su copia de `haui-config.mjs` y `doc` y `core` dependen del directorio hermano de `index`.

## What Changes

- Nueva skill `deck-front-endpoint` con `/deck-front-endpoint init | doc | core | index`; su `SKILL.md` solo valida el subcomando y reparte a `references/<subcomando>.md`.
- Los scripts y plantillas de las cuatro skills pasan a `suit/front/deck-front-endpoint/` y las cuatro skills se eliminan.
- **BREAKING**: `/deck-front-endpoint-{init,doc,core,index}` dejan de existir; el hook `haui-refresh-index.mjs` y la regla `endpoint-trace.md` apuntan a `.claude/skills/deck-front-endpoint/scripts/`. Un proyecto con el hook instalado vuelve a correr `/deck-front-endpoint init hook`.
- Una sola copia de `haui-config.mjs` para el flujo (de 8 a 5 copias en el repo).

## Capabilities

### Modified Capabilities
- `endpoint-init`, `endpoint-doc`, `endpoint-core`, `endpoint-index`: el nombre de la skill cambia a un subcomando de `deck-front-endpoint`; el comportamiento no cambia.

## Impact

`suit/front/deck-front-endpoint/`, `suit/front/deck-front-{rules,domain-doc}`, `suit/core/deck-core-init`, `tests/{config,front-rules}`, README, `docs/usage/{core,endpoint}.usage.md`, `docs/avances.md`, ROADMAP F4.39. Fuera de alcance: cambiar el comportamiento de los scripts y dividir `deck-core-init`.
