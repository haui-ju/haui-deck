# usage/nextjs

Ejemplo de uso de `@haui-ju/i18n` en Next.js (App Router), enlazado con `link:`. Valida las entradas `/next` y `/next/client`.

| Comando | Qué hace |
| --- | --- |
| `pnpm -C ../../react install && pnpm -C ../../react build` | Compila `@haui-ju/i18n` (una vez, o con cada cambio) |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la app en el puerto 5198 |
| `pnpm build` y `pnpm start` | Build de producción y servidor |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Tipos, oxlint y prettier |

- `src/lib/fakeBackend.ts` simula el backend con la cookie `backend-locale`: `resolve` la lee (`getMe`) y el server action `saveLocale` la escribe (`patchMe`). La cookie `locale` es la caché local. `persist.storage.maxAge` va en **milisegundos** (sin indicarlo dura 7 días, `604_800_000`); `dev: true` va a mano porque la app corre en http (con `sameSite: 'none'` escribe la cookie `SameSite=Lax` sin `Secure`); la cookie de `fakeBackend.ts` usa `cookies().set` de Next, que pide **segundos** (`maxAge: 31536000`, un año).
- `next.config.ts` ajusta Turbopack por el `link:`: `root` abarca `project/` (si no, no sigue el enlace) y el alias de `react` evita dos copias. Con el paquete instalado desde el registro no hace falta.


## `/plants` (core con precarga) y su backend de pruebas

`src/app/plants/page.tsx` precarga `plantsOptions(1)` en el servidor y entrega los datos con `HydrationBoundary`; `src/views/plants/` los consume con `useQueryFeedback` y `CreateMetric` prueba la mutación bloqueada. La instancia `configApi` habla con una API real de esta misma app (`src/app/api/config/…`, lógica en `src/lib/backend.ts`) con timeout de 3 s.

El escenario se elige con `GET /api/control?scenario=<nombre>[&delay=ms][&retryAfter=s]` (reinicia los contadores; sin parámetros solo lee `hits`, `aborted` y las últimas cabeceras). Escenarios: `ok`, `empty`, `slow` (1.5 s), `hang` (8 s, supera el timeout), `flaky` (503 dos veces), `auth` (401 hasta renovar el token), `expired` (401 siempre), `badjson`, `429`, `429-long` (Retry-After 60) y los estados 400, 403, 404, 409, 422, 500, 502, 503 y 504.

El servidor no reintenta (una página no espera ~15 s): responde con «Cargando…» y el navegador reintenta hasta 5 veces. `next.config.ts` apunta `@tanstack/react-query` a la copia de la app porque el paquete va enlazado.

### Probar `GET`, `POST`, `PUT` y `DELETE` desde `/plants`

El backend guarda las plantas en memoria (empiezan en dos; `/api/control?scenario=ok` las reinicia): `GET` y `POST` en `/api/config/v2/company/{companyId}/plants`, `PUT` y `DELETE` en `…/plants/{plantId}` (404 si no existe) y `POST …/plants/metricts`.

En la página `/plants`:

- **Enlaces de empresa** (`/plants?companyId=N`): el servidor precarga esa empresa con `queryClient.query(...).catch(noop)`. Un `companyId` igual a un código HTTP (400, 403, 404, 409, 422, 500, 502, 503, 504) hace que el backend falle con ese código, sea cual sea el escenario: el servidor no rompe y el navegador vuelve a pedir los datos.
- **Escenarios**: los botones cambian el escenario (Server Action `src/lib/setScenario.ts`) y vuelven a pedir la lista; reinician también las plantas.
- **Por planta**: «Cambiar estado» (`PUT`) y «Eliminar» (`DELETE`). Abajo: «Crear planta» (`POST`) y «Crear métrica» (`POST`). Cada botón muestra «Enviando…», «Hecho» o el código con el que falló.

