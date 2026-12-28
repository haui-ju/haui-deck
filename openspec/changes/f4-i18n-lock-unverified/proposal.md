## Why

F4.32 (MVP4): `/deck-front-i18n sync` dio «todo al día» con el idioma por defecto editado a mano, porque en `usage/react` no existía `.haui-deck/i18n.lock.json`. Sin lock, `status` solo ve claves que faltan o tienen mal la forma; una clave que ya existe en `en` nunca se compara con el texto actual de `defaultLocale`, y `check` confirma el falso verde.

## What Changes

- `status` agrega `unverified`: las claves que existen en un idioma generado pero no tienen entrada en el lock (por clave: `{ clave: valorPorDefecto }`, como `pending`). `check` sale con 1 si hay `pending`, `unverified` o lo que ya fallaba.
- Comando nuevo `adopt`: crea las entradas del lock para las claves `unverified` sin traducir ni tocar los `*.locale.ts`; queda como «no verificada a mano» (`out: null`), así un cambio posterior del idioma por defecto sale como conflicto y no pisa correcciones.
- La skill pregunta entre adoptar o retraducir las `unverified`; nunca retraduce sola.
- El lock se escribe estable (ámbitos e idiomas ordenados, claves en el orden del diccionario, una por línea) y se versiona con el proyecto.
- La regla `i18n.md` y `docs/usage/i18n.usage.md` dicen que la fuente es siempre `defaultLocale` de `config.ts` y que el lock es parte del contrato.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `front-i18n`: requisitos nuevos de traducciones sin verificar, adopción y lock estable.

## Impact

`docs/ROADMAP.md` (F4.32), `suit/front/deck-front-rules/assets/rules/i18n.md`, `docs/usage/i18n.usage.md`, `suit/front/deck-front-i18n/` (`SKILL.md`, `scripts/i18n.mjs`), `tests/front-rules/i18n.test.mjs` y la copia instalada en `project/usage/react`.

## Out of scope

- Hook que avise al editar el idioma por defecto.
- Cambiar el algoritmo de hash o el formato `{ src, out }` de cada entrada.
- La división `init`/`sync` en dos skills (F4.27) y la copia desfasada de `init` en `usage/react`, que se resuelve al reinstalar.
