## Context

Decisión de Fer el 2026-12-27. F4.27 había separado `init` porque `/deck-meta-review-skill` marcó que `deck-front-i18n` mezclaba dos trabajos. Fer prefiere un solo punto de entrada con argumentos.

## Decisions

- **Una skill con `[init | sync]`.** Alternativa: dos skills (F4.27). Se descartó por preferencia de Fer: un solo nombre y una sola instalación (`usage/react` se quedó sin `init` por instalarse aparte).
- **`sync` es el modo por defecto y no necesita escribirse.**
- **Sin `generate` como argumento.** Alternativa: mantenerlo para regenerar sin traducir. Se descartó: `sync` ya lo hace y con dos modos casi iguales se confundía.
- **`init` vive en `i18n.mjs`, no en un script aparte.** Alternativa: conservar `init.mjs` dentro de la skill. Se descartó: duplicaba `validateLocales`, `resolveRoot` y `haui-config.mjs`.
- **`init` se ejecuta antes de validar el config**, porque su propósito es crear `config.ts`.

## Risks

- La revisión de la skill puede volver a marcar la mezcla de responsabilidades que motivó F4.27. Se mitiga con un `SKILL.md` corto: `init` ocupa un solo paso y las plantillas viven en el script.
