## Why

F4.33 (MVP4): Fer prefiere `init` y `sync` como argumentos de una sola skill y no como dos skills (F4.27). `generate` como argumento es redundante: `sync` ya regenera `generated.ts` (con `apply` o cuando `generated` no está `ok`).

## What Changes

- `/deck-front-i18n [init | sync]`: `init` crea las plantillas; vacío o `sync` valida, traduce lo pendiente y resuelve estados. Sin `generate` como argumento.
- `i18n.mjs` suma el comando `init` (plantillas, validación de idiomas, rutas aprobadas), movido desde `init.mjs`; `generate` sigue como comando interno del script.
- Se elimina `suit/front/deck-front-i18n-init/` y sus copias instaladas; el README tiene una sola fila.
- La capability `i18n-init` desaparece: sus requisitos pasan a `front-i18n`.
- El error de «sin `config.ts`» indica `/deck-front-i18n init`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `front-i18n`: requisitos de `init` y de los modos de la skill.
- `i18n-init`: sus requisitos pasan a `front-i18n` (REMOVED).

## Impact

`docs/ROADMAP.md` (F4.33), `suit/front/deck-front-i18n/` (`SKILL.md`, `scripts/i18n.mjs`), `suit/front/deck-front-i18n-init/` (se borra), `tests/front-rules/i18n.test.mjs`, `tests/config/yaml.test.mjs`, `README.md`, `docs/usage/i18n.usage.md`, `skills-lock.json` y las copias instaladas en la raíz y en `project/usage/react`.

## Out of scope

- Los argumentos de otras skills.
- `--dry-run` y `--adopt` como argumentos de la skill.
- El hook de aviso al editar el idioma por defecto.
