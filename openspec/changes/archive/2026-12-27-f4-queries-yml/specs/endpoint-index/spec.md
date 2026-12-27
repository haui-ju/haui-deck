## ADDED Requirements

### Requirement: queries.yml por carpeta
`index-endpoints.mjs` SHALL escribir un `queries.yml` en la carpeta padre de cada carpeta de endpoint del core, con una entrada por endpoint con `endpoint` (nombres reales de los parámetros), `service` (la primera carpeta bajo `paths.core`), `core`, `invalidates` solo si el endpoint importa `invalidate.ts` de otra carpeta, y `usedBy` (arreglo vacío si no lo usa nadie); con `--check` SHALL reportar como `stale` los que cambiarían sin escribirlos.

#### Scenario: Reparto por carpeta
- **WHEN** existen `core/config/company/v2/plants/list.get/` y `core/config/company/v2/plants/metrics/create.post/`
- **THEN** hay un `queries.yml` en `plants/` con `list.get` y otro en `plants/metrics/` con `create.post`, sin subir más de un nivel

#### Scenario: Invalidación
- **WHEN** `create.post/mutation.ts` importa `../../list.get/invalidate`
- **THEN** su entrada tiene `invalidates` con `core/config/company/v2/plants/list.get`

#### Scenario: Uso en vistas
- **WHEN** `views/plants/index.tsx` usa `useGetPlants`
- **THEN** `usedBy` de `list.get` contiene `src/views/plants/index.tsx`
