# Plantillas de core

Los services usan la librería `Api` (`lib/api`, clase estática; plantilla en `assets/lib/api/index.ts.tmpl`, se copia si el proyecto no la tiene). Un símbolo principal por archivo; el nombre del archivo es el del símbolo. Sin comentarios; JSDoc en español solo sobre el service y la query (API pública). Sin ternarios. Ajusta los alias al proyecto.

TOC: [Estructura](#estructura) · [Service](#service) · [Query](#query-get) · [Mutación](#mutación) · [Types](#types) · [Mapper](#mapper) · [Keys](#keys) · [Index](#index)

## Estructura

```
core/<resource>/<version>/
  <action>.<method>/
    <verb><Resource>.ts        service (HTTP)
    use<Verb><Resource>.ts     query o mutación
    <action>.type.ts           Input / Output / Mapped
    map<Thing>.ts              mapper (+ __test__/ si no es trivial)
  <resource>.keys.ts
  index.ts
```

Ejemplo `GET /v2/users/list` → `core/users/v2/list.get/{getUsersList,useGetUsersList,mapUsersList}.ts` y `list.type.ts`. Cada archivo se llama como su símbolo; solo `*.type.ts` (solo tipos) y `*.keys.ts` (constantes) llevan nombre de rol.

## Nombre del recurso en paths anidados

`<recurso>` es el **último segmento estático antes del parámetro final**; el prefijo de tenant `company/{companyId}` se ignora.

| Endpoint | Carpeta |
| --- | --- |
| `GET /v2/users/list` | `core/users/v2/list.get/` |
| `GET /v2/company/{companyId}/roles/{roleId}` | `core/roles/v2/detail.get/` |
| `PUT /v2/company/{companyId}/roles/{roleId}` | `core/roles/v2/update.put/` |
| `GET /v2/company/{companyId}/production-scenarios/{scenarioId}/plan-gantt` | `core/production-scenarios/v2/plan-gantt.get/` |

Si la carpeta resultante ya pertenece a un path distinto (dos padres con un hijo del mismo nombre), se pregunta al usuario antes de crear archivos.

## Service

```ts
import { Api } from '../../../../lib/api';
import mapUsersList from './mapUsersList';
import type { UsersListInput, UsersListMapped, UsersListOutput } from './list.type';

/**
 * Lista usuarios paginados.
 *
 * @param params - `UsersListInput`. Filtros y paginación (`pnum`, `size`).
 */
export const getUsersList = async (params: UsersListInput): Promise<UsersListMapped> => {
  const { data } = await Api.get<UsersListOutput>('/v2/users/list', { params });
  return mapUsersList(data);
};
```

- Path con parámetros: `` Api.get(`/v2/users/${id}`) `` (el índice los lee como `{param}`).
- Un service no usa hooks ni stores.

## Query (GET)

```ts
import { useQuery } from '@tanstack/react-query';
import { USERS_KEYS } from '../users.keys';
import { getUsersList } from './getUsersList';
import type { UsersListInput } from './list.type';

/**
 * Query de la lista de usuarios.
 *
 * @param params - `UsersListInput`. Filtros y paginación.
 */
export const useGetUsersList = (params: UsersListInput) =>
  useQuery({
    queryKey: USERS_KEYS.list(params),
    queryFn: () => getUsersList(params),
  });
```

## Mutación

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { USERS_KEYS } from '../users.keys';
import { createUser } from './createUser';

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEYS.all }),
  });
};
```

El feedback al usuario (Toast) lo pone la vista, no el core.

## Types

```ts
export interface UsersListInput {
  pnum: number;
  size: number;
}

export interface UsersListOutput {
  data: Array<{ usuarioId: number; nombre: string }>;
  totalCount: number;
}

export interface UsersListMapped {
  items: Array<{ id: number; name: string }>;
  total: number;
}
```

Los campos del backend se mapean a inglés en el mapper; `Output` conserva los nombres del contrato.

## Mapper

`map<Thing>.ts`, un mapper por archivo, con `export default`.

```ts
import type { UsersListMapped, UsersListOutput } from './list.type';

const mapUsersList = (output: UsersListOutput): UsersListMapped => ({
  items: output.data.map(({ usuarioId, nombre }) => ({ id: usuarioId, name: nombre })),
  total: output.totalCount,
});

export default mapUsersList;
```

## Keys

```ts
import type { UsersListInput } from './list.get/list.type';

const PREFIX = 'users';

export const USERS_KEYS = {
  all: [PREFIX] as const,
  list: (params: UsersListInput) => [PREFIX, 'list', params] as const,
  detail: (id: number) => [PREFIX, 'detail', id] as const,
};
```

## Index

```ts
export { useGetUsersList } from './list.get/useGetUsersList';
export type { UsersListInput, UsersListMapped } from './list.get/list.type';
export { USERS_KEYS } from './users.keys';
```

Nunca se exportan los services.
