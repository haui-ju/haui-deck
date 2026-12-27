# usage/nextjs

Ejemplo de uso de `@haui-ju/i18n` en Next.js (App Router), enlazado con `link:`. Valida las entradas `/next` y `/next/client`.

| Comando | Qué hace |
| --- | --- |
| `pnpm -C ../../react install && pnpm -C ../../react build` | Compila `@haui-ju/i18n` (una vez, o con cada cambio) |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la app en el puerto 5198 |
| `pnpm build` y `pnpm start` | Build de producción y servidor |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Tipos, oxlint y prettier |

- `src/lib/fakeBackend.ts` simula el backend con la cookie `backend-locale`: `resolve` la lee (`getMe`) y el server action `saveLocale` la escribe (`patchMe`). La cookie `locale` es la caché local.
- `next.config.ts` ajusta Turbopack por el `link:`: `root` abarca `project/` (si no, no sigue el enlace) y el alias de `react` evita dos copias. Con el paquete instalado desde el registro no hace falta.


## `/plants` (core con precarga)

`src/app/plants/page.tsx` precarga `plantsOptions(1)` en el servidor y entrega los datos con `HydrationBoundary`; `src/views/plants/` los consume con `useQueryFeedback`. El backend simulado (`src/lib/fakeApi.ts`) elige el escenario del servidor con la variable `SCENARIO` (`ok`, `empty`, `500`, `401`, `503`, `flaky`) y el del navegador con `?scenario=`. Si el backend falla, el servidor **no reintenta**: la página responde al instante con «Cargando…» y el navegador reintenta hasta 5 veces. `next.config.ts` apunta `@tanstack/react-query` a la copia de la app porque el paquete va enlazado.
