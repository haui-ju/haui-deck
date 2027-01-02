## Why

F4.74. i18n 2.0.0 trae un `BroadcastChannel` propio (`haui-i18n:<cookie>`) y ahora existe `@haui-ju/web` con `Broadcast` (`ask`, `answer`, `in(namespace)`) y la skill `deck-front-web`. Dos canales distintos para lo mismo duplican código y no arreglan el caso de la pestaña que abre cuando otra ya cambió el idioma. Nadie usa `@haui-ju/i18n` fuera de las apps de ejemplo, así que el cambio puede ser incompatible (3.0.0).

## What Changes

- **BREAKING** `@haui-ju/i18n` 3.0.0: se quita el `BroadcastChannel` interno (`lib/sync/localeChannel`); nueva opción `broadcast` (en `createI18n` y en el `I18nProvider` de `/next/client`) que recibe la clase `Broadcast` de `@haui-ju/web` sin depender del paquete (tipo estructural con métodos, probado con `tsc` sobre la clase real con y sin `Channels`/`Namespaces`). Avisa el idioma al cambiar o al terminar un guardado pendiente; una pestaña nueva pregunta con `ask` y responde con su idioma. Canal `i18n` / `locale-<cookie>`. Sin `broadcast` las pestañas son independientes; en modo URL no hay sincronía.
- `/deck-front-i18n init` crea siempre `src/providers/I18nAppProvider.tsx` (React y Next, sin broadcast) y sus pasos usan `@providers/*`.
- `/deck-front-i18n add-broadcast-channel`: guía fija por lo que falte (`/deck-core-add web`, la skill `deck-front-web`, `/deck-front-web init broadcast-channel`), texto fijo en modo URL, y conecta `broadcast` (Next: reescribe `I18nAppProvider`; Vite: import y opción en `src/i18n/config.ts`), idempotente.
- Regla `i18n.md` y `docs/usage/i18n.usage.md` actualizadas.

## Capabilities

### Modified Capabilities
- `i18n-package`
- `front-i18n`

## Impact

`project/libs/packages/i18n`, `suit/front/deck-front-i18n` (SKILL, script, assets), `suit/front/deck-front-rules/assets/rules/i18n.md`, `docs/usage/i18n.usage.md`. Fuera de alcance: las apps de `project/usage/` (un change posterior), la skill `deck-front-web`, `architecture.md`/`web.md` y publicar 3.0.0.
