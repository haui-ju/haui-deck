# core: consumo de APIs en React (Vite) y en Next.js

Diseño del consumo de APIs. El código de abajo está escrito y verificado (TypeScript 7.1.2, oxlint y tests): `@haui-ju/api` y `@haui-ju/query` son paquetes de `project/libs/packages/` y el `core/` de ejemplo vive en `project/usage/react` y `project/usage/nextjs` (`src/core/config/company/v2/plants/`, con un backend simulado). Primero el código y las carpetas; el texto solo donde hace falta. Lo decidido y lo pendiente está en la tabla de la sección 12.

Este doc cubre el `core/` y las libs. El contrato de cada endpoint y las skills que lo generan están en [`endpoint.usage.md`](endpoint.usage.md); la organización de una vista por fase (`loading`, `retrying`, `error`, `empty`), en [`components.usage.md`](components.usage.md).

Lo que ya existe: la regla `core.md`, `state-and-data.md`, las skills `deck-front-endpoint {init,doc,core}` y los paquetes `@haui-ju/api` y `@haui-ju/query`. Este doc es el diseño de referencia.

## 1. Todo el camino en un vistazo

```
docs/endpoints/config/v2/company/{companyId}/plants/plants.get.md   contrato (lo genera /deck-front-endpoint doc)
.haui-deck/config.yaml                                       core: dónde vive el core · services: spec de cada servicio (lo escribe /deck-front-endpoint init)

src/
  main.tsx                                   QueryProvider
  queryClient.ts                             createQueryClient({ onError })
  core/                                      espejo del backend (lo genera /deck-front-endpoint core)
    instances/                               una instancia de axios por servicio (la escribe el proyecto)
      session.ts                             createAuth: una sola para toda la app
      configApi.ts  authApi.ts  index.ts
    config/                                  el servicio (alias de services:)
      company/v2/plants/                     /v2/company/{companyId}/plants
        queries.yml                          traza: endpoint → vistas que lo usan (generado)
        shared/keys.ts                       keys del recurso (privadas del core)
        index.ts                             API pública: hooks, options, invalidate, tipos y diccionarios
        list.get/                            un endpoint (ver sección 2)
          dictionary.ts  input.type.ts  input.mapper.ts  output.type.ts
          service.ts  options.ts  query.ts  invalidate.ts
          __test__/input.mapper.test.ts
        metrics/                             nivel del path
          index.ts  queries.yml
          create.post/                       POST …/plants/metricts
  views/
    plants/
      index.tsx                                usa useQueryFeedback y elige la fase (nunca llama al service)
      loading.tsx  retrying.tsx  error.tsx  empty.tsx    una por fase (components.usage.md)
      dictionary.tsx                           (opcional) iconos y etiquetas de los enums
      DOMAIN.md                                (opcional) negocio y decisiones de la vista
      components/PlantsList/index.tsx
```

| Capa | Hace | No hace |
| --- | --- | --- |
| Instancia (`axiosFactory`) | HTTP: URL, interceptores, errores como `ApiError`, `signal` | Conocer endpoints, mapear, cachear |
| Mappers | Traducir entre el formato del backend y el del front, en los dos sentidos | Llamar a nada |
| Service | Un endpoint: mapea lo que se envía, llama, mapea lo que llega | Hooks, stores, UI |
| `options` / `query` / `mutation` / `invalidate` | Cache, estados, invalidación | Mapear |
| Vista | Pintar y decidir ante un error | Llamar a una instancia o a un service |

## 2. Un recurso completo (`core/config/company/v2/plants/`)

### Las carpetas

El `core/` es espejo del path, con el **servicio** como primera carpeta (el alias de `services:` en `config.yaml`, el mismo de `docs/endpoints/<servicio>/`). Dentro: **una carpeta por palabra**, sin la versión ni los parámetros. La raíz es el primer segmento, la versión va justo después y, dentro de la última palabra, va el endpoint: `<acción>.<método>`. Dos backends con la misma ruta no chocan: cada uno vive en su carpeta (`core/config/users/v1/` y `core/datamgt/users/v1/`). No hay lista de verbos: `activate` o `search` son carpetas como `plants`.

```
GET  /v2/company/{companyId}/plants             → core/config/company/v2/plants/list.get/
GET  /v2/company/{companyId}/plants/{plantId}   → core/config/company/v2/plants/detail.get/
POST /v1/users/{id}/activate                    → core/config/users/v1/activate/create.post/
```

- **Endpoint o nivel del path:** un nombre que termina en `.método` (`list.get`, `create.post`) es un **endpoint**; uno sin método (`metrics`, `activate`) es un **nivel** del path. Los métodos son una lista cerrada (`get`, `post`, `put`, `patch`, `delete`). Un endpoint y un nivel conviven en la misma carpeta (`activate/create.post/` y `activate/history/list.get/`): nada se renombra cuando aparece algo debajo.
- **La acción** sale del método, de cómo termina el path y, en un GET, del `content-type` de la respuesta. Esta tabla es la lista completa de nombres:

| Acción | Método | Cuándo | `content-type` | El service devuelve | `responseType` | Hook |
| --- | --- | --- | --- | --- | --- | --- |
| `list` | GET | sin `{id}` al final; arreglo (también dentro de una envoltura con `data`, `items`, `results` o `rows`) | `application/json` | `T[]` o `Paginated<T>` | `json` | query |
| `single` | GET | sin `{id}` al final; objeto | `application/json` | `T` | `json` | query |
| `detail` | GET | con `{id}` al final | `application/json` | `T` | `json` | query |
| `create` | POST | siempre, aunque devuelva un archivo | cualquiera | `T`, o `void` si es 204 | el de la respuesta | mutation |
| `update` | PUT, PATCH | siempre | cualquiera | `T` o `void` | el de la respuesta | mutation |
| `remove` | DELETE | siempre | cualquiera | `void` o `T` | el de la respuesta | mutation |
| `exists` | HEAD | siempre (propuesto: casi no se usa) | — | `void` | `json` | query |
| `file` | GET | una descarga | `application/pdf`, `image/*`, `application/vnd.openxmlformats-officedocument.*`, `application/vnd.ms-excel`, `text/csv`, `application/zip`, `application/octet-stream` | `Blob` | `blob` | mutation (bajo demanda, sin cache) |
| `arrow` | GET | datos en Apache Arrow | `application/vnd.apache.arrow.*` | `ArrayBuffer` | `arraybuffer` | query |
| `parquet` | GET | datos en Parquet | `application/vnd.apache.parquet`, `application/x-parquet` | `ArrayBuffer` | `arraybuffer` | query |
| `gzip` | GET | datos comprimidos | `application/gzip`, `application/x-gzip` | `ArrayBuffer` | `arraybuffer` | query |
| `ndjson` | GET | JSON por líneas | `application/x-ndjson`, `application/jsonl` | `string` (las líneas) | `text` | query |
| `text` | GET | texto plano | `text/plain` | `string` | `text` | query |
| `html` | GET | HTML | `text/html` | `string` | `text` | query |
| `xml` | GET | XML | `application/xml`, `text/xml` | `string` | `text` | query |
| `stream` | GET | eventos del servidor | `text/event-stream` | no se genera: la skill avisa, no es una petición normal | — | — |

  - **OPTIONS** no se genera (es la pregunta previa de CORS).
  - **Un formato nuevo** no necesita decisión: se usa su nombre (`msgpack`, `protobuf`…) y se agrega a esta tabla.
  - **Varios formatos en una misma ruta** dan una carpeta por formato (`export/file.get/` y `export/arrow.get/`).
  - **Nombres derivados de un choque** (ver más abajo): `<acción>-by-<param>` (`list-by-plant`, `detail-by-diamond`) y `<acción>-many` para lo masivo (`remove-many`, `update-many`).

- **Normalización:** cada palabra pasa a kebab-case (`plant_metrics` y `plantMetrics` → `plant-metrics`); la versión es `v1`, `v1.2` o una fecha (`2024-01-01`), y sin versión la carpeta es `unversioned`; un prefijo global (`/api/v1/users`) no es carpeta, pero queda en el path literal del service; la barra final se ignora; un carácter raro (`.pdf`, `:activate`, `$count`) se convierte a kebab-case.
- **Nombres de código:** hook, service y tipos son mecánicos: `use` + acción + último segmento, en plural para `list` y en singular para el resto (`useGetPlants`, `useGetPlant`, `useCreateMetric`, `useCreateActivate`). No se preguntan: renombrar un identificador no mueve carpetas.
- **`shared/`** va en la carpeta padre directa de los endpoints que lo usan, igual que `queries.yml` (`plants/shared/` para `list.get`; `plants/metrics/shared/` solo si `create.post` lo necesita): las keys y lo que usen dos o más endpoints hermanos. Nunca sube más de un nivel: si `metrics/` necesita algo de `plants/`, lo importa por el `index` de `plants`. Lo que usa un solo endpoint vive en su carpeta.
- **Archivos con nombre fijo** en cada endpoint: la carpeta ya dice cuál es, así que no se repite. Es una excepción a "el archivo se llama como su símbolo" (`code-quality.md`).

#### Ejemplos (la skill los genera solos)

| Endpoint (del servicio `config`) | `core/config/` |
| --- | --- |
| `GET /v1/users` (arreglo) | `users/v1/list.get/` |
| `POST /v1/users` | `users/v1/create.post/` |
| `GET /v1/users/{id}` | `users/v1/detail.get/` |
| `PUT /v1/users/{id}` | `users/v1/update.put/` |
| `PATCH /v1/users/{id}` | `users/v1/update.patch/` |
| `DELETE /v1/users/{id}` | `users/v1/remove.delete/` |
| `GET /v2/company/{companyId}/plants/{plantId}/lines/{lineId}/machines` | `company/v2/plants/lines/machines/list.get/` |
| `PUT /v2/company/{companyId}/plants/{plantId}/lines/{lineId}/machines/{machineId}` | `company/v2/plants/lines/machines/update.put/` |
| `GET /v2/company/{companyId}/plants/{plantId}/lines/{lineId}/machines/{machineId}/sensors/{sensorId}/readings` | `company/v2/plants/lines/machines/sensors/readings/list.get/` |
| `POST /v2/company/{companyId}/plants/{plantId}/lines/{lineId}/activate` | `company/v2/plants/lines/activate/create.post/` |
| `GET /v1/orgs/{orgId}/teams/{teamId}/members/{memberId}` | `orgs/v1/teams/members/detail.get/` |
| `POST /v1/users/{id}/activate` | `users/v1/activate/create.post/` |
| `GET /v1/users/{id}/activate/history` | `users/v1/activate/history/list.get/` |
| `POST /v1/users/search` | `users/v1/search/create.post/` |
| `PUT /v1/users/{id}/avatar` | `users/v1/avatar/update.put/` |
| `GET /v1/users/{id}/permissions` | `users/v1/permissions/list.get/` |
| `GET /v2/company/{companyId}/subjects/{id}/diamond` (objeto) | `company/v2/subjects/diamond/single.get/` |
| `POST /v2/company/{companyId}/subjects/{id}/diamond` | `company/v2/subjects/diamond/create.post/` |
| `GET /v2/company/{companyId}/subjects/{id}/diamond/{diamond_id}` | `company/v2/subjects/diamond/detail.get/` |
| `PUT /v2/company/{companyId}/subjects/{id}/diamond/{diamond_id}` | `company/v2/subjects/diamond/update.put/` |
| `DELETE /v2/company/{companyId}/subjects/{id}/diamond/{diamond_id}` | `company/v2/subjects/diamond/remove.delete/` |
| `POST /v2/company/{companyId}/subjects/{id}/diamond/{diamond_id}/approve` | `company/v2/subjects/diamond/approve/create.post/` |
| `GET /v1/reports/export` (pdf, xlsx, csv, binario) | `reports/v1/export/file.get/` |
| `GET /v1/reports/export` (Apache Arrow) | `reports/v1/export/arrow.get/` |
| `GET /v1/reports/export` (gzip) | `reports/v1/export/gzip.get/` |
| `GET /v1/reports/{id}/pdf` | `reports/v1/pdf/file.get/` |
| `POST /v1/reports/generate` (devuelve un archivo) | `reports/v1/generate/create.post/` (en un POST la acción sigue siendo `create`) |
| `GET /v1/me` (objeto) | `me/v1/single.get/` |
| `GET /v1/me/permissions` | `me/v1/permissions/list.get/` |
| `GET /health` (sin versión) | `health/unversioned/single.get/` |
| `GET /api/v1/users` (prefijo global) | `users/v1/list.get/` |
| `GET /v1/users` y `GET /v2/users` | `users/v1/list.get/` y `users/v2/list.get/` |
| `GET /v1/plant_metrics/{id}` y `GET /v1/plantMetrics/{id}` | `plant-metrics/v1/detail.get/` |

#### Choques: la skill pregunta

Quitar los `{params}` puede dejar dos endpoints en la misma carpeta. En ese caso la skill **se detiene, muestra el choque, propone un nombre y pregunta**; nunca sobrescribe. El nombre propuesto sale del param que se quitó (`plantId` → `plant`, `diamond_id` → `diamond`, y `Id` o `_id` finales se omiten).

| Endpoint A | Endpoint B | Caen en | Propuesta |
| --- | --- | --- | --- |
| `GET …/plants/{plantId}/metrics` | `GET …/plants/metrics` | `plants/metrics/list.get/` | `list-by-plant.get/` para el que lleva el param |
| `POST …/diamond` | `POST …/diamond/{diamond_id}` | `diamond/create.post/` | pregunta, con el `operationId` como pista |
| `DELETE /v1/users` (masivo) | `DELETE /v1/users/{id}` | `users/v1/remove.delete/` | `remove-many.delete/` para el masivo |
| `PATCH /v1/users` (masivo) | `PATCH /v1/users/{id}` | `users/v1/update.patch/` | `update-many.patch/` para el masivo |
| `GET /v1/{tenant}/users` | `GET /v1/users` | `users/v1/list.get/` | `list-by-tenant.get/` |

Al regenerar un endpoint que ya existe, la skill lo reconoce por el `endpoint:` y el `service:` del `queries.yml` y reusa su carpeta sin preguntar.

### Qué entra y qué sale

```
input   lo que ENVÍA el backend (lo que llega)       backend ──input.mapper──▶ front
output  lo que ENVIAMOS al backend (query, body…)    front ──output.mapper──▶ backend
```

| Archivo | Contiene |
| --- | --- |
| `input.type.ts` | `XInput` (formato del backend) y `XInputMapped` (formato del front) |
| `input.mapper.ts` | `mapXInput`: `XInput` → `XInputMapped`. El más importante: el backend puede mandar cualquier cosa y aquí se convierte al estándar del front |
| `output.type.ts` | `XOutput` (formato del front) y `XOutputMapped` (formato del backend) |
| `output.mapper.ts` | `mapXOutput`: `XOutput` → `XOutputMapped` |
| `dictionary.ts` | Los enums del endpoint, con su tabla hacia y desde el backend |
| `service.ts` · `options.ts` · `query.ts` / `mutation.ts` · `invalidate.ts` | Ver abajo |

- `X…` = el tipo **antes del mapper**; `X…Mapped` = el que **sale del mapper**.
- Si no llega o no se envía nada, el tipo se declara igual, vacío (`interface PlantsOutputMapped {}`), y el mapper no existe: no habría nada que traducir.
- Un mapper de output existe si el endpoint envía query, body o cabeceras; un parámetro de path solo no lo necesita.

### `list.get/dictionary.ts`

```ts
const DEFINITIONS = { active: 1, inactive: 2, maintenance: 3 } as const;

export type PlantStatusKnown = keyof typeof DEFINITIONS;
export type PlantStatus = PlantStatusKnown | 'unknown';        // 'unknown' solo existe en el front
export type PlantStatusApi = (typeof DEFINITIONS)[PlantStatusKnown];   // 1 | 2 | 3

export const PLANT_STATUS = { /* clave → clave */ unknown: 'unknown' } as const;
export const PLANT_STATUS_BY_API = /* valor del backend → clave */ as Record<PlantStatusApi, PlantStatusKnown>;
export const PLANT_STATUS_TO_API: Record<PlantStatusKnown, PlantStatusApi> = DEFINITIONS;
```

- En el front solo circula la clave (`'active'`); nunca el `1` ni un texto del backend. Si el backend renombra un valor, cambia una línea.
- El tipo del backend sale del diccionario (`estado: PlantStatusApi`), así los dos se satisfacen: un valor que el diccionario no conoce no compila, y en ejecución cae en `unknown`.
- Los valores salen del `enum` del contrato: por eso el contrato exige el esquema completo.
- Labels, iconos y chips no van aquí: van en el diccionario de la **vista**.
- Cuando dos endpoints lo comparten, pasa a `shared/dictionary.ts`.

### `list.get/input.type.ts` y `input.mapper.ts`

```ts
import type { PlantStatus, PlantStatusApi } from './dictionary';

export interface PlantsInput {
  success: boolean;
  message: string;
  statusCode: number;
  data: Array<{ plantaId: number; nombre: string; ubicacion: string; estado: PlantStatusApi }>;
}

export interface Plant {
  id: number;
  name: string;
  location: string;
  status: PlantStatus;
}

export type PlantsInputMapped = Plant[];
```

```ts
import { PLANT_STATUS, PLANT_STATUS_BY_API } from './dictionary';
import type { PlantsInput, PlantsInputMapped } from './input.type';

/**
 * Traduce lo que envía el backend a la lista de plantas del front: renombra los campos y convierte el `estado` numérico en la clave del diccionario (`unknown` si llega un valor que no conocemos).
 *
 * @param data - `PlantsInput['data']`. Las plantas, con los nombres del backend.
 *
 * @returns `PlantsInputMapped`. Plantas con los nombres del front y su estado como clave.
 *
 * @example
 * mapPlantsInput(raw); // [{ id: 1, name: 'Planta Norte', location: 'Lima', status: 'active' }]
 */
const mapPlantsInput = ({ data }: PlantsInput): PlantsInputMapped =>
  data.map(({ plantaId, nombre, ubicacion, estado }) => ({
    id: plantaId,
    name: nombre,
    location: ubicacion,
    status: PLANT_STATUS_BY_API[estado] ?? PLANT_STATUS.unknown,
  }));

export default mapPlantsInput;
```

De la envoltura del backend (`success`, `message`, `statusCode`) no sale nada: lo único que le importa a la app son los datos.

### `list.get/output.type.ts`

```ts
export interface PlantsOutput {
  companyId: number;
}

export interface PlantsOutputMapped {}
```

`companyId` viaja en el path; no se envía query ni cuerpo, así que no hay `output.mapper.ts`.

### `list.get/service.ts`

```ts
import { configApi } from '@core/instances';
import mapPlantsInput from './input.mapper';
import type { PlantsInput, PlantsInputMapped } from './input.type';
import type { PlantsOutput } from './output.type';

/**
 * Plantas de una empresa.
 *
 * @param companyId - `number`. La empresa.
 * @param signal - `AbortSignal`. Cancela la petición; React Query lo entrega.
 *
 * @returns `Promise<PlantsInputMapped>`. Las plantas ya mapeadas.
 *
 * @example
 * const plants = await getPlants({ companyId: 1 }, signal);
 */
const getPlants = async ({ companyId }: PlantsOutput, signal?: AbortSignal): Promise<PlantsInputMapped> => {
  const { data } = await configApi.get<PlantsInput>(`/v2/company/${companyId}/plants`, { signal });
  return mapPlantsInput(data);
};

export default getPlants;
```

Formato estándar de un service:

- Sin `try/catch`: el interceptor ya lo convierte en `ApiError`.
- Sin `return undefined` si faltan datos: eso lo resuelve la query con `skipToken` o `enabled`.
- Path **literal con versión** (de ahí sale la traza de `endpoint-find`); `use: 'v1'` se omite porque es la versión por defecto de la instancia.
- Los de lectura reciben `signal`; las mutaciones no.
- El service pone el `responseType` que dice la tabla de acciones (`blob`, `arraybuffer`, `text`); un `file` genera `mutation.ts` (descarga bajo demanda, sin cache) y el resto de los formatos, una query normal.
- Devuelve **solo los datos mapeados**, sin la envoltura del backend: `const plant = await getPlant(...)` es la planta. Un detalle devuelve `T`; una lista, `T[]`; una lista paginada, `Paginated<T>` (`{ items, meta }`). Sin hooks ni stores: por eso sirve igual en el servidor de Next.

### `list.get/options.ts`, `query.ts` e `invalidate.ts`

```ts
const fetcher = (companyId: number | undefined) => {
  if (companyId === undefined) return skipToken;
  return ({ signal }: { signal: AbortSignal }) => getPlants({ companyId }, signal);
};

const plantsOptions = (companyId?: number) =>
  queryOptions({ queryKey: PLANTS_KEYS.byCompany(companyId), queryFn: fetcher(companyId) });
```

```ts
const useGetPlants = ({ companyId }: Partial<PlantsOutput>) => useQuery(plantsOptions(companyId));
```

```ts
const invalidatePlants = (queryClient: QueryClient, { companyId }: PlantsOutput) =>
  queryClient.invalidateQueries({ queryKey: PLANTS_KEYS.byCompany(companyId) });
```

- **`queryOptions` de TanStack, directo, sin wrapper nuestro.** Junta key, función y `staleTime`; el hook, el prefetch del servidor y `setQueryData` usan lo mismo, así no se desincronizan.
- **`invalidate.ts` por endpoint de lectura**: invalida exactamente su consulta. Fuera del core nadie importa keys; se llama a la función: `invalidatePlants(queryClient, { companyId: 1 })`. Devuelve una promesa: con `await` (o `return` en `onSuccess`) la mutación queda pendiente hasta que la lista esté al día.
- Sin `companyId` la query no corre (`skipToken`). Las queries se cancelan solas si la vista se desmonta o cambia la key, porque el `signal` llega hasta axios.
- Una query de lista paginada usa `placeholderData: keepPreviousData`: al paginar se ve la página anterior, sin parpadeo.
- Un recurso casi estático declara su cache en `options.ts`: `staleTime: 10 * 60_000`.

### `shared/keys.ts` e `index.ts`

```ts
export const PLANTS_KEYS = {
  all: ['plants'] as const,
  byCompany: (companyId?: number) => [...PLANTS_KEYS.all, 'byCompany', companyId] as const,
};
```

```ts
export { default as useGetPlants } from './list.get/query';
export { default as plantsOptions } from './list.get/options';
export { default as invalidatePlants } from './list.get/invalidate';
export type { Plant } from './list.get/input.type';
export type { PlantsOutput } from './list.get/output.type';
export * from './list.get/dictionary';
export * from './metrics';
```

```ts
// plants/metrics/index.ts
export { default as useCreateMetric } from './create.post/mutation';
export type { CreateMetricOutput } from './create.post/output.type';
```

- **Keys: un objeto plano por recurso**, con `all` siempre y un builder por consulta con su propio nombre (`byCompany`, `detail`…); no hay un helper que obligue a `lists/details`. Un builder puede colgar de otro, y con más de un parámetro se usa un solo objeto de filtros (TanStack lo compara por contenido).
- Las keys son **privadas del core**: el `index.ts` exporta funciones, no keys. Nunca se exportan los services.
- Los enums se exportan desde el `index`, que es la única superficie pública.
- Cada carpeta con endpoints tiene su `index.ts`, como su `queries.yml` y su `shared/`. El del padre re-exporta al del hijo con `export * from './metrics'`, así que `@core/config/company/v2/plants` también da `useCreateMetric`.

### `metrics/create.post/` (POST `…/plants/metricts`)

```ts
// output.type.ts
export interface CreateMetricOutput { companyId: number; plantId: number; name: string }
export interface CreateMetricOutputMapped { plantaId: number; nombre: string }

// output.mapper.ts
const mapCreateMetricOutput = ({ plantId, name }: CreateMetricOutput): CreateMetricOutputMapped => ({
  plantaId: plantId,
  nombre: name,
});

// input.type.ts (no llega nada)
export interface CreateMetricInput {}
export interface CreateMetricInputMapped {}

// service.ts
const createMetric = async (output: CreateMetricOutput): Promise<void> => {
  await configApi.post(`/v2/company/${output.companyId}/plants/metricts`, mapCreateMetricOutput(output));
};
```

```ts
// mutation.ts
import invalidatePlants from '../../list.get/invalidate';

/**
 * Mutación que crea una métrica y refresca las plantas de su empresa.
 *
 * @returns `UseMutationResult`. `mutate` recibe un `CreateMetricOutput`.
 *
 * @example
 * const create = useCreateMetric();
 * create.mutate({ companyId: 1, plantId: 7, name: 'Temperatura' });
 */
const useCreateMetric = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: CreateMetricOutput) => createMetric(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};
```

- `mutationFn: (output: CreateMetricOutput) => createMetric(output)`: TanStack llama a `mutationFn(variables, context)`, así que pasar el service directo choca con su segundo parámetro, y sin la anotación las variables se infieren como `void`.
- Invalidar otro recurso es llamar a su función `invalidateX`, nunca a sus keys. De otro recurso se importa por su `index`; dentro del mismo recurso, directo al `invalidate.ts` del endpoint hermano (`'../../list.get/invalidate'`), porque el `index` del padre re-exporta al del hijo y importarlo desde el hijo haría un ciclo.
- Los mensajes al usuario no van aquí: los pone la vista.
- Un cambio optimista (`onMutate` con `cancelQueries`, `getQueryData`, `setQueryData`; `onError` restaura; `onSettled` invalida) se escribe igual con `useLockedMutation`. Si se necesitan varios cambios a la vez con el mismo hook, se usa `useMutation` directo.

### Una lista paginada (`users/v1/list.get/`): los tipos de la lib

```ts
// output.type.ts  (lo que enviamos)
import type { PaginationParams } from '@haui-ju/api';

export interface UsersOutput extends PaginationParams {}                // page, pageSize, search?, order?, field?
export interface UsersOutputMapped { skip: number; take: number; q?: string; sort?: string }
```

```ts
// input.type.ts  (lo que envía el backend)
import type { Paginated } from '@haui-ju/api';

export interface UsersInput { items: Array<{ id: number; nombre: string; correo: string }>; total: number }
export interface User { id: number; name: string; email: string }
export interface UsersInputMapped extends Paginated<User> {}            // items + meta
```

```ts
const mapUsersOutput = ({ page, pageSize, search, order, field }: UsersOutput): UsersOutputMapped => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
  q: search,
  sort: buildSort(field, order),                                        // '-name' si es descendente
});

const mapUsersInput = ({ items, total }: UsersInput, { page, pageSize }: UsersOutput): UsersInputMapped => ({
  items: items.map(({ id, nombre, correo }): User => ({ id, name: nombre, email: correo })),
  meta: buildPagination({ page, pageSize, totalItems: total }),         // el backend solo manda el total
});
```

```ts
export const USERS_KEYS = {
  all: ['users'] as const,
  lists: () => [...USERS_KEYS.all, 'list'] as const,                    // prefijo: todas las páginas y filtros
  list: (output: UsersOutput) => [...USERS_KEYS.lists(), output] as const,
};
// invalidateUsers(queryClient) invalida USERS_KEYS.lists()
```

Todo endpoint declara su `Output`, aunque quede vacío (`interface UsersOutput extends PaginationParams {}`).

### JSDoc en `core/`

Regla de `code-quality.md`: `@param` si recibe entrada, `@returns` si devuelve algo, `@example` siempre. Un parámetro desestructurado lleva un `@param` por campo, directo y en el orden de la firma; sin desestructurar, uno solo. Nunca sobre `interface` ni `type`.

## 3. Cómo lo usa una vista

```tsx
// views/plants/index.tsx
import { PLANT_STATUS, useGetPlants } from '@core/config/company/v2/plants';
import { useCreateMetric } from '@core/config/company/v2/plants/metrics';
import { useQueryFeedback } from '@haui-ju/query/react';
import PlantsEmpty from './empty';
import PlantsError from './error';
import PlantsLoading from './loading';
import PlantsRetrying from './retrying';

const PlantsView: FC<Props> = ({ companyId }) => {
  const feedback = useQueryFeedback(useGetPlants({ companyId }));
  const createMetric = useCreateMetric();

  if (feedback.phase === 'loading') return <PlantsLoading />;
  if (feedback.phase === 'retrying') return <PlantsRetrying attempt={feedback.attempt} maxAttempts={feedback.maxAttempts} />;
  if (feedback.phase === 'error') return <PlantsError onRetry={feedback.retry} />;
  if (feedback.phase === 'empty') return <PlantsEmpty />;
  return (
    <List
      rows={feedback.data.filter(plant => plant.status !== PLANT_STATUS.inactive)}
      onAddMetric={body => createMetric.mutate({ companyId, ...body })}
    />
  );
};

export default PlantsView;
```

- `feedback.data` es directamente el `Plant[]`, sin envoltura, y no es `undefined` una vez descartadas las demás fases (`useQueryFeedback`, sección 5).
- Cada vista decide cómo pinta cada fase (no hay un manejador global que pinte errores de queries; `onError` de `createQueryClient` es para reportarlos). Cada fase es su propio archivo (`loading.tsx`, `retrying.tsx`, `error.tsx`, `empty.tsx`); el estándar de esos componentes se declara en `components.usage.md`.
- El doble clic lo cubre `useLockedMutation`: no hace falta el `useRef` de la vista.
- `feedback.error` ya es un `ApiError` (`status`, `body`, `requestId`): un 422 trae en `body` los campos con error para el formulario.
- Se compara con `PLANT_STATUS.inactive`, nunca con `=== 2`; el label y el icono salen del diccionario de la vista.
- Si varios hijos usan los datos, un hook `useXView` los pasa al store (regla ya existente).

### El diccionario de la vista (opcional)

El `dictionary.ts` del core es el vocabulario del backend: valores y traducción hacia y desde él, sin nada de UI. Lo que es de la pantalla (icono, color, etiqueta) va en un diccionario de la vista, que se construye **sobre** el del core:

```tsx
// views/plants/dictionary.tsx
import { PLANT_STATUS, type PlantStatus } from '@core/config/company/v2/plants';

export const PLANT_STATUS_VIEW = {
  [PLANT_STATUS.active]:      { icon: CheckIcon,  i18nLabel: 'plants.status.active',      tone: 'success' },
  [PLANT_STATUS.inactive]:    { icon: PauseIcon,  i18nLabel: 'plants.status.inactive',    tone: 'neutral' },
  [PLANT_STATUS.maintenance]: { icon: WrenchIcon, i18nLabel: 'plants.status.maintenance', tone: 'warning' },
  [PLANT_STATUS.unknown]:     { icon: HelpIcon,   i18nLabel: 'plants.status.unknown',     tone: 'neutral' },
} satisfies Record<PlantStatus, StatusView>;

// uso: t(PLANT_STATUS_VIEW[plant.status].i18nLabel)
```

- La clave es el valor del front (`PLANT_STATUS`), nunca el del backend: el `1|2|3` ya quedó traducido en el core.
- `satisfies Record<PlantStatus, …>`: si el core agrega un valor y la vista no lo cubre, no compila.
- La dirección es una sola: la vista importa del core; el core no sabe que existe la vista.
- Es **opcional**: si la vista solo necesita el valor, usa `PLANT_STATUS` directo. Se crea cuando hay algo de UI que colgarle.
- Todo campo traducible lleva el prefijo `i18n` (`i18nLabel`, `i18nDescription`…) y su valor es una clave que se pasa por `t()`; lo que no lleva prefijo es dato de UI (`icon`, `tone`).
- **Solo un `dictionary` por página o vista**, junto a ella (`views/plants/dictionary.tsx`): todos los mapeos de esa vista (`PLANT_STATUS_VIEW`, `PLANT_TYPE_VIEW`…) viven en ese único archivo. Si dos vistas comparten un mapeo, sube al `dictionary` de la vista que las contiene. Es `.tsx` solo si lleva JSX.
- Lo genera una skill de la familia de vistas (`deck-front-view-dictionary`), no una del core.

## 4. La lib `@haui-ju/api` (axios)

Vive en `project/libs`. Una función crea el cliente de un servicio; los interceptores se enchufan en el orden que se escriben.

`core/instances/configApi.ts`

```ts
import {
  apiLogger, axiosFactory, createRequestId, ngrokSkipBrowserWarning,
} from '@haui-ju/api';
import auth from './session';

/**
 * Cliente del servicio de configuración, con sesión, renovación de token y registro en desarrollo.
 *
 * @example
 * const { data } = await configApi.get<PlantsInput>('/v2/company/1/plants', { signal });
 */
const configApi = axiosFactory(ENDPOINT_CONFIG, {
  interceptors: [
    ngrokSkipBrowserWarning,
    createRequestId(),
    auth.bearer,
    auth.refresher,
    apiLogger({ label: 'CONFIG', enabled: isDevelopment }),
  ],
});

export default configApi;
```

`core/instances/authApi.ts`

```ts
import { axiosFactory } from '@haui-ju/api';
import auth from './session';

/**
 * Cliente del servicio de autenticación, con dos versiones; la primera (`v1`) es la de por defecto.
 *
 * @example
 * await authApi.post('/login', body); // v1
 * await authApi.post('/login', body, { use: 'v2' });
 */
const authApi = axiosFactory(
  { v1: ENDPOINT_AUTH, v2: ENDPOINT_AUTH_V2 },
  { interceptors: [auth.bearer, auth.refresher] }
);

export default authApi;
```

`core/instances/index.ts`

```ts
export { default as authApi } from './authApi';
export { default as configApi } from './configApi';
```

Un archivo por instancia, cada una con su `export default`; el `index.ts` las re-exporta por nombre y los services importan `{ configApi } from '../../../instances'`.

- Con un objeto de versiones, la primera es la de por defecto; `authApi.post('/login', body, { use: 'v2' })` elige otra, y una clave que no existe no compila.
- Un solo cliente de axios por versión, creado la primera vez que se usa. La URL vacía (variable de entorno sin definir) rechaza cada petición con `MissingBaseURLError`.
- Los interceptores de petición corren **en el orden dado**; `normalizeErrors` se agrega al final solo.
- `timeout` vale 60 s; se cambia con `config: { timeout }`. `abort()` cancela todo lo que está en vuelo; el `signal` de una petición y el de `abort()` se combinan.

### Interceptores

| Interceptor | Hace |
| --- | --- |
| `createAuth` | Devuelve `{ bearer, refresher }`: adjunta el Bearer y, ante un 401, renueva el token una sola vez y repite la petición |
| `createRetry` | Reintenta 429, 502, 503, 504 y sin red; solo métodos idempotentes o con `Idempotency-Key`; respeta `Retry-After` hasta `maxRetryAfter`. **No va en la lista por defecto**: las consultas las reintenta React Query (sección 5); sirve para llamadas que no pasan por React Query |
| `createRequestId` | `X-Request-Id` en cada petición; queda en `ApiError.requestId` |
| `createIdempotencyKey` | `Idempotency-Key` en `POST` y `PATCH`; el reintento lleva la misma llave (solo sirve si el backend la soporta). **No va en la lista por defecto**: la llave solo ayuda cuando algo reintenta ese `POST`, o sea junto a `createRetry` |
| `createRateLimiter` | Máximo de peticiones por ventana, del lado del cliente (`ApiError` 429 local) |
| `apiLogger` | Registra cada petición; apagado por defecto, nunca imprime cabeceras ni token |
| `ngrokSkipBrowserWarning` | La cabecera de ngrok, solo si la URL base es de ngrok |

Los errores del backend (400, 401, 403, 404, 422, 5xx) y los de red llegan siempre como `ApiError`.

### `createAuth`: se crea una vez y no impone dónde vive el token

```ts
// core/instances/session.ts
/**
 * Sesión compartida por todas las instancias: pone el token (`bearer`) y lo renueva si vence (`refresher`).
 *
 * @example
 * export const configApi = axiosFactory(URL, { interceptors: [auth.bearer, auth.refresher] });
 */
const auth = createAuth({
  getToken: config => tokenOf(config),   // de dónde leo el token
  refreshFn: renew,                      // cómo pido uno nuevo: lo guarda y lo devuelve
  onSessionLost: logout,                 // qué hago si ya no hay sesión
});

export default auth;
```

Un solo `createAuth` para todas las instancias: así una renovación sirve a todas. Van los dos, `[auth.bearer, auth.refresher]`, en ese orden. `getToken` y `refreshFn` solo tienen que ser coherentes entre sí:

| Dónde vive el token | `getToken` | `refreshFn` |
| --- | --- | --- |
| Store (Zustand) | `() => store.getState().token` | pide uno nuevo y hace `setState` |
| Cookie legible | `() => Cookie.get('token')` | pide uno nuevo y escribe la cookie |
| Cookie `httpOnly` | `() => undefined` con `withCredentials: true` | llama al endpoint de renovación |
| Mixto (Next: cookie en el servidor; navegador: store o cookie) | lee `config._next.cookies` primero | ruta BFF + store + aviso a otras pestañas |

En el servidor no se renueva (`canRefresh` es solo en el navegador).

### Lo que exporta (y solo eso)

```ts
axiosFactory · ApiError · isApiError · isRetryable · buildPagination
tipos: Paginated · PaginationParams · PaginationMeta · HttpInterceptor
interceptores: apiLogger · createAuth · createIdempotencyKey · createRateLimiter · createRequestId · createRetry · ngrokSkipBrowserWarning
```

Un símbolo por archivo con `export default`; el `index.ts` los reexporta con nombre.

### Tipos frontend (los forma el front, no el backend)

```ts
interface PaginationParams {
  page: number;
  pageSize: number;
  search?: string;
  order?: 'asc' | 'desc';
  field?: string;
}

interface PaginationMeta extends Pick<PaginationParams, 'page' | 'pageSize'> {
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}
```

`PaginationParams` es la única fuente de `page` y `pageSize`; lo demás se deriva. De la envoltura del backend (`success`, `message`, `statusCode`) no sale nada: lo único que le importa a la app son los datos. El backend de una lista solo manda el total y el mapper completa `meta` (`buildPagination({ page, pageSize, totalItems })` calcula `totalPages`, `hasNextPage` y `hasPrevPage`).

### `isRetryable`

`isRetryable(error)` dice si un error merece otro intento: sin red, tiempo agotado, o 429, 502, 503 y 504. Un 4xx de cliente, un 500 o una cancelación no se repiten. La usa la política de reintentos de React Query (sección 5).

### `ApiError`

```ts
class ApiError<B = unknown> extends Error {
  status: number;          // 0 si no hubo respuesta
  body: B | undefined;     // lo que mandó el backend (campos con error de un 422)
  code, method, url, requestId;
  retryAfter: number | undefined;    // ms que pidió esperar el backend con Retry-After
  isTimeout, isNetwork, isCanceled;
  isClientError, isServerError;  // 4xx / 5xx
}
```

| Respuesta | Qué llega | Quién lo maneja |
| --- | --- | --- |
| 401 | Se renueva y se repite; si falla, `onSessionLost` | `createAuth`, una sola vez |
| 403, 404 | `ApiError` | La vista |
| 400, 422 | `ApiError` con `body` (campos con error) | La vista (formulario) |
| 429, 502, 503, 504 | React Query reintenta hasta 5 veces (`retryPolicy`); si agota, `ApiError` | `useQueryFeedback` (fase `retrying` y luego `error`) |
| 500 y otros 5xx | No se reintentan: `ApiError` | La vista |
| Sin red, timeout | `ApiError` con `isNetwork` o `isTimeout` | Se reintenta como los 5xx reintentables: fase `retrying` y luego `error` |

### CORS en desarrollo

No hay interceptor para saltarse CORS: los proxies públicos (`corsproxy.io`, `allorigins`, `cors-anywhere`) ya no funcionan y un tercero vería los tokens. Se usa un proxy propio: `server.proxy` en `vite.config.ts` o `rewrites()` en `next.config.ts`.

## 5. La lib de React Query (`@haui-ju/query`)

```ts
import { createQueryClient } from '@haui-ju/query';

export const queryClient = createQueryClient({
  onError: (error, source) => reportError(error, source),
  defaultOptions: { queries: { staleTime: 60_000 } },
});
```

### Puntos de entrada

| Importa de | Trae | Notas |
| --- | --- | --- |
| `@haui-ju/query` | `createQueryClient`, `retryPolicy`, `retryDelay` | sin React |
| `@haui-ju/query/react` | `QueryProvider`, `useLockedMutation`, `useQueryFeedback` | `QueryProvider` es `'use client'`: sirve en Vite y en el layout de Next |
| `@haui-ju/query/next` | `getQueryClient` | solo servidor (usa `cache` de React) |

Acepta cualquier opción de `QueryClient`; la tuya gana, y `defaultOptions` se mezcla por sección (`queries`, `mutations`, `hydrate`, `dehydrate`): pasar `staleTime` no pierde el resto.

| Default | Valor | Por qué |
| --- | --- | --- |
| `retry` y `retryDelay` (consultas) | `retryPolicy` y `retryDelay` en el navegador; `false` en el servidor | Hasta 5 reintentos, solo si el error lo merece (`isRetryable`: sin red, timeout, 429, 502, 503, 504; no un 4xx, un 500 ni una cancelación). La espera es lo que pida `Retry-After` (`ApiError.retryAfter`, y no se reintenta si pide más de 30 s) o, si no, 500, 1000, 2000, 4000 y 8000 ms (tope 10 s). Reintentar en React Query y no en axios hace que `failureCount` sirva para mostrar el progreso. En el servidor no reintenta: una página no debe esperar ~15 s por un backend caído; reintenta el navegador |
| `staleTime` | 5 min | Evita refetchear en cada montaje |
| `gcTime` | 30 min en el navegador; sin límite en el servidor | En el servidor el cliente vive una petición y un temporizador por consulta solo estorba |
| `refetchOnWindowFocus` y `refetchOnReconnect` | solo si la última carga fue buena | No pisar un error con un refetch |
| `retry` (mutaciones) | `false` | Repetir puede duplicar un efecto |
| `onError(error, 'query' \| 'mutation')` | gancho global | Reportar (Sentry, logs); se salta las cancelaciones y `meta: { silent: true }`. La lib no escribe en consola |
| `dehydrate.shouldDehydrateQuery` | incluye las `pending` | Streaming de Next |

Si pasas tu propio `queryCache` o `mutationCache`, ese manda y `onError` no se engancha.

### `useLockedMutation`

`useMutation` cuyo `mutate` ignora una segunda llamada hasta que la primera termina. Reemplaza el candado manual con `useRef` de `state-and-data.md`. **Toda mutación de una vista lo usa**; `useMutation` directo solo si hacen falta varias a la vez con el mismo hook (se anota por qué). `mutateAsync` no queda bloqueado.

```ts
const createUser = useLockedMutation({ mutationFn: (input: CreateUserInput) => createUser(input) });
createUser.mutate(body, { onSuccess: closeDialog });
```

### `useQueryFeedback`: las fases de una consulta, sin UI

Convierte una consulta en una fase de pantalla. No pinta nada; la UI es de cada vista o proyecto. Se usa directo en cualquier vista o componente.

```tsx
import { useQueryFeedback } from '@haui-ju/query/react';

const PlantsView: FC<Props> = ({ companyId }) => {
  const feedback = useQueryFeedback(useGetPlants({ companyId }));

  if (feedback.phase === 'loading') return <Skeleton />;
  if (feedback.phase === 'retrying') return <p>Reintentando ({feedback.attempt} de {feedback.maxAttempts})…</p>;
  if (feedback.phase === 'error') return <button type="button" onClick={feedback.retry}>Reintentar</button>;
  if (feedback.phase === 'empty') return <p>Sin resultados</p>;
  return <List rows={feedback.data} />;      // Plant[], nunca undefined
};
```

```ts
export type QueryPhase = 'loading' | 'retrying' | 'error' | 'empty' | 'ready';

interface Common<TError> { attempt: number; maxAttempts: number; error: TError | null; retry: () => void }

export type QueryFeedbackState<TData, TError = Error> =
  | (Common<TError> & { phase: 'ready'; data: TData })
  | (Common<TError> & { phase: 'empty'; data: TData })
  | (Common<TError> & { phase: 'loading'; data: undefined })
  | (Common<TError> & { phase: 'retrying'; data: undefined })
  | (Common<TError> & { phase: 'error'; data: TData | undefined });

const useQueryFeedback = <TData, TError = Error>(
  query: UseQueryResult<TData, TError>,
  { isEmpty = isEmptyData }: { isEmpty?: (data: TData) => boolean } = {}
): QueryFeedbackState<TData, TError>;
```

- `retrying` es una consulta pendiente que ya falló al menos una vez; `attempt` dice cuántas.
- `retry` es el `refetch` de la consulta; al reintentar, `failureCount` vuelve a 0 y empiezan otra vez los 5 reintentos.
- Una fase por miembro de la unión: tras descartar `loading`, `retrying`, `error` y `empty`, `feedback.data` ya no es `undefined`.
- `empty` por defecto es un arreglo vacío o un `items` vacío; si "vacío" es otra cosa: `useQueryFeedback(query, { isEmpty: report => report.rows.length === 0 })`.
- La lib no exporta componentes. Cómo se organizan los componentes por fase (`loading.tsx`, `retrying.tsx`, `error.tsx`, `empty.tsx`) lo declara `components.usage.md`.

### `QueryProvider`

Acepta las props de `QueryClientProvider`, más `client?` y `config?`. Sin `client` crea uno por navegador con `config`. Las devtools no van dentro: son opcionales, se instalan aparte (`@tanstack/react-query-devtools`) y se pasan como hijo. El código queda escrito pero comentado con un `TODO:`, para que quien las quiera solo descomente el import y la línea; en producción son un componente vacío.

```tsx
// TODO: import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

<QueryProvider config={{ onError: reportError }}>
  {children}
  {/* TODO: <ReactQueryDevtools /> */}
</QueryProvider>
```

En JSX un `//` no es un comentario válido entre hijos: ahí el `TODO:` va dentro de `{/* … */}`.

### Cache por tipo de dato

| Dato | `staleTime` | Ejemplo |
| --- | --- | --- |
| Casi estático | 10 min o `Infinity` | países, roles |
| Listas y detalles | 5 min (default) | usuarios, órdenes |
| En vivo | 0 y `refetchInterval` | estado de un proceso |
| Sesión | `Infinity`, se invalida a mano | `me`, permisos |

Al cerrar sesión: `queryClient.clear()` (si no, el siguiente usuario ve datos del anterior).

## 6. React + Vite

`src/queryClient.ts`

```ts
import { createQueryClient } from '@haui-ju/query';

export const queryClient = createQueryClient({ onError: reportError });
```

`src/main.tsx`

```tsx
import { QueryProvider } from '@haui-ju/query/react';
// TODO: import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { queryClient } from './queryClient';

createRoot(root).render(
  <QueryProvider client={queryClient}>
    <App />
    {/* TODO: <ReactQueryDevtools /> */}
  </QueryProvider>
);
```

La sesión se declara una vez en `core/instances/session.ts`; en `onSessionLost` va `queryClient.clear()` y el cierre de sesión.

## 7. Next.js (App Router)

Los services no tienen hooks, así que sirven en el servidor y en el cliente sin cambios.

`src/lib/getQueryClient.ts` (servidor: uno por petición, nada global)

```ts
import { getQueryClient } from '@haui-ju/query/next';
```

`src/app/layout.tsx`

```tsx
import { QueryProvider } from '@haui-ju/query/react';
// TODO: import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

const RootLayout = async ({ children }: Props) => (
  <html>
    <body>
      <QueryProvider>
        {children}
        {/* TODO: <ReactQueryDevtools /> */}
      </QueryProvider>
    </body>
  </html>
);
```

El mismo `QueryProvider` (`'use client'`) sirve en Vite y aquí: crea su `QueryClient` en el navegador con `useState`, nunca uno global.

`src/app/company/[companyId]/plants/page.tsx` (precarga en el servidor, con las **mismas options** que usa el hook)

```tsx
import { HydrationBoundary, dehydrate, noop } from '@tanstack/react-query';
import { plantsOptions } from '@core/config/company/v2/plants';
import { getQueryClient } from '@haui-ju/query/next';
import PlantsView from '@views/plants';

const Page = async ({ params }: { params: Promise<{ companyId: string }> }) => {
  const companyId = Number((await params).companyId);
  const queryClient = getQueryClient();
  await queryClient.query(plantsOptions(companyId)).catch(noop);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PlantsView companyId={companyId} />
    </HydrationBoundary>
  );
};

export default Page;
```

`PlantsView` (client component) usa `useQueryFeedback(useGetPlants({ companyId }))` igual que en Vite y encuentra los datos ya cargados: la fase es `ready` desde el primer pintado, sin spinner. Servidor y cliente comparten `plantsOptions`, así la key y la función no se desincronizan.

**Si el backend falla o tarda**

- `queryClient.query(...).catch(noop)` no lanza el error (reemplaza a `prefetchQuery`, deprecado): la consulta queda en `error` en el servidor, `dehydrate` no la envía y el navegador la pide de nuevo (con sus reintentos y las fases `loading`, `retrying` y `error` de `useQueryFeedback`). En el servidor las consultas no reintentan (`createQueryClient` pone `retry: false` ahí), así que un backend caído no bloquea la página ~15 s: reintenta el navegador, donde el usuario ya ve algo.
- Un backend que se cuelga bloquea la página hasta el `timeout` de axios (60 s): con `await` la página no sale hasta entonces.
- Para lo secundario, la misma llamada sin `await`: el HTML sale ya y, como `dehydrate` incluye las `pending`, el navegador espera la consulta en curso (fase `loading` o `retrying`).
- Un `timeout` corto solo en el servidor (`config: { timeout: 3000 }`) hace fallar rápido, y el navegador reintenta.
- `queryClient.query(...)` sin `.catch(noop)` (reemplaza a `fetchQuery`, deprecado) lanza el error y lo recoge el `error.tsx` de Next; sirve cuando sin esos datos la página no tiene sentido.

| Dato | Estrategia |
| --- | --- |
| Lo que la pantalla necesita para pintar | Prefetch en el servidor |
| Filtros, pestañas, paneles bajo demanda | Solo cliente |
| Depende del navegador | Solo cliente |

### Mutaciones en Next

| Opción | Cuándo |
| --- | --- |
| **Mutación del cliente con la instancia** (igual que Vite) | Por defecto |
| Server action | La llamada necesita un secreto o el backend no es público |
| Ruta handler como proxy | Sin CORS, o la sesión va en una cookie `httpOnly` |

Tras una mutación se invalida la cache de React Query; si la pantalla también tiene server components, además `router.refresh()`.

### La sesión en el servidor de Next: la decide cada proyecto

La librería no impone de dónde sale el token en el servidor. `getToken` de `createAuth` puede ser `async` y es el único punto donde el proyecto lo resuelve; cómo lo haga depende de cada uno:

```ts
// core/instances/session.ts
/**
 * Sesión compartida por todas las instancias: pone el token (`bearer`) y lo renueva si vence (`refresher`).
 *
 * @example
 * export const configApi = axiosFactory(URL, { interceptors: [auth.bearer, auth.refresher] });
 */
const auth = createAuth({
  getToken: async config => {
    if (typeof window !== 'undefined') return useAuthGlobalStore.getState().token ?? Cookie.get(TOKEN_COOKIE);
    return (await cookies()).get(TOKEN_COOKIE)?.value;        // servidor: las cookies de la petición
  },
  refreshFn: renew,
  onSessionLost: logout,
});
```

Otras formas que caben en el mismo punto: leer `config._next.cookies` si cada llamada las pasa, o pedir el token con una server action. El servidor no renueva (`canRefresh` es solo en el navegador). Si el proyecto no precarga datos protegidos en el servidor, no hace falta nada de esto: la query corre en el cliente.

## 8. El core en un monorepo

La skill `/deck-front-endpoint init` declara dónde vive el core en `config.yaml`, junto con los servicios (si hay `pnpm-workspace.yaml` pregunta la ruta; si no, usa `src/core`):

```yaml
# app sola
core: src/core
services:
  rupert:
    spec: https://test-api-config.rupertx.ai/openapi.json

# monorepo (como Rupert)
core: packages/common/src/core
services:
  rupert:
    spec: https://test-api-config.rupertx.ai/openapi.json
```

`endpoint-core` genera ahí las carpetas y `endpoint-index` escribe ahí los `queries.yml`. Las rutas de los `queries.yml` (`core`, `invalidates`, `usedBy`) son desde la raíz del repo: con `core: src/core` queda `src/core/config/company/v2/plants/list.get` (los ejemplos de arriba omiten el prefijo), y en un monorepo `usedBy` abarca varias apps (`apps/logistics/src/views/…`).

**La caché se comparte con una sola copia de React Query**, no con una opción del `package.json`:

- La app crea un solo `QueryClient` con `QueryProvider`; los hooks del core usan `useQueryClient()` del contexto.
- El paquete del core declara React Query en `peerDependencies` (y en `devDependencies` para sus pruebas), nunca en `dependencies`. Así pnpm resuelve la versión de la app y hay una sola instancia; con una copia propia el paquete tendría su propio contexto y saldría "No QueryClient set".

```json
{
  "peerDependencies": {
    "@tanstack/react-query": "5.100.10",
    "react": "catalog:"
  }
}
```

Rupert ya lo hace así: `packages/common` (`@repo/common`) tiene `@tanstack/react-query` como peer, el `QueryClientProvider` está en la app (`rpx-front-shell`), y cada recurso del core se expone por un subpath de `exports` (`@repo/common/core/users`).

La sesión (`core/instances/session.ts`) vive en el paquete compartido: las apps de un monorepo suelen compartir el login, como en Rupert (`packages/common` tiene `lib/session`). Si una app necesita guardar el token de otra manera, se agrega una función `configureSession({ getToken, refreshFn, onSessionLost })` que esa app llama al arrancar; no hace falta diseñarla antes (fila 46).

## 9. Pruebas

```ts
// list.get/__test__/input.mapper.test.ts  (obligatoria: es el mapper de lo que llega)
it('traduce los campos y el estado del backend', () => {
  expect(mapPlantsInput(raw(1))).toEqual([{ id: 1, name: 'Planta Norte', location: 'Lima', status: 'active' }]);
});

it('un estado que no conocemos queda como unknown', () => {
  expect(mapPlantsInput(raw(99 as PlantStatusApi))[0]?.status).toBe('unknown');
});
```

```ts
// metrics/create.post/__test__/output.mapper.test.ts  (obligatoria si hay mapper de output)
it('traduce al formato del backend y deja companyId fuera del cuerpo', () => {
  expect(mapCreateMetricOutput({ companyId: 1, plantId: 7, name: 'Temperatura' }))
    .toEqual({ plantaId: 7, nombre: 'Temperatura' });
});
```

El service (recomendada): se prueba con un `adapter` de axios falso en la config de la instancia, que comprueba el path literal y los `params`. Queries y mutaciones: solo si tienen lógica propia (`enabled`, optimista), con un `QueryClientProvider` de prueba. Las libs llevan sus pruebas: `@haui-ju/api` (versiones, `ApiError`, una sola renovación con 401 simultáneos, reintentos, `Retry-After`, llaves de idempotencia, orden de interceptores, `abort`) y `@haui-ju/query` (merge de defaults, `onError`, `retryPolicy` y `retryDelay` con `Retry-After`, `isRetryable`, las fases de `useQueryFeedback`).

## 10. Trazabilidad

```bash
node .claude/skills/deck-front-endpoint index/scripts/endpoint-find.mjs users/list   # vista, hook, service y doc de un endpoint
node .claude/skills/deck-front-endpoint index/scripts/endpoint-find.mjs --pending    # usados sin doc
node .claude/skills/deck-front-endpoint index/scripts/endpoint-find.mjs --uncovered  # docs sin core
```

Los `queries.yml` son salida generada: no se editan ni se recorren a mano; `endpoint-find` los lee junto con los nombres de los `.md` de `docs/endpoints/` y calcula `--pending` y `--uncovered` al vuelo. No hay `index.yml` ni `pending.yml`.

### `queries.yml` (nuevo)

Liga cada endpoint del core con las vistas que lo usan. Lo escribe el mismo script de `/deck-front-endpoint index`. Un service es un endpoint, así que la carpeta basta: los archivos (`service.ts`, `query.ts`, `invalidate.ts`) tienen nombre fijo y no se listan.

**Un yaml por carpeta que contiene endpoints**: va junto a las carpetas `*.get|post|…` que registra. No hay uno global, ni por segmento raíz, ni por endpoint.

```
core/
  config/
    company/v2/plants/
      queries.yml        ← list.get
      list.get/
      metrics/
        queries.yml      ← create.post
        create.post/
    users/v1/
      queries.yml        ← list.get
      list.get/
  instances/             (sin endpoints, sin yaml)
```

```yaml
# core/config/company/v2/plants/metrics/queries.yml — Generado por /deck-front-endpoint index. No editar a mano.
- endpoint: POST /v2/company/{companyId}/plants/metricts
  service: config
  core: core/config/company/v2/plants/metrics/create.post
  invalidates:
    - core/config/company/v2/plants/list.get
  usedBy: []
```

- `service`: el servicio del endpoint (`services:` de `config.yaml`); con `endpoint` identifica al endpoint aunque dos backends tengan la misma ruta.
- `core`: la carpeta del endpoint.
- `invalidates`: solo en los endpoints que invalidan a otros (las mutaciones que llaman `invalidateX`); apunta a la carpeta del endpoint invalidado.
- `usedBy`: las vistas que importan el hook, `xOptions` o `invalidateX`; arreglo vacío si nadie lo usa (código muerto).
- Por qué junto a los endpoints: con 1000 endpoints un solo archivo pasa de 6000 líneas y todo PR que use un hook lo toca (conflictos); un segmento raíz como `company` puede crecer sin límite; uno por endpoint son 1000 archivos de 5 líneas. Así cada yaml tiene los endpoints de un solo nivel del path.
- Regla del script: de cada endpoint sube **un solo nivel**, a su carpeta padre; allí crea o actualiza el `queries.yml`, y no sigue subiendo (`list.get` → `plants/`; `create.post` → `metrics/`, no `plants/`).
- `invalidates` y `usedBy` sí se resuelven en todo el proyecto: la ruta del endpoint invalidado es completa desde `core/`, aunque esté en otro yaml.
- Nadie los abre a mano: `endpoint-find` los lee. El script reescribe todos en cada corrida y solo toca los que cambian.
- Al regenerar, `endpoint-core` busca aquí el `service` + `endpoint` para reusar la carpeta sin preguntar.
- `tests/front-rules/endpoint-index.test.mjs` comprueba el reparto por carpeta padre, el servicio, `invalidates` y `usedBy`.

## 11. Quién hace qué

| Pieza | Dónde | Qué es |
| --- | --- | --- |
| `core.md`, `state-and-data.md`, `code-quality.md`, `architecture.md` | `deck-front-rules` | Estándares que lee el agente |
| `/deck-front-endpoint init` | skill + hook | Registra `services:` y `core:` en `config.yaml`; `hook` instala el que refresca `queries.yml` |
| `/deck-front-endpoint doc` | skill | Genera el contrato desde el spec OpenAPI |
| `/deck-front-endpoint core` | skill | Crea la carpeta de un endpoint desde su contrato (pregunta solo en los choques) |
| `/deck-front-endpoint index` | skill | Escribe los `queries.yml` y consulta la traza (`endpoint-find`) |
| `/deck-front-view-dictionary` | skill (familia de vistas) | Genera el `dictionary.tsx` de una vista sobre el del core |
| `@haui-ju/api` | `project/libs` | `axiosFactory`, interceptores, `ApiError`, `isRetryable`, tipos (sin React) |
| `@haui-ju/query` | `project/libs` | `createQueryClient`, `retryPolicy`, `QueryProvider`, `useLockedMutation`, `useQueryFeedback`, `getQueryClient` |
| `core/` | El proyecto | Instancias, services, mappers, options, queries, keys de *ese* backend |
| `components.usage.md` | docs | Cómo se organiza una vista por fase (pendiente de estándar) |

`core/` nunca va en una librería: refleja los endpoints de cada backend, uno por carpeta de servicio.

## 12. Para decidir

Agrupado por tema; el número es solo una referencia.

**Contrato y skills** ([`endpoint.usage.md`](endpoint.usage.md))

| # | Tema | Estado |
| --- | --- | --- |
| 1 | El contrato muestra versión, comentarios, output, input y errores con su mensaje, y usa los mismos nombres que el core (`## Output`, `## Input`) | Decidido |
| 2 | Fecha de generación con hora, minuto y segundo, hora local de la computadora | Decidido |
| 3 | Sin `## Notas` (se quita del script cuando se toque) | Decidido |
| 4 | Spec OpenAPI en JSON o YAML; Scalar y Swagger UI por su URL; Swagger 2.0 rechazado | Propuesto |
| 5 | Familia `deck-front-endpoint {init,doc,core}` (antes `core-make`) e `index` automático | Decidido |
| 6 | `services:` en `config.yaml` con formato anidado (`alias: { spec }`), escrito por `endpoint-init` | Decidido |
| 7 | `config.yaml` declara `core:`; `init` lo detecta (`pnpm-workspace.yaml` → pregunta; si no, `src/core`); las rutas de `queries.yml` son desde la raíz del repo | Decidido |
| 8 | Ruta de los docs: `docs/endpoints/<servicio>/<versión>/<path sin versión>/<último>.<método>.md` | Decidido |
| 9 | El contrato y las skills de endpoint viven en `endpoint.usage.md`, no en este doc | Decidido |
| 10 | Un enum numérico toma los nombres de `x-enum-varnames`; si el contrato no los trae, la skill los pregunta | Propuesto |

**Estructura de `core/`**

| # | Tema | Estado |
| --- | --- | --- |
| 11 | Espejo del path bajo la carpeta del servicio: `core/<servicio>/<raíz>/<versión>/…`, una carpeta por palabra (los verbos también), sin versión ni params; dentro de la última palabra, `<acción>.<método>` | Decidido |
| 12 | Acciones: `list`, `single`, `detail`, `create`, `update`, `remove`, `exists` y, en un GET, el formato por el `content-type` (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`); la tabla de la sección 2 es la lista completa y un formato nuevo se agrega con su nombre | Decidido |
| 13 | Normalización: kebab-case, versión `v1`/`v1.2`/fecha, `unversioned`, prefijo global fuera de las carpetas | Decidido |
| 14 | Choques o sin regla (`DELETE` masivo, `POST` sobre un elemento…): la skill se detiene, propone un nombre (`list-by-plant`, `remove-many`) y pregunta; nunca sobrescribe | Decidido |
| 15 | Regenerar reusa la carpeta por `service` + `endpoint` de `queries.yml` | Decidido |
| 16 | Nombres de hook, service y tipos mecánicos (`use` + acción + último segmento); no se preguntan | Decidido |
| 17 | `shared/` y `queries.yml` en la carpeta padre directa de los endpoints, sin subir más | Decidido |
| 18 | Un `index.ts` por carpeta con endpoints; el del padre re-exporta al del hijo con `export *`; las keys son privadas | Decidido |
| 19 | Archivos con nombre fijo por endpoint: `input.type`, `input.mapper`, `output.type`, `output.mapper`, `dictionary`, `service`, `options`, `query` o `mutation`, `invalidate` (excepción a "el archivo se llama como su símbolo"); escribirlo en `code-quality.md` y `core.md` | Decidido |
| 20 | `DOMAIN.md` solo en vistas y páginas, no en `core/` (quitarlo de `core.md`) | Decidido |
| 21 | `queries.yml` uno por carpeta que contiene endpoints, con `endpoint`, `service`, `core`, `invalidates` (solo si invalida a otros) y `usedBy`; sin `hook` ni nombres de archivo | Decidido |
| 22 | `core/` lleva siempre el servicio como primera carpeta (`core/<servicio>/<raíz>/<versión>/…`), igual que `docs/endpoints/<servicio>/`; así dos backends con la misma ruta no chocan y agregar un segundo no mueve nada | Decidido |

**Tipos, mappers y services**

| # | Tema | Estado |
| --- | --- | --- |
| 23 | `input` = lo que envía el backend; `output` = lo que enviamos; `X…` antes del mapper y `X…Mapped` después; todo endpoint declara sus dos tipos aunque queden vacíos, y el mapper solo existe si hay algo que traducir | Decidido |
| 24 | `dictionary.ts` por endpoint (a `shared/` si lo comparten); el tipo del backend sale del diccionario; `unknown` solo en el front | Decidido |
| 25 | `PaginationParams`, `PaginationMeta` y `Paginated<T>` en la lib; una sola fuente de `page`/`pageSize` | Decidido |
| 26 | Los services devuelven solo los datos (`T`, `T[]` o `Paginated<T>`), sin envoltura, sin `try/catch`, sin `return undefined`, con path literal versionado y `signal?: AbortSignal` solo en lecturas | Decidido |
| 27 | El service pone el `responseType` de la tabla de acciones; `file` genera `mutation.ts` (bajo demanda) y los demás formatos una query | Decidido |
| 28 | `queryOptions` de TanStack por endpoint de lectura, sin wrapper; `keepPreviousData` en listas paginadas | Decidido |
| 29 | Keys: un objeto plano por recurso, con `all` y un builder por endpoint; sin helper `createKeys` | Decidido |
| 30 | `invalidate.ts` por endpoint de lectura, con la key directa; fuera del core nadie importa keys, solo funciones | Decidido |
| 31 | Invalidación entre recursos: de otro recurso por su `index`; dentro del mismo, directo al `invalidate.ts` del endpoint hermano (evita el ciclo con el `export *`) | Decidido |
| 32 | Toda mutación de una vista usa `useLockedMutation` | Decidido |
| 33 | Mutaciones en Next: desde el cliente con la instancia, por defecto | Decidido |
| 34 | Prueba del service: recomendada; la del mapper, obligatoria | Decidido |

**Libs**

| # | Tema | Estado |
| --- | --- | --- |
| 35 | Paquetes: `@haui-ju/api` (axios) y `@haui-ju/query`, ambos en `project/libs` | Decidido |
| 36 | `@haui-ju/query` con subrutas: raíz (sin React), `/react` y `/next` | Decidido |
| 37 | Defaults del `QueryClient` (sección 5); la lib no escribe en consola y los errores van a `onError` | Decidido |
| 38 | Las consultas las reintenta React Query en el navegador (máximo 5, solo `isRetryable`, espera creciente o la de `Retry-After`); en el servidor no reintentan; `createRetry` de axios queda fuera de la lista por defecto | Decidido |
| 39 | `ApiError.retryAfter` guarda el `Retry-After` del backend para que `retryDelay` lo use | Decidido |
| 40 | `ApiError` con `status`, `body`, `requestId`, `retryAfter` e `isNetwork`/`isTimeout`/`isCanceled` | Decidido |
| 41 | `createRequestId` en la lista por defecto; `createIdempotencyKey` solo junto a `createRetry` | Decidido |
| 42 | Sin interceptor de proxy CORS: en desarrollo, `server.proxy` (Vite) o `rewrites()` (Next) | Decidido |
| 43 | Devtools de React Query: el import y la línea van comentados con `TODO:`; el proyecto las instala | Decidido |

**Sesión y monorepo**

| # | Tema | Estado |
| --- | --- | --- |
| 44 | Sesión en el servidor de Next: la decide cada proyecto dentro de `getToken` (puede ser `async`) | Decidido |
| 45 | Paquete del core con `@tanstack/react-query` y `react` en `peerDependencies`, y un solo `QueryClient` creado por la app | Decidido |
| 46 | Sesión en un monorepo: vive en el paquete compartido (`core/instances/session.ts`), porque las apps suelen compartir el login (como en Rupert); si una app necesita otra forma, se agrega `configureSession(...)` que esa app llama al arrancar | Decidido |

**Vistas y componentes**

| # | Tema | Estado |
| --- | --- | --- |
| 47 | `useQueryFeedback(query, { isEmpty? })`: fases `loading`, `retrying`, `error`, `empty`, `ready`, sin UI; la lib no exporta componentes | Decidido |
| 48 | Una fase por archivo junto al `index.tsx` de la vista (`loading.tsx`, `retrying.tsx`, `error.tsx`, `empty.tsx`); el estándar de esos componentes se declara en `components.usage.md` | Decidido |
| 49 | Diccionario de vista opcional sobre el del core con `satisfies Record<…>`; uno solo por página o vista; campos traducibles con prefijo `i18n` (`i18nLabel`); lo genera `deck-front-view-dictionary` | Decidido |

**Reglas de código**

| # | Tema | Estado |
| --- | --- | --- |
| 50 | `export default` para el símbolo principal de cada archivo (instancias incluidas); los archivos de tipos o de varios símbolos de un mismo concepto exportan con nombre; el barrel reexporta con nombre y solo lo necesario. Escrito en `code-quality.md` (§2) | Decidido |
| 51 | JSDoc: `@param` si recibe, `@returns` si devuelve, `@example` siempre; un `@param` por campo desestructurado. En `code-quality.md` (la copia instalada en `.claude/skills` está pendiente) | Decidido |

## 13. Cambios de OpenSpec

| Change | Contenido |
| --- | --- |
| `f4-api-paquete` | `@haui-ju/api`: `axiosFactory`, interceptores, `ApiError` (con `retryAfter`), `isRetryable`, tipos y pruebas; reemplaza al `Api` basado en `fetch` |
| `f4-query-paquete` | `@haui-ju/query` con subrutas (raíz, `/react`, `/next`): `createQueryClient` (con `retryPolicy` y `retryDelay`, sin reintentos en el servidor), `QueryProvider`, `useLockedMutation`, `useQueryFeedback`, `getQueryClient` |
| `f4-endpoint-skills` | `endpoint-init` nueva (`services:` y `core:`); `endpoint-doc` con el contrato nuevo (hora, reglas, mensajes de error, `## Output`/`## Input`, YAML); `core-make` → `endpoint-core` con la regla de carpetas (sección 2), la pregunta en los choques, plantillas nuevas (mappers de input y output, `dictionary.ts` desde el `enum`, `options`, `invalidate`, keys planas privadas, `useLockedMutation`, archivos), y `endpoint-index` con `queries.yml` |
| `f4-core-reglas` | `core.md`, `state-and-data.md`, `code-quality.md` y `architecture.md` (sin `DOMAIN.md` en core, espejo del path, nombres fijos por endpoint, `input`/`output`, `dictionary.ts`, defaults, cache, keys privadas, `export default`, `useLockedMutation`, `useQueryFeedback`) |
| `f4-core-usage` | `usage/react` y `usage/nextjs` con un endpoint simulado: errores 401/404/500, reintentos, cache y precarga (hecho; el cierre de sesión queda como `TODO` en `session.ts`) |
| `f4-view-skills` | Familia de vistas: `deck-front-view-dictionary` (lee el `dictionary.ts` del core, genera `dictionary.tsx` de la vista con `satisfies` y registra las claves `i18n…` en el scope de i18n). Va aparte de `f4-endpoint-skills` |
| `f4-components-usage` | `components.usage.md`: la regla de componentes por fase de una vista y los componentes estándar. Aparte, después de cerrar este doc |
