# query-package Specification

## Purpose

Comportamiento del paquete `@haui-ju/query` (`project/react/packages/query`): QueryClient con reintentos solo en el navegador, `QueryProvider`, `useLockedMutation` y `useQueryFeedback` (F4.17).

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
