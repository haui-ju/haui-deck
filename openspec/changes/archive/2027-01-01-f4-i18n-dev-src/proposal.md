## Why

F4.63. Decisiones de Fer: (1) una opción `dev: boolean` en `createI18n` para distinguir desarrollo (http) de producción (https) y pasarla desde el entorno; (2) la cookie del idioma dura 7 días por defecto; (3) su regla: el código siempre vive en `src/`.

## What Changes

- `Config` y `NextConfig`: `dev?: boolean` (por defecto `false`).
  - `dev: true`: una cookie con `sameSite: 'none'` se escribe `SameSite=Lax` sin `Secure` (funciona en http y en Safari); las claves faltantes avisan con `console.warn` (una vez por clave e idioma).
  - `dev: false`: `sameSite: 'none'` escribe `SameSite=None; Secure`; sin avisos por consola (`onMissingKey` se sigue llamando).
  - Reemplaza la detección por `process.env.NODE_ENV`.
- `DEFAULT_MAX_AGE` = 7 días (604 800 000 ms).
- Skills (`deck-front-i18n`, `deck-core-rules`, `deck-front-rules`, `deck-core-add`): una app sin `src/` no se soporta; el comando se niega con un mensaje que explica el paso (`mover app/ a src/app/` y ajustar los alias del `tsconfig`). Se quita el soporte de apps sin `src/` de F4.59.
- `usage`: las cinco apps con `dev: true` a mano; `nextjs` sin el `maxAge` de prueba (usa el por defecto).
- Regla `i18n.md` y `SKILL.md` al día.

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`, `core-rules`, `front-rules`, `core-add`

## Impact

`project/libs/packages/i18n`, `suit/front/deck-front-i18n`, `suit/core/deck-core-rules`, `suit/front/deck-front-rules`, `suit/core/deck-core-add`, `project/usage/*`, pruebas.
