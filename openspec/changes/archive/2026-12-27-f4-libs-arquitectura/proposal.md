## Why

`api` y `query` tenían todo plano en `src/` y un solo archivo de pruebas por paquete; `i18n` ya seguía la arquitectura. La regla común (`architecture-base.md`, F4.30) pide una lib por carpeta, `hooks/` y `components/`, entradas de subruta como carpetas y un `__test__/` por carpeta.

## What Changes

- `api`: `lib/{axiosFactory,ApiError,buildPagination,isRetryable,retryAfterOf}/index.ts`, `interceptors/` con su barrel, tipos de paginación junto a `buildPagination`, aliases `@lib`, `@interceptors` y `@test`; las 15 pruebas se reparten en 7 archivos por carpeta.
- `query`: `lib/{createQueryClient,retryPolicy,getQueryClient}/`, `hooks/`, `components/QueryProvider/`, entradas `react/index.ts` y `next/index.ts`; las 6 pruebas se reparten por lib.
- Sin cambios de API pública, de `exports` ni del contenido de `dist/`.

## Capabilities

### Modified Capabilities
- `api-package`: estructura de carpetas
- `query-package`: estructura de carpetas

## Impact

`project/libs/packages/{api,query}` (src, `tsconfig.json`, `tsdown.config.ts`, `vitest.config.ts`).
