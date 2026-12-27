## Why

F4.21: `core.usage.md` §3 define el diccionario de la vista (`views/<vista>/dictionary.tsx`) sobre el `dictionary.ts` del core, con campos traducibles prefijados `i18n`. Falta la skill que lo genera.

## What Changes

- Skill nueva `deck-front-view-dictionary` con `scripts/view-dictionary.mjs`: lee el `dictionary.ts` del core, escribe `dictionary.tsx` con `X_VIEW … satisfies Record<X, XView>` (una entrada por valor, más `unknown`) y agrega las claves `i18n` a `views/<vista>/i18n/<idioma>.locale.ts` de cada idioma de `src/i18n/config.ts`, sin pisar lo existente.
- README: fila nueva.

## Capabilities

### New Capabilities
- `view-dictionary`: generación del diccionario de una vista

## Impact

`suit/front/deck-front-view-dictionary`, `tests/front-rules/endpoint-core.test.mjs`, `tests/config/yaml.test.mjs`, `README.md`, `.claude/skills/`, `docs/ROADMAP.md` (F4.21).

## Out of scope

- Íconos y tonos (se piden al usuario, quedan como `TODO`).
- Regenerar `generated.ts` de i18n: lo hace `/deck-front-i18n`.
- Diccionarios compartidos entre vistas.
