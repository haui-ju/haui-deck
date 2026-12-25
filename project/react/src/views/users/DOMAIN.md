# Vista de usuarios

## Resumen

Lista paginada de usuarios con alta y baja. Una sola pantalla montada desde `App.tsx`, que tiene un botón «Alternar vista» para desmontarla (sirve para probar el reset del store). No confundir con un futuro detalle de usuario: `useGetUserDetail` y `useUpdateUser` existen en `core` pero ninguna vista los usa todavía.

## Modelo de negocio

- Un usuario tiene `id`, `name`, `email` (opcional) y `active` (el backend lo llama `estado`: `activo` | `baja`). La conversión está en `src/core/users/v2/list.get/mapUsersList.ts`.
- Un usuario dado de baja se muestra con «(baja)» pero sigue en la lista.

## Datos (API → pantalla)

```
GET /v2/users/list → getUsersList → mapUsersList → useGetUsersList → MainContentUsers
POST /v2/users     → createUser → useCreateUser → invalida USERS_KEYS.all → HeaderUsers
DELETE /v2/users/{id} → removeUser → useRemoveUser → invalida USERS_KEYS.all → MainContentUsers
```

| Capa | Archivo | Rol |
| --- | --- | --- |
| Query | `core/users/v2/list.get/useGetUsersList.ts` | Lista con `pnum` (desde 1) y `size` (2 en la vista, `PAGE_SIZE`) |
| Mutación | `core/users/v2/create.post/useCreateUser.ts` | Crea; `onSuccess` invalida las queries de `users` |
| Mutación | `core/users/v2/remove.delete/useRemoveUser.ts` | Elimina; `onSuccess` invalida |
| Keys | `core/users/v2/users.keys.ts` | `USERS_KEYS.all`, `list(params)`, `detail(id)` |

## Core referenciado

| Carpeta | Endpoint | Doc | Hook |
| --- | --- | --- | --- |
| `core/users/v2/list.get/` | `GET /v2/users/list` | `docs/endpoints/api/v2/users/list.get.md` | `useGetUsersList` |
| `core/users/v2/create.post/` | `POST /v2/users` | `docs/endpoints/api/v2/users.post.md` | `useCreateUser` |
| `core/users/v2/remove.delete/` | `DELETE /v2/users/{user_id}` | `docs/endpoints/api/v2/users/{user_id}.delete.md` | `useRemoveUser` |

## Montaje y árbol

`index.tsx` solo compone `HeaderUsers` y `MainContentUsers`. Estados de la lista: cargando («Cargando usuarios…»), error (`role="alert"`: «No se pudo cargar la lista») y datos.

## Store

| Campo | Escribe | Lee | Para qué | Reset |
| --- | --- | --- | --- | --- |
| `page` (`components/MainContentUsers/store/useUsersViewStore.ts`) | `setPage` (botones Anterior/Siguiente) | `MainContentUsers` | Página actual | Sí: `reset()` al desmontar, vía `useUsersView` |

## Superficies UI

- **Formulario de alta (`HeaderUsers`):** el botón «Crear usuario» está deshabilitado con el nombre vacío; mientras crea muestra «Cargando…»; si falla muestra «No se pudo crear el usuario» y conserva el texto. Dónde tocar: `components/HeaderUsers/index.tsx`.
- **Lista y paginación (`MainContentUsers`):** cada fila tiene «Eliminar <nombre>»; «Anterior» se deshabilita en la página 1 y «Siguiente» en la última (`ceil(total / PAGE_SIZE)`).

## Decisiones

| Decisión | Por qué | Alternativa descartada | Fuente |
| --- | --- | --- | --- |
| El alta usa un bloqueo `useRef` además del botón deshabilitado | `isPending` llega tarde al segundo clic de un doble clic rápido y creaba dos usuarios | Confiar solo en `isPending` | `project/pruebas/mvp1/playwright.md` R1-09 |
| `QueryClient` con `retry: 1` | El valor por defecto (3 reintentos) tarda ~7 s en mostrar el error | Dejar el default | `project/pruebas/mvp1/playwright.md` R1-10 |

## Preguntas abiertas

- Eliminar no pide confirmación: no hay ninguna fuente que diga si es intencional.
- No hay mensaje de éxito (Toast) en alta ni baja.

## Si me piden… → tocar

| Pedido | Archivo |
| --- | --- |
| Cambiar el tamaño de página | `components/MainContentUsers/index.tsx` (`PAGE_SIZE`) |
| Editar un usuario | Usar `useGetUserDetail` y `useUpdateUser` de `core/users/v2` (ya existen); falta la UI |
| Otro campo en la lista | `core/users/v2/list.get/list.type.ts` y `mapUsersList.ts`, luego la fila de `MainContentUsers` |
| Que la página sobreviva al salir de la vista | Quitar el `reset` de `components/MainContentUsers/hooks/useUsersView.ts` (rompe R-05 de Playwright) |

## Vecinos y no mezclar

Roles: `core/roles/v2` (`useGetRoleDetail`), sin vista.

Última revisión: deck-front-domain-doc (2026-12-23)
