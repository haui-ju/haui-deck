---
paths:
  - 'src/core/**/*.{ts,tsx}'
  - 'packages/*/src/core/**/*.{ts,tsx}'
---

# core — reflejo del backend

`core/` no sigue a las features: refleja los endpoints. Lo que un endpoint expone se escribe una vez y las vistas lo consumen.

## Estructura

```
core/<resource>/<version>/
  <action>.<method>/
    <verb><Resource>.ts        service (HTTP)
    use<Verb><Resource>.ts     query (GET) o mutación
    <action>.type.ts           Input / Output / Mapped
    map<Thing>.ts              mapper (+ __test__/ si no es trivial)
  <resource>.keys.ts           query keys del recurso
  DOMAIN.md                    opcional: reglas de negocio del backend
  index.ts                     solo queries y tipos, nunca services
```

- Cada archivo se llama como su símbolo (`getUsersList.ts`, `useGetUsersList.ts`, `mapUsersList.ts`); solo `*.type.ts` y `*.keys.ts` llevan nombre de rol.
- Un endpoint = una carpeta; su contrato es `docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md`.
- `<resource>` y `<version>` salen del backend: `<resource>` es el último segmento estático antes del parámetro final, sin el prefijo `company/{companyId}` (`/v2/users/list` → `users/v2/`; `/v2/company/{companyId}/roles/{roleId}` → `roles/v2/`). `<action>` es un verbo semántico (`list`, `detail`, `create`, `update`, `remove`).
- Un endpoint usado por 20 vistas vive una vez en `core`; ninguna feature es dueña de un endpoint.

## Reglas

- **El service llama con el path literal y versión** (`Api.get('/v2/users/list')`): de ahí sale la traza (`endpoint-find`). Sin paths armados dinámicamente salvo `${param}`.
- Las vistas consumen **queries/mutaciones**, nunca services ni `Api` directo. Los services usan `Api` (`lib/api`, clase estática).
- El service devuelve datos **mapeados**; los nombres del backend viven solo en `Output` y en el mapper.
- Las mutaciones invalidan las keys del recurso en `onSuccess`; el feedback (Toast) lo pone la vista.
- No se inventan campos: el `.md` del endpoint manda. Si el backend cambió, se regenera el doc primero.
- Un mapper no trivial lleva test; mocks de payload reales solo locales (gitignored).
- Un recurso con reglas de negocio no obvias tiene `DOMAIN.md`; se lee antes de editar (hook).
- Al editar `core/`, un hook regenera `docs/endpoints/index.yml` y `pending.yml`; no se abren completos, se consultan con `endpoint-find`.

## Skills

`/deck-front-endpoint-doc` (contrato) → `/deck-front-core-make` (carpeta) → `/deck-front-endpoint-index` (traza) · `/deck-front-domain-doc` (DOMAIN.md).
