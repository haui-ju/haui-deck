# Plantillas de core

Código de partida para `deck-front-core-make`. Las reglas (estructura, nombres, qué consume cada capa) están en `core.md` y `code-quality.md` del proyecto; aquí solo hay plantillas y ejemplos. Los services usan la librería `Api` (`lib/api`, plantilla en `assets/lib/api/index.ts.tmpl`; se copia si el proyecto no la tiene). Ajusta los alias al proyecto.

TOC: [Estructura de ejemplo](#estructura-de-ejemplo) · [Service](#service) · [Query](#query-get) · [Mutación](#mutación) · [Types](#types) · [Mapper](#mapper) · [Prueba del mapper](#prueba-del-mapper) · [Keys](#keys) · [Index](#index)

## Estructura de ejemplo

`GET /v2/users/list` → `core/users/v2/list.get/{getUsersList,useGetUsersList,mapUsersList}.ts` y `list.type.ts`, más `core/users/v2/users.keys.ts` e `index.ts`. La estructura completa y la regla de nombres están en `core.md`.

## Nombre del recurso en paths anidados

La regla de `<recurso>` está en `core.md`. Ejemplos:

| Endpoint | Carpeta |
| --- | --- |
| `GET /v2/users/list` | `core/users/v2/list.get/` |
| `GET /v2/company/{companyId}/roles/{roleId}` | `core/roles/v2/detail.get/` |
| `PUT /v2/company/{companyId}/roles/{roleId}` | `core/roles/v2/update.put/` |
| `GET /v2/company/{companyId}/production-scenarios/{scenarioId}/plan-gantt` | `core/production-scenarios/v2/plan-gantt.get/` |

Si la carpeta resultante ya pertenece a un path distinto (dos padres con un hijo del mismo nombre), se pregunta al usuario antes de crear archivos.

## Service

```ts
import { Api } from '@lib/api';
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
import { USERS_KEYS } from '@core/users/v2/users.keys';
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
import { USERS_KEYS } from '@core/users/v2/users.keys';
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

## Prueba del mapper

Va en el `__test__/` de la carpeta del mapper (regla de pruebas en `code-quality.md`).

```ts
// core/users/v2/list.get/__test__/mapUsersList.test.ts
import { describe, expect, it } from 'vitest';
import mapUsersList from '@core/users/v2/list.get/mapUsersList';

describe('mapUsersList', () => {
  it('traduce los campos del backend', () => {
    const mapped = mapUsersList({ data: [{ usuarioId: 1, nombre: 'Ana' }], totalCount: 1 });
    expect(mapped).toEqual({ items: [{ id: 1, name: 'Ana' }], total: 1 });
  });
});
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
