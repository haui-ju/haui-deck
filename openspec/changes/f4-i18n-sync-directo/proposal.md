## Why

F4.34 (MVP4): `/deck-front-i18n` se detiene a preguntar ante un `conflicts` (cambió el idioma por defecto y alguien corrigió el otro idioma a mano). Quien ejecuta `sync` quiere que los demás idiomas queden iguales al `defaultLocale`; preguntar en cada ejecución hace perder tiempo.

## What Changes

- `status` agrega `retranslate` por ámbito e idioma: `{ clave: { value, previous } }` con las claves en `conflicts`, `edited`, `unverified` e `invalid`.
- `sync` retraduce `pending` y `retranslate` con un solo `apply`, sin preguntar; borra los idiomas huérfanos con el comando nuevo `tidy` (que también deja como diccionario propio el nuevo `defaultLocale` y limpia el lock); una edición a mano en un idioma generado no sobrevive.
- Al cerrar, la skill lista una línea por cada valor pisado (`previous` → nuevo).
- `adopt` toma la traducción actual como al día (`out` = hash de lo actual, no `null`) y `check` falla mientras haya algo en `retranslate`.
- La regla `i18n.md` y la tabla de estados de `SKILL.md` reflejan ese comportamiento.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `front-i18n`: requisito nuevo de retraducción directa.

## Impact

`docs/ROADMAP.md` (F4.34), `suit/front/deck-front-rules/assets/rules/i18n.md`, `suit/front/deck-front-i18n/` (`SKILL.md`, `scripts/i18n.mjs`), `tests/front-rules/i18n.test.mjs` y las copias instaladas.

## Out of scope

- Usar `adopt` desde la skill (sigue siendo un comando del script).
- Un modo que conserve las correcciones a mano ante un cambio del idioma por defecto.
