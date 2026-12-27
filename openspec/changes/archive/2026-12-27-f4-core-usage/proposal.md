## Why

F4.20: `docs/usage/core.usage.md` y `endpoint.usage.md` son el diseño del core; hay que dejarlos vigentes, comprobables y probados con una app real que consuma `@haui-ju/api` y `@haui-ju/query` en Vite y en Next (la sección 13 del doc pide `usage/react` y `usage/nextjs` con un endpoint simulado).

## What Changes

- `project/usage/react` y `project/usage/nextjs`: `src/core/config/company/v2/plants/` (list y metrics), instancia `configApi` con backend simulado (`src/lib/fakeApi.ts`, escenarios `ok`, `empty`, `slow`, `flaky`, `503`, `500`, `404`, `401`), `src/views/plants/` con un archivo por fase y `QueryProvider`.
- `usage/nextjs`: `/plants` precarga en el servidor con `getQueryClient`, `prefetchQuery` y `HydrationBoundary`.
- Los dos dedupen `@tanstack/react-query` porque los paquetes van enlazados (`vite.config.ts`, `next.config.ts`).
- `docs/usage/core.usage.md` apunta a los paquetes y a los ejemplos en lugar de `temp/`; sección 13 sin condicional.
- `tests/docs/usage.test.mjs`: bloques cerrados, enlaces, rutas con servicio y filas sin «Abierto».

## Capabilities

### New Capabilities
- `core-usage`: ejemplos de uso del core y comprobación de los docs de uso

## Impact

`project/usage/{react,nextjs}`, `docs/usage/core.usage.md`, `tests/docs/usage.test.mjs`, `package.json` (script `test`), `docs/ROADMAP.md` (F4.20).

## Out of scope

- Cierre de sesión real (`onSessionLost` queda con `TODO`) y refresco de token contra un backend.
- Pruebas de navegador (Playwright) de los escenarios; el reintento del cliente se prueba en `@haui-ju/query` y el comportamiento del servidor con `next start` (ver tareas).
- Borrar `temp/`: es del usuario y git lo ignora.
