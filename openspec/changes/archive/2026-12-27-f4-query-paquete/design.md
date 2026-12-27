## Context

Diseño en `docs/usage/core.usage.md` §5. Decisiones tomadas por el usuario el 2026-12-27.

## Decisions

- **Reintentos en React Query, no en axios.** Alternativa: `createRetry` de axios. Se descartó: `failureCount` permite mostrar «reintentando 2/5».
- **`retry: false` en el servidor** (`isServer`). Alternativa: reintentar igual. Se descartó: una página no debe esperar ~15 s antes de responder.
- **Mutaciones sin reintento** (`retry: false`): un POST repetido puede duplicar efectos.
- **`retryDelay`**: `ApiError.retryAfter` si existe; si no 500/1000/2000/4000/8000 ms (tope 10 s); sin reintento si `Retry-After` supera 30 s.
- **`useQueryFeedback` como unión discriminada, un miembro por fase**: los `if` secuenciales estrechan `data` sin aserciones.
- **Tres entradas** para que el servidor no importe React ni el cliente importe `cache` de React.

## Risks

- `QueryProvider` lleva `'use client'` por banner de `tsdown`; si cambia el bundler, hay que conservarlo.
