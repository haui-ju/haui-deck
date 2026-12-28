# Diseño de `core/` por recurso

Ejemplo completo de un recurso (`core/config/company/v2/plants/`), de referencia para `/deck-front-endpoint core`.


## Las carpetas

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

### Ejemplos (la skill los genera solos)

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

### Choques: la skill pregunta

Quitar los `{params}` puede dejar dos endpoints en la misma carpeta. En ese caso la skill **se detiene, muestra el choque, propone un nombre y pregunta**; nunca sobrescribe. El nombre propuesto sale del param que se quitó (`plantId` → `plant`, `diamond_id` → `diamond`, y `Id` o `_id` finales se omiten).

| Endpoint A | Endpoint B | Caen en | Propuesta |
| --- | --- | --- | --- |
| `GET …/plants/{plantId}/metrics` | `GET …/plants/metrics` | `plants/metrics/list.get/` | `list-by-plant.get/` para el que lleva el param |
| `POST …/diamond` | `POST …/diamond/{diamond_id}` | `diamond/create.post/` | pregunta, con el `operationId` como pista |
| `DELETE /v1/users` (masivo) | `DELETE /v1/users/{id}` | `users/v1/remove.delete/` | `remove-many.delete/` para el masivo |
| `PATCH /v1/users` (masivo) | `PATCH /v1/users/{id}` | `users/v1/update.patch/` | `update-many.patch/` para el masivo |
| `GET /v1/{tenant}/users` | `GET /v1/users` | `users/v1/list.get/` | `list-by-tenant.get/` |

Al regenerar un endpoint que ya existe, la skill lo reconoce por el `endpoint:` y el `service:` del `queries.yml` y reusa su carpeta sin preguntar.

## Qué entra y qué sale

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

## `list.get/dictionary.ts`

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

## `list.get/input.type.ts` y `input.mapper.ts`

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

## `list.get/output.type.ts`

```ts
export interface PlantsOutput {
  companyId: number;
}

export interface PlantsOutputMapped {}
```

`companyId` viaja en el path; no se envía query ni cuerpo, así que no hay `output.mapper.ts`.

## `list.get/service.ts`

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

## `list.get/options.ts`, `query.ts` e `invalidate.ts`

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

## `shared/keys.ts` e `index.ts`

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

## `metrics/create.post/` (POST `…/plants/metricts`)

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

## Una lista paginada (`users/v1/list.get/`): los tipos de la lib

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

## JSDoc en `core/`

Regla de `code-quality.md`: `@param` si recibe entrada, `@returns` si devuelve algo, `@example` siempre. Un parámetro desestructurado lleva un `@param` por campo, directo y en el orden de la firma; sin desestructurar, uno solo. Nunca sobre `interface` ni `type`.

