## Context

`i18n.usage.md` es la fuente del diseño. Este change solo toca la skill, las reglas y los ejemplos; el paquete ya está hecho.

## Decisions

- **Activación por archivo.** `src/i18n/config.ts` existe → hay i18n. Evita duplicar `locales` entre `config.yaml` y el código. `check` sin ese archivo sale con 1 y sugiere `init`.
- **Lector de `config.ts` sin dependencias.** Se quitan comentarios y se leen `locales: [...]` y `defaultLocale: '...'` solo como literales de texto. Un valor que no es literal es un error claro («`locales` debe ser una lista de textos literales»). Se descartó `oxc-parser` para que los scripts de las skills no necesiten `node_modules`.
- **Prefijo por carpeta dueña.** `views/<a>/<b>/i18n/` → `a.b`; `components/**/<Nombre>/i18n/` → `nombre` (camelCase); `src/i18n-app/` → vacío. Los imports usan el alias del primer nivel (`@views`, `@components`, `@i18n-app`).
- **`generated.ts` determinista y ya formateado** (comillas simples, comas finales) para que `prettier --check` pase; `check` lo compara por texto y lo reporta `missing` o `stale`.
- **`init` no pisa.** Cada archivo existente se informa `exists`. La plantilla de `config.ts` deja `resolve` y `save` vacíos con `// TODO`; con `--next`, `save: saveLocale` y `actions/saveLocale.ts`.
- **Hash lock** (`.haui-deck/i18n.lock.json`) y validación de traducciones no cambian.

## Risks

- Alias nuevos (8 de primer nivel en lugar de 6): se documentan en `architecture.md`.
- Un `config.ts` con `locales` calculado no se puede leer: se prefiere fallar a adivinar.
