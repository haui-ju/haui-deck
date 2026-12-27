# endpoint-index Specification

## Purpose

Trazar cada endpoint entre código de `core`, documentos y vistas (F1.11).

## Requirements

### Requirement: Emparejar service con doc
El sistema SHALL leer del código de `core` las llamadas `.<método>('<path>')` y emparejar cada endpoint de los `queries.yml` con `<endpointDocs>` por método y forma del path (los `{param}` y `${expr}` son comodines); `endpoint-find` SHALL mostrar el `doc` emparejado.

#### Scenario: Path literal
- **WHEN** un service llama `api.get('/v2/users/list')` y existe `api/v2/users/list.get.md`
- **THEN** la entrada `GET /v2/users/list` tiene `doc: api/v2/users/list.get.md`

#### Scenario: Path con parámetro
- **WHEN** un service llama `` api.get(`/v2/users/${id}`) `` y existe `api/v2/users/{id}.get.md`
- **THEN** la entrada es `GET /v2/users/{id}` con ese doc

### Requirement: Hooks y vistas
El sistema SHALL asociar a cada endpoint las vistas (archivos fuera de `core`) que usan los hooks `export const useXxx` de su misma carpeta y lo que su `index.ts` exporta, y escribirlas en `usedBy` de su `queries.yml`.

#### Scenario: Vista que usa el hook
- **WHEN** `src/views/users/index.tsx` usa `useGetUsersList`
- **THEN** `usedBy` de `GET /v2/users/list` lista ese archivo

### Requirement: Pendientes y sin cobertura
`endpoint-find --pending` SHALL listar los endpoints de los `queries.yml` sin doc y `--uncovered` los docs sin ninguna entrada en el core; ambos se calculan al consultar y MUST NOT escribir archivos.

#### Scenario: Llamada sin doc
- **WHEN** core llama `POST /v2/users` y no existe su doc
- **THEN** `--pending` lo lista y no existe `pending.yml`

#### Scenario: Doc sin core
- **WHEN** existe `orders/list.get.md` y ningún service lo llama
- **THEN** `--uncovered` lo lista

### Requirement: Salida generada
El sistema MUST escribir solo los `queries.yml` (uno por carpeta padre de carpetas de endpoint), soportar `--check` (sale 1 si algo cambiaría), MUST NOT escribir `index.yml` ni `pending.yml`, y fallar con mensaje claro si `paths.core` es `null`.

#### Scenario: Sin core configurado
- **WHEN** `paths.core` es `null`
- **THEN** el comando termina con error que menciona `paths.core`

#### Scenario: Sin índice global
- **WHEN** se ejecuta el índice sobre un proyecto con endpoints
- **THEN** no existe `docs/endpoints/index.yml` ni `docs/endpoints/pending.yml`

### Requirement: Errores de configuración explícitos
El sistema MUST fallar con un mensaje que nombre el problema cuando `config.yaml` no es YAML válido o `paths.core` no existe, sin mostrar trazas internas.

#### Scenario: paths.core inexistente
- **WHEN** `paths.core` vale `nope/core` y esa carpeta no existe
- **THEN** el error dice `paths.core no existe: nope/core`

### Requirement: Llamadas no reconocibles
El sistema SHALL listar en `unrecognized` (`archivo:línea`) las llamadas `Api.<método>(…)` cuyo primer argumento no es un path literal.

#### Scenario: Path en variable
- **WHEN** un service llama `Api.get(URL)`
- **THEN** `unrecognized` contiene `archivo:línea` de esa llamada

### Requirement: Raíz del proyecto
Los comandos SHALL ejecutarse sobre la raíz del proyecto (`CLAUDE_PROJECT_DIR`, o el ancestro con `.haui-deck`, o con `.git`) aunque se invoquen desde un subdirectorio.

#### Scenario: Desde un subdirectorio
- **WHEN** se ejecuta desde `src/views/users`
- **THEN** no se crea `.claude/` ni `.haui-deck/` en ese subdirectorio

### Requirement: Configuración propia opcional
`paths.core` y `paths.endpointDocs` SHALL ser claves opcionales del config que define esta skill; sin ellas se usan `src/core` y `docs/endpoints`.

#### Scenario: Sin claves
- **WHEN** el config no tiene `paths`
- **THEN** el índice usa `src/core` y `docs/endpoints`

### Requirement: Escribir solo con rutas aprobadas
`index-endpoints` SHALL negarse a escribir `index.yml` y `pending.yml` mientras `paths.approved` no sea `true` (o falte el config), pidiendo `/deck-core-init`; `--check` y la búsqueda SHALL seguir funcionando; el hook `refresh-index` SHALL no hacer nada con las rutas sin aprobar.

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `index-endpoints`
- **THEN** termina con error que menciona `/deck-core-init` y no crea `docs/`

#### Scenario: Hook sin aprobar
- **WHEN** el hook corre con las rutas sin aprobar
- **THEN** sale sin regenerar nada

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
