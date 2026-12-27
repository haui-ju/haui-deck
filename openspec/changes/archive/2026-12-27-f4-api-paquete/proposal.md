## Why

F4.16: el cliente HTTP del core vive hoy como prototipo en `temp/api` (git ignora esa carpeta). `docs/usage/core.usage.md` §4 lo define como librería; hay que publicarlo como paquete probado.

## What Changes

- Nuevo paquete `@haui-ju/api` en `project/react/packages/api`: `axiosFactory`, interceptores (`createAuth`, `createRequestId`, `createRateLimiter`, `apiLogger`, `createRetry`, `createIdempotencyKey`, `ngrokSkipBrowserWarning`), `ApiError` con `retryAfter`, `isApiError`, `isRetryable`, `buildPagination` y los tipos `Paginated`, `PaginationParams`, `PaginationMeta`.
- Los reintentos de axios (`createRetry`) existen pero no van en la lista por defecto: los reintentos del proyecto viven en React Query (`f4-query-paquete`).
- Changeset `major` (1.0.0) y entrada en el `check` del workspace.

## Capabilities

### New Capabilities
- `api-package`: comportamiento de `@haui-ju/api`

## Impact

`project/react/packages/api`, `project/react/.changeset`, `docs/ROADMAP.md` (F4.16).

## Out of scope

- Publicar en GitHub Packages (queda a `pnpm release`).
- `temp/axios` (código original del usuario, no se migra).
- Que `/deck-core-add` instale `api` (F4.14 sigue abierto para eso).
