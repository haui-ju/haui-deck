# query-package Specification

## Purpose

Comportamiento del paquete `@haui-ju/query` (`project/libs/packages/query`): QueryClient con reintentos solo en el navegador, `QueryProvider`, `useLockedMutation` y `useQueryFeedback` (F4.17).

## Requirements

### Requirement: Reintentos solo en el navegador
`createQueryClient` SHALL fijar `retry` a `retryPolicy` en el navegador y a `false` en el servidor; las mutaciones MUST tener `retry: false`.

#### Scenario: Servidor
- **WHEN** `createQueryClient()` se ejecuta con `isServer` verdadero
- **THEN** `getDefaultOptions().queries.retry` es `false`

### Requirement: Política de reintento
`retryPolicy(failureCount, error)` SHALL permitir hasta `MAX_RETRIES` (5) reintentos y solo si `isRetryable(error)`; MUST devolver `false` si `retryAfter` supera `MAX_RETRY_AFTER` (30 000 ms).

#### Scenario: Quinto fallo
- **WHEN** `failureCount` es 5 y el error es un 503
- **THEN** `retryPolicy` devuelve `false`

#### Scenario: Error 404
- **WHEN** el error es un `ApiError` 404
- **THEN** `retryPolicy` devuelve `false`

### Requirement: Espera entre reintentos
`retryDelay(failureCount, error)` SHALL devolver `ApiError.retryAfter` si existe y, si no, 500, 1000, 2000, 4000 y 8000 ms según el intento, con tope de 10 000 ms.

#### Scenario: Retry-After manda
- **WHEN** el error trae `retryAfter` 3000
- **THEN** `retryDelay` devuelve 3000

### Requirement: Estado de una vista
`useQueryFeedback(query, { isEmpty? })` SHALL devolver `{ phase, data, attempt, maxAttempts, error, retry }` con `phase` en `loading`, `retrying`, `error`, `empty` o `ready`.

#### Scenario: Reintentando
- **WHEN** la query está cargando con `failureCount` 2
- **THEN** `phase` es `retrying` y `attempt` es 2

### Requirement: Entradas del paquete
El paquete SHALL exponer `.`, `./react` y `./next`; `./react` MUST empezar con `'use client'` y `.` no MUST importar React.

#### Scenario: Banner
- **WHEN** se construye el paquete
- **THEN** `dist/react.mjs` empieza con `'use client';`

### Requirement: Estructura según la arquitectura base
El paquete `@haui-ju/query` SHALL organizar `src/` con `lib/<nombre>/index.ts`, `hooks/`, `components/QueryProvider/index.tsx`, las entradas de subruta como carpetas (`react/index.ts`, `next/index.ts`), un `__test__/` por carpeta con prueba y `src/index.ts` como API pública sin lógica; los nombres exportados y `exports` del `package.json` SHALL no cambiar.

#### Scenario: Entradas de subruta
- **WHEN** se compila el paquete
- **THEN** `dist/` conserva `index`, `react` y `next`, y `react.mjs` comienza con `'use client'`
