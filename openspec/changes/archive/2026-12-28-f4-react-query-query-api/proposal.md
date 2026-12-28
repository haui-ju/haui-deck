## Why

`@tanstack/react-query` 5.108 marca `prefetchQuery`, `fetchQuery` y `ensureQueryData` como deprecados a favor de `queryClient.query(options)`; el estándar no decía qué usar y los ejemplos usaban el método deprecado.

## What Changes

- `@tanstack/react-query` pasa a 5.109.0 (exacta) en `@haui-ju/query` y en `usage/react` y `usage/nextjs`.
- La precarga en el servidor usa `queryClient.query(options).catch(noop)` en `usage/nextjs/src/app/plants/page.tsx` y en los `@example` de los `options.ts`, `getQueryClient` y `core.usage.md`.
- La regla `state-and-data.md` fija el patrón y prohíbe los métodos deprecados; la plantilla `options` de `endpoint core` lleva su JSDoc con el uso recomendado.

## Capabilities

### Modified Capabilities
- `query-package`: versión de TanStack y ejemplo de precarga

## Impact

`project/libs/packages/query`, `project/usage/{react,nextjs}`, `suit/front/deck-front-rules/assets/rules/state-and-data.md`, `suit/front/deck-front-endpoint/references/templates.md`, `docs/usage/core.usage.md`, ROADMAP F4.40. Fuera de alcance: cambiar el comportamiento de `createQueryClient`.
