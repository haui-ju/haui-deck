## Why

F4.72. Las pestañas del navegador no tienen cómo sincronizarse entre sí con tipos, y `@haui-ju/i18n` solo lo hace con un canal interno propio. El diseño está aprobado en `docs/usage/web/broadcast-channel.usage.md`; falta construir el paquete.

## What Changes

- Paquete nuevo `@haui-ju/web` (`project/libs/packages/web`, versión `1.0.0`, sin dependencias en ejecución, `react` y `typescript` como peers opcionales) con una subruta por API del navegador; la primera es `@haui-ju/web/broadcast-channel`.
- `Broadcast` (clase estática) con `subscribe`, `send`, `ask`/`answer`, `waitFor`, `countTabs`, `sharedState`, `unsubscribeAll`, `unsubscribeAllTabs`, `reset`, `dispose`, `config` e `in(namespace)`; canales tipados con las interfaces `Channels` y `Namespaces` que completa el proyecto.
- `@haui-ju/web/broadcast-channel/react` con `useSharedState` (`useSyncExternalStore` con `initial` al hidratar) y el banner `'use client'`.
- Sin `window` (servidor) no hace nada y nunca lanza; nunca usa el `BroadcastChannel` global de Node.
- El paquete entra en el workspace `project/libs` y en `pnpm -C project/libs check`.

## Capabilities

### New Capabilities
- `web-package`

## Impact

`project/libs/packages/web` (nuevo), `docs/ROADMAP.md` (F4.72). Fuera de alcance: `project/libs/catalog/web.json` y su instalación con `/deck-core-add`, la opción `broadcast` de i18n, las skills, `architecture.md` (alias `@web/*`, `@providers/*`, `broadcast-state/`), las apps de ejemplo y las próximas subrutas (`web-locks`, `web-storage`).
