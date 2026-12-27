## Context

El diseño completo está en `docs/usage/core.usage.md` §4. Este change convierte el prototipo verificado en paquete.

## Decisions

- **Un paquete, una entrada (`.`).** Alternativa: subpaths por interceptor. Se descartó: el árbol se sacude (`sideEffects: false`) y un solo import es más simple.
- **`axios` como peer dependency** exacta: el proyecto ya lo instala y las instancias comparten tipos.
- **Reintentos fuera de axios por defecto.** Alternativa: `createRetry` en la lista de `configApi`. Se descartó: React Query conoce `failureCount` y la UI muestra el progreso (decidido por el usuario, 2026-12-27).
- **`isRetryable` público**: la política de React Query lo reutiliza.
- **Estructura plana en `src/`** (un símbolo por archivo, `export default`, barrel por nombre), igual que el prototipo.

## Risks

- `PaginationParams` reemplaza al nombre `PaginationInput` del prototipo: nadie lo usa aún fuera de `temp/`.
