# api-package Specification

## Purpose

Comportamiento del paquete `@haui-ju/api` (`project/libs/packages/api`): instancias de axios por servicio, errores normalizados y paginación (F4.16).

## Requirements

### Requirement: Fábrica de instancias
`axiosFactory` SHALL crear una instancia de axios por servicio con `baseURL` obligatorio y aplicar sus interceptores en el orden dado; MUST lanzar `MissingBaseURLError` si falta `baseURL`.

#### Scenario: Sin baseURL
- **WHEN** se llama `axiosFactory({})`
- **THEN** lanza `MissingBaseURLError`

### Requirement: Errores normalizados
Toda respuesta con error SHALL llegar como `ApiError` con `status`, `body` y `retryAfter` (milisegundos, leído de `Retry-After`) cuando exista.

#### Scenario: 429 con Retry-After
- **WHEN** el servidor responde 429 con `Retry-After: 2`
- **THEN** el error es un `ApiError` con `retryAfter` igual a 2000

### Requirement: Qué errores se reintentan
`isRetryable(error)` SHALL devolver `true` solo para errores de red, timeout y los estados 429, 502, 503 y 504, y `false` para 4xx, 500 y cancelaciones.

#### Scenario: 500 no se reintenta
- **WHEN** el error es un `ApiError` con `status` 500
- **THEN** `isRetryable` devuelve `false`

### Requirement: Paginación
`buildPagination({ page, pageSize, totalItems })` SHALL devolver `PaginationMeta` con `totalPages`, `hasNextPage` y `hasPrevPage`.

#### Scenario: Total no múltiplo
- **WHEN** `totalItems` es 25 y `pageSize` es 10
- **THEN** `totalPages` es 3

### Requirement: Estructura según la arquitectura base
El paquete `@haui-ju/api` SHALL organizar `src/` con una lib por carpeta (`lib/<nombre>/index.ts`), los interceptores en `interceptors/` con su barrel, los tipos como `*.type.ts` junto a su lib, un `__test__/` por carpeta y `src/index.ts` como API pública sin lógica; los nombres exportados y `exports` del `package.json` SHALL no cambiar.

#### Scenario: Sin archivos sueltos
- **WHEN** se lista `src/` del paquete
- **THEN** solo hay `index.ts` y las carpetas `lib/`, `interceptors/` y `__test__/`

#### Scenario: Pruebas por carpeta
- **WHEN** se ejecuta `pnpm test` en el paquete
- **THEN** las 15 pruebas corren desde `__test__/` de su lib o de `interceptors/`
