## Why

F4.73. `@haui-ju/web` existe (F4.72) pero el proyecto no tiene cómo prepararlo: crear los archivos de `src/web/broadcast-channel/`, cargar la config y conocer las carpetas nuevas del estándar. Además, cuando una skill depende de otra pieza debe guiar al usuario con los pasos exactos.

## What Changes

- Skill `suit/front/deck-front-web` con `init broadcast-channel [--app <nombre>]`: crea `channels.type.ts` y `config.ts`, carga la config (`src/main.tsx` en Vite, `src/instrumentation-client.ts` en Next), sin pisar archivos editados; sin `@haui-ju/web` se detiene con la guía fija (`/deck-core-add web`). Los textos fijos los imprime el script.
- `project/libs/catalog/web.json` (paquete) con la guía de instalación de la skill.
- Reglas: `architecture.md` (`src/web/`, `src/providers/`, `broadcast-state/`, alias, capas) y `web.md` nueva.
- Autoría de skills (`CLAUDE.md` y rúbrica de `deck-meta-review-skill`): guía de dependencias y textos fijos en el script.
- `README.md`: `deck-front-web` en el catálogo.

## Capabilities

### New Capabilities
- `web-skill`

## Impact

`suit/front/deck-front-web` (nueva), `suit/front/deck-front-rules/assets/rules`, `project/libs/catalog/web.json`, `CLAUDE.md`, `suit/meta/deck-meta-review-skill`, `README.md`, `tests/front-web`, `docs/ROADMAP.md` (F4.73). Fuera de alcance: la opción `broadcast` de i18n, otras subrutas de `@haui-ju/web` y las apps de ejemplo.
