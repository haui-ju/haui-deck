## Why

F4.36 (MVP4): con `useT('ámbito')` (F4.35) el caso más común, el componente raíz, obliga a escribir `useT('')`. Un ámbito vacío, `null` o `undefined` debería ser el raíz.

## What Changes

- `useT()`, `useT(null)`, `useT(undefined)` y `getT(config)` son el ámbito raíz (`src/i18n-app/`, claves sin prefijo); `''` sigue válido como sinónimo.
- **BREAKING (solo tipos):** `useT()` ya no acepta claves completas de otros ámbitos; hay que usar `useT('ámbito')`. En ejecución el traductor raíz no cambia.
- Sin raíz registrada, `useT()` no tiene claves válidas.
- `i18n.md`, `i18n.usage.md`, el changeset y `usage` reflejan el cambio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `i18n-package`: la traducción sin ámbito pasa a ser la del ámbito raíz.

## Impact

`project/libs/packages/i18n` (`hooks/useT.ts`, `next/getT.ts`, `lib/i18n/i18n.type.ts`, pruebas), `.changeset`, `suit/front/deck-front-rules/assets/rules/i18n.md`, `docs/usage/i18n.usage.md`, `usage/react` y `usage/nextjs`.

## Out of scope

- Un modo de clave completa.
- Cambios en la skill, los `*.locale.ts`, el lock o `generated.ts`.
