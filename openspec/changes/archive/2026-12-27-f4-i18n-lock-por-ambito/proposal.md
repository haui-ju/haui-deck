## Why

F4.37 (MVP4): `.haui-deck/i18n.lock.json` guarda dos hashes de 64 caracteres por clave e idioma en un solo archivo. En una app grande (100 vistas × 100 claves × 3 idiomas) pesa megabytes, se lee entero en cada ejecución y es un punto de conflicto en cada merge.

## What Changes

- El lock pasa a `.haui-deck/i18n/`: un `<nombre>.lock.json` por ámbito y un `index.json` que relaciona cada carpeta i18n con su lock.
- Cada clave e idioma guarda un solo hash de 8 hex = hash(valor del idioma por defecto + traducción actual). Si no coincide o falta, la clave sale en `retranslate`; si la traducción no existe, en `pending`. Desaparecen `edited`, `conflicts` y `unverified`.
- El índice es una caché reconstruible: cada lock lleva su `scope`; `tidy` lo rehace y borra los locks de ámbitos que ya no existen.
- `tidy` migra el lock global viejo: conserva las entradas que están al día, descarta el resto y borra el archivo.
- `adopt` toma como al día todo lo que está en `retranslate`.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `front-i18n`: lock, estados de `status`, `adopt` y `tidy`.

## Impact

`docs/ROADMAP.md` (F4.37), `suit/front/deck-front-rules/assets/rules/i18n.md`, `docs/usage/i18n.usage.md`, `suit/front/deck-front-i18n/` (`SKILL.md`, `scripts/i18n.mjs`), `tests/front-rules/i18n.test.mjs` y las copias instaladas.

## Out of scope

- Un hash por archivo (retraduciría todo el archivo al editar una clave).
- Detectar cambios con git.
- Nombres de lock personalizables.
