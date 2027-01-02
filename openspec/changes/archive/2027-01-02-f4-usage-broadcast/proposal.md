## Why

F4.75. `@haui-ju/web` (F4.72), la skill `deck-front-web` (F4.73) y la opción `broadcast` de i18n (F4.74) existen, pero ninguna app de `project/usage` las usa de verdad. Hay que adoptarlas como lo haría un usuario (con los scripts de las skills, siguiendo su guía) y probar en navegador la sincronía entre pestañas.

## What Changes

- Las apps `react`, `nextjs`, `nextjs-url` y `turbo` (`web` y `docs`) dependen de `@haui-ju/web` (`link:`, igual que `@haui-ju/i18n`), usan `src/providers/I18nAppProvider.tsx` en `main.tsx` o el layout, declaran los alias `@providers/*`, `@web/*` y `@broadcast-state/*`, y ejecutan `/deck-front-web init broadcast-channel` (config cargada desde `main.tsx` o `src/instrumentation-client.ts`).
- Apps con idioma en cookie (`react`, `nextjs`, `turbo/apps/web`): `/deck-front-i18n add-broadcast-channel`. Apps con idioma en URL (`nextjs-url`, `turbo/apps/docs`): se ejecuta y se confirma el texto fijo de «sin cambios».
- Un carrito de ejemplo (`sharedState` `shop/cart` en `src/broadcast-state/cartState.ts`, declarado en `channels.type.ts`) en `react`, `nextjs`, `nextjs-url` y `turbo/apps/web`: contador en la navegación (`useSharedState`) y botones agregar y vaciar, con textos en todos los idiomas de la app.
- `project/usage/e2e/tests/broadcast.spec.ts` y `playwright.broadcast.config.ts`; las pruebas existentes de pestañas se actualizan al contrato nuevo (canal `i18n:locale-locale` en vez del `BroadcastChannel` interno).

## Capabilities

### Modified Capabilities
- `core-usage`
- `usage-turbo`

## Impact

`project/usage/{react,nextjs,nextjs-url,turbo}`, `project/usage/e2e`, `docs/ROADMAP.md` (F4.75). Fuera de alcance: cambios en `@haui-ju/web` o `@haui-ju/i18n` (salvo bugs de las skills que se reporten), publicar paquetes y otras subrutas de `@haui-ju/web`.
