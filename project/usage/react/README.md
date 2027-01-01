# usage/react

Ejemplo de uso de las librerías de `project/libs` (`@haui-ju/i18n`, `@haui-ju/api` y `@haui-ju/query`, enlazadas con `link:`).

| Comando | Qué hace |
| --- | --- |
| `pnpm -C ../../react install && pnpm -C ../../react build` | Compila los paquetes (una vez, o con cada cambio) |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la app en el puerto 5199 |
| `pnpm typecheck` | Revisa los tipos |
| `pnpm lint` | Corre oxlint |
| `pnpm format:check` | Revisa el formato con prettier |

Todos los tiempos de `src/i18n/config.ts` van en **milisegundos**: `resolveTimeout`, `loadTimeout` y el `maxAge` de la cookie de `persist` (por defecto un año, `31_536_000_000`); el paquete lo convierte a segundos al escribir `max-age`.

`@haui-ju/i18n` está enlazado con `link:`, así que el paquete y la app verían dos copias de React; `vite.config.ts` las deduplica (`resolve.dedupe`). Con el paquete instalado desde el registro no hace falta.


## Vista de plantas (core)

`src/core/config/company/v2/plants/` es el core de un endpoint simulado (`src/lib/fakeApi.ts`, sin red) y `src/views/plants/` lo consume con `useQueryFeedback`, un archivo por fase. Se elige el escenario con la URL: `?scenario=ok|empty|slow|flaky|503|500|404|401`. `flaky` falla dos veces con 503 y acierta a la tercera (se ve «Reintentando»). Como el paquete va enlazado, `@tanstack/react-query` también se deduplica en `vite.config.ts`.
