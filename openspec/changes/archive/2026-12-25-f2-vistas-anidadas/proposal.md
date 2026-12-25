## Why

Fer precisó que una vista puede tener vistas hijas (el detalle por id, subpantallas) hasta 4 niveles, cada una con su `i18n/`. Al revisarlo apareció un bug: el test de componentes de app tomaba como «una vista» los dos primeros segmentos de `views/…`, así que un dominio con 2 vistas se contaba como una.

## What Changes

- **Regla:** una vista es una carpeta de `views/` con `index.tsx`; una sin `index.tsx` solo agrupa (dominio). Una vista puede tener vistas hijas, máximo 4 niveles bajo `views/`; lo compartido vive en la padre; cada vista cuenta como una para la regla de componentes de app.
- **Test de arquitectura:** `viewOf` y `viewChain` en `support.ts`; `app-components` cuenta vistas reales (fix del bug); nueva prueba `views-nesting` (máximo 4 niveles, `ARCH_MAX_VIEW_DEPTH`).
- **i18n:** el `i18n/` de una vista puede estar en cualquier nivel (`views/products/detail/i18n/`), solo en carpetas con `index.tsx`; `i18n-scope` lo comprueba.
- `deck-front-tooling` agrega `tests/architecture/` al `.prettierignore` (archivos administrados por el deck; si prettier los reformatea, la skill los toma por editados y no los actualiza).

## Features

Precisa F1.2, F1.13 y F2.10.

## Out of scope

- Reglas de nombres para las vistas hijas (`id`, `detail`, `[id]`): el nombre es libre.
