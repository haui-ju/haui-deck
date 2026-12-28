## Why

F4.35 (MVP4): las claves de i18n llevan como prefijo la ruta de la vista (`billing.invoices.header.title`) y en proyectos con vistas profundas se vuelven muy largas y se repiten en cada llamada.

## What Changes

- `useT(ámbito)` y `getT(config, ámbito)` devuelven un `t` (y `t.rich`) con las claves relativas al ámbito: `useT('billing.invoices')` → `t('header.title')`.
- El ámbito y las claves se tipan desde `Register`: el editor autocompleta los ámbitos y un ámbito o clave inexistente no compila.
- `useT()` y `getT(config)` sin ámbito siguen igual (clave completa).
- La regla `i18n.md` y `docs/usage/i18n.usage.md` describen el ámbito; un changeset sube `@haui-ju/i18n` a minor.
- Una vista de `usage/react` y otra de `usage/nextjs` lo usan.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `i18n-package`: requisito nuevo de traducción con ámbito.

## Impact

`project/libs/packages/i18n` (`hooks/useT.ts`, `next/getT.ts`, `lib/scopedTranslator/`, tipos, pruebas), `project/libs/.changeset`, `suit/front/deck-front-rules/assets/rules/i18n.md`, `docs/usage/i18n.usage.md`, `docs/ROADMAP.md` (F4.35), una vista en `project/usage/react` y otra en `project/usage/nextjs`.

## Out of scope

- Alias cortos de ámbito (`useT('invoices')`).
- Un hook generado por ámbito.
- El test de arquitectura `i18n-scope`.
- Cambios en la skill `/deck-front-i18n`, en los `*.locale.ts`, en el lock o en `generated.ts`.
