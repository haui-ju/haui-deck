# core-usage Specification

## Purpose

Ejemplos de uso del core en `project/usage` y comprobación de los docs de uso (F4.20).

## Requirements

### Requirement: Core de ejemplo en las apps de uso
`project/usage/react` y `project/usage/nextjs` SHALL tener `src/core/config/company/v2/plants/` con `list.get/` y `metrics/create.post/`, una instancia `configApi` que responde un backend simulado y `src/views/plants/` con `index.tsx`, `loading.tsx`, `retrying.tsx`, `error.tsx` y `empty.tsx`.

#### Scenario: Comprobaciones
- **WHEN** se ejecutan `pnpm typecheck`, `pnpm lint` y `pnpm format:check` en cada app
- **THEN** terminan sin errores

### Requirement: Precarga en el servidor sin esperar al backend
`/plants` en `usage/nextjs` SHALL entregar la lista ya cargada cuando el backend responde, y cuando falla (`500`, `401`, `503`, `flaky`) MUST responder de inmediato con la fase `loading`, sin reintentar en el servidor.

#### Scenario: Backend correcto
- **WHEN** `SCENARIO=ok` y se pide `/plants`
- **THEN** el HTML contiene `Planta Norte`

#### Scenario: Lista vacía
- **WHEN** `SCENARIO=empty`
- **THEN** el HTML contiene `Sin plantas`

#### Scenario: Backend caído
- **WHEN** `SCENARIO=503`
- **THEN** el HTML contiene `Cargando…` y la respuesta tarda menos de 5 segundos

### Requirement: Docs de uso vigentes
`tests/docs/usage.test.mjs` SHALL fallar si un doc de `docs/usage/` tiene un bloque de código sin cerrar, un enlace relativo roto, una ruta `core/<recurso>/…` sin carpeta de servicio o una fila «Abierto» en `core.usage.md`.

#### Scenario: Ruta sin servicio
- **WHEN** `core.usage.md` contiene `core/company/v2/plants`
- **THEN** el test falla
