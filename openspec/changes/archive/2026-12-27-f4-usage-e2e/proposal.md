## Why

F4.25: `f4-core-usage` dejó a `usage/nextjs` con un backend simulado por adaptador y una spec que lo describe (`SCENARIO`, `?scenario=`). Después se reemplazó por una API real de la app y se agregó Playwright; la spec quedó desfasada y ese trabajo no tiene change.

## What Changes

- `usage/nextjs`: API real `src/app/api/config/v2/company/[companyId]/plants` (GET y `metricts` POST) con lógica en `src/lib/backend.ts`, panel `GET /api/control?scenario=…&delay=…&retryAfter=…` y escenarios de error, latencia, `Retry-After`, timeout, `flaky` y sesión; `configApi` habla con ella (timeout 3 s); botón `CreateMetric` que prueba `useLockedMutation`.
- `project/usage/e2e`: Playwright (`@playwright/test` 1.66.1) con 56 casos sobre `usage/react` y `usage/nextjs`; `HEADED=1` abre el navegador.
- La spec `core-usage` pasa a describir el backend de pruebas y reemplaza el requisito de precarga que citaba `SCENARIO`.

## Capabilities

### Modified Capabilities
- `core-usage`: backend de pruebas y e2e de las apps de uso

## Impact

`project/usage/nextjs`, `project/usage/e2e`, `openspec/specs/core-usage`, `docs/ROADMAP.md` (F4.25).

## Out of scope

- Incluir `usage/e2e` en el `pnpm test` de la raíz (tarda ~3 min y necesita navegador).
- Probar las skills contra un backend real.
- Cambiar `usage/react`, que conserva su adaptador simulado con `?scenario=`.
