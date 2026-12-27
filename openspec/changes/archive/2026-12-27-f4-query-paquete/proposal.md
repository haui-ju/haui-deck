## Why

F4.17: la lib de React Query del core (`docs/usage/core.usage.md` §5) es un prototipo en `temp/query`. Se publica como paquete, con la política de reintentos decidida: solo en el navegador, máximo 5.

## What Changes

- Nuevo paquete `@haui-ju/query` en `project/react/packages/query`, entradas `.` (`createQueryClient`, `retryPolicy`, `retryDelay`, `MAX_RETRIES`, `MAX_RETRY_AFTER`), `/react` (`QueryProvider` con `'use client'`, `useLockedMutation`, `useQueryFeedback`) y `/next` (`getQueryClient`).
- Depende de `@haui-ju/api` (`isRetryable`, `ApiError`); `@tanstack/react-query` y `react` son peer dependencies.
- Sin componentes: solo el hook `useQueryFeedback`; la UI de cada fase es de cada vista.

## Capabilities

### New Capabilities
- `query-package`: comportamiento de `@haui-ju/query`

## Impact

`project/react/packages/query`, `docs/ROADMAP.md` (F4.17).

## Out of scope

- Devtools (queda como `TODO` comentado en el ejemplo de `QueryProvider`).
- Componentes estándar de fase (`QueryRetrying`, `QueryError`): `f4-components-usage` los documenta como propuesta, no se publican.
