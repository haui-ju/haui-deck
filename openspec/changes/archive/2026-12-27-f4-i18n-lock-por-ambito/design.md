## Context

Decisión de Fer el 2026-12-27: el lock global no escala. Quiere un lock por ámbito en `.haui-deck/i18n/` con un índice que lo relacione con cada carpeta i18n, sin perder la detección de ediciones a mano en los demás idiomas.

## Decisions

- **Un lock por ámbito, nombre plano** (últimas dos carpetas del ámbito sin `i18n`, `app` para `i18n-app`; `-2`, `-3` si chocan). Alternativas: un lock que espeja la ruta (`views/billing/invoices.lock.json`, engorroso) y un hash por archivo (retraduce todo el archivo con una edición). Se descartaron.
- **Hash corto por clave e idioma**, `sha256(JSON.stringify([valorPorDefecto, traducción])).slice(0, 8)`. Un solo valor cubre «cambió la fuente» y «editaron la traducción»; por eso ya no se distingue `edited`/`conflicts`/`unverified`. 32 bits bastan: solo se compara dentro de una misma clave.
- **`index.json` como caché reconstruible**, no como fuente de verdad. Cada lock lleva `scope`; si el índice falta, no coincide o tiene un conflicto de merge, `tidy` lo rehace. Los nombres ya asignados se conservan.
- **Migración en `tidy`** (que la skill corre antes de `status`): una entrada vieja se conserva solo si estaba al día (fuente y traducción coinciden con sus hashes sha256); el resto se descarta y sale como `retranslate`.
- **Renombrar una vista** deja huérfano su lock: `tidy` lo borra y `sync` retraduce esa vista. Se acepta: es correcto y evita adivinar renombres.

## Risks

- Una colisión de 8 hex ocultaría un cambio en una clave (1 en 4.300 millones por comparación).
- Renombrar una carpeta con muchas claves cuesta una retraducción completa de ese ámbito.
