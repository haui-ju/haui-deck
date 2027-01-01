## Why

F4.57. Las cuatro apps de `project/usage` (`react`, `nextjs`, `nextjs-url`, `turbo` con `web` y `docs`) aún usan `resolve`/`save` simulados. Para probar i18n de verdad tienen que leer y guardar el idioma en el backend de pruebas (F4.55) y compartir un mismo guion de Playwright.

## What Changes

- **Sesión**: cookie `sid` (la crea la app si no existe; las pruebas la fijan). Todas las llamadas al backend llevan `x-session: <sid>`.
- **`react`** (Vite): `resolve: ({ signal }) => fetch('http://localhost:5197/v1/me', …).then(me => me.locale)`; `save: PATCH /v1/me/locale`.
- **`nextjs`** y **`turbo/apps/web`** (cookie): `resolve` en el servidor con `sid` de `cookies()`; la action `saveLocale` valida el idioma y hace el `PATCH`. Se quita el `resolve` de 10 s fijo de `usage/nextjs` (el caso lento se obtiene con el escenario `slow` del backend).
- **`nextjs-url`** y **`turbo/apps/docs`** (URL): sin `resolve` (la URL manda); `save` hace el `PATCH`.
- **e2e común** `project/usage/e2e/tests/i18n-apps.spec.ts` con un proyecto por app y `webServer` para el backend (5197), `nextjs-url` (5196) y `turbo` (5194, 5193); reutiliza los servidores ya levantados de `react` (5199) y `nextjs` (5198). Las pruebas existentes de `i18n.spec.ts` se ajustan al backend (escenario `slow` en vez del `resolve` fijo).

## Capabilities

### Modified Capabilities
- `usage-backend`, `usage-turbo`

## Impact

`project/usage/{react,nextjs,nextjs-url,turbo}/src/i18n/*` y lo mínimo para `sid`; `project/usage/e2e` (specs, config, README).
