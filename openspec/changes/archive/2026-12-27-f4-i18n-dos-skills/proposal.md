## Why

El meta-review marcó que `deck-front-i18n` mezcla dos trabajos: crear las plantillas (una vez) y mantener los diccionarios (cada cambio). Son dos skills.

## What Changes

- Nueva `deck-front-i18n-init`: `scripts/init.mjs` con las plantillas, la validación de idiomas y el rechazo sin rutas aprobadas.
- `deck-front-i18n` pierde `init`: `i18n.mjs` queda con `check`, `status`, `generate` y `apply`; `argument-hint` `[sync | generate]`.
- `i18n.usage.md` y el README reflejan las dos skills.

## Capabilities

### New Capabilities
- `i18n-init`: plantillas iniciales de i18n

### Modified Capabilities
- `front-i18n`: sin `init`

## Impact

`suit/front/deck-front-i18n{,-init}`, `tests/front-rules/i18n.test.mjs`, `tests/config/yaml.test.mjs`, README, `i18n.usage.md`, ROADMAP F4.27.
