# Plantillas de core

Código de partida para `/deck-front-endpoint core`. La estructura, las acciones y los nombres están en la regla `core.md` y en `core-design.md` (ejemplo completo de un recurso); aquí solo hay plantillas. Los services usan la instancia de su servicio (`core/instances`, hecha con `@haui-ju/api`; dentro del core se importa con rutas relativas) y los hooks usan `@haui-ju/query/react`; si el proyecto no los tiene, se instalan con el gestor de paquetes. Un símbolo principal por archivo con `export default`; tipos y diccionarios exportan por nombre. Comentarios solo `// TODO:` y JSDoc en español (`@param`, `@returns`, `@example`).

TOC: [Ejemplo](#ejemplo) · [input.type / output.type](#types) · [input.mapper / output.mapper](#mappers) · [dictionary](#dictionary) · [service](#service) · [options](#options) · [query](#query-get) · [mutation](#mutación) · [invalidate](#invalidate) · [keys](#keys) · [index](#index)

En un Turborepo el core es `packages/core/src/` (paquete `@repo/core`, `exports: { "./*": "./src/*/index.ts" }`): la estructura es la misma y las vistas de las apps importan `@repo/core/config/company/v2/plants` donde una app normal usa `@core/config/company/v2/plants`.

## Ejemplo

`GET /v2/company/{companyId}/plants` del servicio `config`:

```
core/config/company/v2/plants/
  list.get/
    input.type.ts  input.mapper.ts  output.type.ts  dictionary.ts
    service.ts  options.ts  query.ts  invalidate.ts
    __test__/input.mapper.test.ts
  shared/keys.ts
  queries.yml
  index.ts
```

La carpeta la decide `scripts/plan-folder.mjs`; no se calcula a mano.

## Types

- `input.type.ts` = lo que manda el backend (`PlantsInput`, tal cual el contrato `## Input`) y `PlantsInputMapped` (lo que devuelve el mapper).
- `output.type.ts` = lo que enviamos (`PlantsOutput`, del contrato `## Output`: path, query, body) y `PlantsOutputMapped` si hay mapper.
- Un tipo vacío se declara igual. Un enum numérico toma los nombres de `x-enum-varnames`; sin ellos, se pregunta.

## Mappers

```ts
import { PLANT_STATUS, PLANT_STATUS_BY_API } from './dictionary';
import type { PlantsInput, PlantsInputMapped } from './input.type';

const mapPlantsInput = ({ data }: PlantsInput): PlantsInputMapped =>
  data.map(({ plantaId, nombre, estado }) => ({
    id: plantaId,
    name: nombre,
    status: PLANT_STATUS_BY_API[estado] ?? PLANT_STATUS.unknown,
  }));

export default mapPlantsInput;
```

`input.mapper.ts` traduce backend → app; `output.mapper.ts`, app → backend. Existe solo si hay algo que traducir y lleva su prueba en `__test__/`.

## Dictionary

Solo si el contrato tiene un enum: `DEFINITIONS` (nombre → valor del backend), `XStatusKnown`, `XStatus` (con `unknown`), `X_STATUS`, `X_STATUS_BY_API` y `X_STATUS_TO_API`.

## Service

```ts
import { configApi } from '../../../../../instances';
import mapPlantsInput from './input.mapper';
import type { PlantsInput, PlantsInputMapped } from './input.type';
import type { PlantsOutput } from './output.type';

const getPlants = async ({ companyId }: PlantsOutput, signal?: AbortSignal): Promise<PlantsInputMapped> => {
  const { data } = await configApi.get<PlantsInput>(`/v2/company/${companyId}/plants`, { signal });
  return mapPlantsInput(data);
};

export default getPlants;
```

- Path literal con versión; los parámetros van como `${param}`.
- Un `file` pasa `responseType: 'blob'` y devuelve `Blob`; `arrow`, `parquet` y `gzip`, `'arraybuffer'`; `ndjson`, `text`, `html` y `xml`, `'text'`.
- Un service no usa hooks ni stores.

## Options

```ts
import { queryOptions, skipToken } from '@tanstack/react-query';
import { PLANTS_KEYS } from '../shared/keys';
import getPlants from './service';

const fetcher = (companyId: number | undefined) => {
  if (companyId === undefined) return skipToken;
  return ({ signal }: { signal: AbortSignal }) => getPlants({ companyId }, signal);
};

/**
 * Key y función de las plantas de una empresa. Sin `companyId` no consulta.
 *
 * @param companyId - `number | undefined`. La empresa, si ya se conoce.
 *
 * @returns `UseQueryOptions`. Para `useQuery` o `queryClient.query`.
 *
 * @example
 * await queryClient.query(plantsOptions(companyId)).catch(noop);
 */
const plantsOptions = (companyId?: number) =>
  queryOptions({ queryKey: PLANTS_KEYS.byCompany(companyId), queryFn: fetcher(companyId) });

export default plantsOptions;
```

## Query (GET)

```ts
import { useQuery } from '@tanstack/react-query';
import plantsOptions from './options';
import type { PlantsOutput } from './output.type';

const useGetPlants = ({ companyId }: Partial<PlantsOutput>) => useQuery(plantsOptions(companyId));

export default useGetPlants;
```

## Mutación

```ts
import { useQueryClient } from '@tanstack/react-query';
import { useLockedMutation } from '@haui-ju/query/react';
import invalidatePlants from '../../list.get/invalidate';
import type { CreateMetricOutput } from './output.type';
import createMetric from './service';

const useCreateMetric = () => {
  const queryClient = useQueryClient();
  return useLockedMutation({
    mutationFn: (output: CreateMetricOutput) => createMetric(output),
    onSuccess: (_data, { companyId }) => invalidatePlants(queryClient, { companyId }),
  });
};

export default useCreateMetric;
```

Importa `invalidate.ts` por su ruta directa (no por `index`) para evitar ciclos. Las mutaciones no reintentan.

## Invalidate

```ts
import type { QueryClient } from '@tanstack/react-query';
import { PLANTS_KEYS } from '../shared/keys';
import type { PlantsOutput } from './output.type';

const invalidatePlants = (queryClient: QueryClient, { companyId }: PlantsOutput) =>
  queryClient.invalidateQueries({ queryKey: PLANTS_KEYS.byCompany(companyId) });

export default invalidatePlants;
```

## Keys

`shared/keys.ts` va en la carpeta padre directa de los endpoints que lo usan:

```ts
export const PLANTS_KEYS = {
  all: ['plants'] as const,
  byCompany: (companyId?: number) => [...PLANTS_KEYS.all, 'byCompany', companyId] as const,
};
```

## Index

Un `index.ts` por carpeta con endpoints; solo hooks, options, invalidate, tipos y diccionarios, nunca services. El padre re-exporta al hijo.

```ts
export { default as useGetPlants } from './list.get/query';
export { default as plantsOptions } from './list.get/options';
export { default as invalidatePlants } from './list.get/invalidate';
export type { Plant } from './list.get/input.type';
export * from './list.get/dictionary';
export * from './metrics';
```
