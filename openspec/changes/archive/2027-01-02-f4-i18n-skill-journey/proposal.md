## Why

F4.87. El recorrido real de un usuario nuevo (create-vite react-ts, create-next-app 16.5.3 y create-turbo) mostró que `deck-front-i18n` deja guías incompletas y plantillas que el propio deck rechaza: `--write-next-config` deja `partialPrefetching: true` y `next build` falla, la nota de alias apunta a un `tsconfig.json` solution-style donde no surte efecto, varios comandos de Turborepo salen sin `--app`, y las plantillas no cumplen los tests de arquitectura ni `prettier`.

## What Changes

- `init --write-next-config` también pone `partialPrefetching: false` (exige `cacheComponents`); las dos salidas del conflicto lo mencionan.
- React (Vite): la nota de alias es fija y exacta. Detecta el `tsconfig.json` solution-style (`"files": []` + `references`) y apunta al referenciado que incluye `src` (`tsconfig.app.json`); muestra el fragmento de `paths` y el de `resolve.alias` de `vite.config.ts` para `@i18n/*`, `@i18n-app/*` y `@providers/*`.
- Turborepo: todo comando impreso lleva `--app <nombre>` (error de `add-broadcast-channel` sin `config.ts`, último paso de `init`, conflictos de `init`, nota de `proxy.ts`, error de `config.ts` ausente). Desde la raíz sin `--app`, el error añade el comando exacto por app.
- Plantillas: `saveLocale.ts` importa `LOCALE_MAP` de `@i18n/locale.map` (sin `../`) y valida el idioma con él; `locale.map.ts` exporta solo `LOCALE_MAP` (un símbolo, sin `mapLocale`/`mapLocales` sin consumidor); `I18nAppProvider` de React cumple `prettier` con `printWidth: 100`. `i18n.md` lo refleja.

## Capabilities

### Modified Capabilities
- `front-i18n`

## Impact

`suit/front/deck-front-i18n` (SKILL.md, `scripts/i18n.mjs`, `assets/`), `suit/front/deck-front-rules/assets/rules/i18n.md`, `tests/front-rules/i18n.test.mjs` (F4.87). Fuera de alcance: los tests de arquitectura y `haui-config.mjs` (F4.88), `docs/ROADMAP.md`, `@haui-ju/i18n`. Las cabeceras `// Generado por` de `generated.ts` y los bundles se conservan.
