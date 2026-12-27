---
paths:
  - 'src/core/**/*.{ts,tsx}'
  - 'packages/*/src/core/**/*.{ts,tsx}'
---

# core — reflejo del backend

`core/` no sigue a las features: refleja los endpoints. Lo que un endpoint expone se escribe una vez y las vistas lo consumen. El diseño completo con ejemplos está en `docs/usage/core.usage.md`.

## Estructura

```
core/
  instances/                         una instancia de axios por servicio (la escribe el proyecto)
  <servicio>/<raíz>/<versión>/       servicio = alias de `services:` en config.yaml
    <palabra>/…                      una carpeta por palabra del path (verbos incluidos)
      <acción>.<método>/             un endpoint = una carpeta
        input.type.ts  input.mapper.ts  output.type.ts  output.mapper.ts
        dictionary.ts  service.ts  options.ts  query.ts | mutation.ts  invalidate.ts
        __test__/                    prueba de cada mapper
      shared/keys.ts                 query keys (privadas del core)
      queries.yml                    traza del endpoint (generado)
      index.ts                       API pública de la carpeta
```

- La primera carpeta es el servicio (kebab-case, igual que en `docs/endpoints/<servicio>/`); dos backends con la misma ruta no chocan.
- Una carpeta por palabra del path, sin la versión ni los `{params}`. Raíz = primer segmento, versión justo después; la acción va dentro de la última palabra. Versión: `v1`, `v1.2` o una fecha; si no hay, `unversioned`. Un prefijo global (`/api`) no es carpeta.
- Acciones: `list` (GET sin `{id}` final, arreglo), `single` (GET sin `{id}` final, objeto), `detail` (GET con `{id}` final), `create` (POST), `update` (PUT/PATCH), `remove` (DELETE), `exists` (HEAD), y por formato de respuesta `file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`. Query: GET y HEAD; mutación: el resto y `file`.
- Si dos endpoints dan la misma carpeta o no hay acción clara (`list-by-plant`, `remove-many`), el generador se detiene, propone el nombre y pregunta; nunca pisa.
- **input = lo que manda el backend; output = lo que enviamos.** Los tipos van separados: `X…` antes del mapper y `X…Mapped` después; un mapper existe solo si hay algo que traducir.
- Un `index.ts` por carpeta con endpoints; el padre re-exporta al hijo (`export * from './metrics'`). `shared/` y `queries.yml` viven en esa misma carpeta, nunca más arriba de un nivel.
- Un endpoint usado por 20 vistas vive una vez en `core`; ninguna feature es dueña de un endpoint. El contrato es `docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md`.

## Reglas

- **El service llama con el path literal y versión** (`configApi.get('/v2/users/list')`): de ahí sale la traza. Sin paths armados salvo `${param}`.
- Las vistas consumen **hooks y options**, nunca services ni la instancia directo. Los services usan la instancia de su servicio (`core/instances`, de `@haui-ju/api`).
- El service devuelve datos **mapeados**; los nombres del backend viven solo en `input.type` y en el mapper.
- Una mutación invalida con el `invalidate.ts` del recurso afectado y usa `useLockedMutation` (`@haui-ju/query/react`); el feedback (Toast) lo pone la vista.
- Los reintentos de las queries viven en React Query (`@haui-ju/query`): solo en el navegador, máximo 5, no en el servidor ni en las mutaciones. Axios no reintenta.
- El estado de una vista sale de `useQueryFeedback(query)` (`loading | retrying | error | empty | ready`), un archivo por fase junto al `index.tsx`.
- Todo mapper lleva su prueba en el `__test__/` de su carpeta; los payloads reales se guardan solo en local (gitignored).
- Un recurso con reglas de negocio no obvias tiene `DOMAIN.md`; se lee antes de editar (hook).
- La traza y el contrato se usan según `endpoint-trace.md`.
