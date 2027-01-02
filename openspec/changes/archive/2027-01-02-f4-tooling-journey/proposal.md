## Why

F4.88. Un recorrido real de usuario nuevo (create-vite react-ts, create-next-app 16.5.3 y create-turbo) mostró que el deck se contradice y deja guías incompletas: los tests de arquitectura instalados rechazan lo que el propio deck genera y no compilan bajo `noUncheckedIndexedAccess`, el tooling rompe el build raíz de un Turborepo con apps fuera del deck, el `.oxlintrc.json` de Vite 8 lo deja siempre `skipped` sin explicación, los avisos de alias no sirven con el `tsconfig.json` solution-style de Vite, y el texto de aprobación pide repetir `/deck-core-init` aunque el config ya existe.

## What Changes

- Tests de arquitectura (`deck-front-tooling`): `support.ts` resuelve también `@i18n`, `@i18n-app`, `@web`, `@providers` y `@broadcast-state`; `no-comments` acepta la cabecera `// Generado por …` en la primera línea; `one-main-symbol` no revisa `src/i18n/**` ni los archivos de convención de Next, que tampoco necesitan consumidor; `src/app` de Next deja de contar como la capa `app` de `components/app`.
- Las plantillas compilan con `strict`, `noUncheckedIndexedAccess` y `noImplicitAny`.
- Tooling en Turborepo: aviso fijo con las apps que tocará y cómo limitarlo (`--app <nombre>`), y `missingByApp` con las dependencias que falta a cada una.
- Tooling: `.oxlintrc.json` existente → aviso fijo con el comando exacto para combinar o sobrescribir.
- Alias: un texto fijo por skill (tooling y `deck-front-web`) con la lista completa y los fragmentos exactos; en Vite solution-style apuntan a `tsconfig.app.json` y `vite.config.ts` (`resolve.alias`); el ejemplo de Turborepo ya no usa `@core`. `web.md` y `architecture.md` lo documentan.
- `haui-config.mjs` (todas las copias): con el config ya creado el mensaje de aprobación es solo "revisa las rutas y ejecuta /deck-core-init approve".
- `deck-core-add`: las notas del catálogo admiten `{app}` (` --app <nombre>` en un Turborepo con app resuelta, vacío si no); `catalog/i18n.json` y `catalog/web.json` lo usan.
- `docs/usage/web/broadcast-channel.usage.md` y `web.md`: `broadcast-state/cartState.ts` exporta solo `cartState` (un símbolo principal por archivo) y la doc ya no dice que falta implementar. `README.md`: la fila de `deck-front-i18n` menciona `add-broadcast-channel`.

## Capabilities

### New Capabilities
- `tooling-journey`

## Impact

`suit/front/deck-front-tooling`, `suit/front/deck-front-web`, `suit/core/deck-core-add`, todas las copias de `haui-config.mjs`, `suit/front/deck-front-rules/assets/rules/{architecture,web}.md`, `project/libs/catalog/{i18n,web}.json`, `README.md`, `docs/usage/web/broadcast-channel.usage.md`, `tests/front-tooling`, `tests/turborepo`, `tests/front-web`, `tests/core-rules`, `tests/front-rules/apply-rules.test.mjs`. Fuera de alcance: la skill `deck-front-i18n` y su regla (otro change), ejecutar el recorrido real de nuevo y publicar `@haui-ju/web`.
