# endpoint-index Specification

## Purpose

Trazar cada endpoint entre código de `core`, documentos y vistas (F1.11).

## Requirements

### Requirement: Emparejar service con doc
El sistema SHALL leer del código de `core` las llamadas `.<método>('<path>')` y emparejarlas con `<endpointDocs>` por método y forma del path (los `{param}` y `${expr}` son comodines).

#### Scenario: Path literal
- **WHEN** un service llama `api.get('/v2/users/list')` y existe `api/v2/users/list.get.md`
- **THEN** la entrada `GET /v2/users/list` tiene `doc: api/v2/users/list.get.md`

#### Scenario: Path con parámetro
- **WHEN** un service llama `` api.get(`/v2/users/${id}`) `` y existe `api/v2/users/{id}.get.md`
- **THEN** la entrada es `GET /v2/users/{param}` con ese doc

### Requirement: Hooks y vistas
El sistema SHALL asociar a cada endpoint los hooks `export const useXxx` de su misma carpeta y las vistas (archivos fuera de `core`) que los usan.

#### Scenario: Vista que usa el hook
- **WHEN** `src/views/users/index.tsx` usa `useGetUsersList`
- **THEN** la entrada de `GET /v2/users/list` lista ese archivo en `views`

### Requirement: Pendientes y sin cobertura
El sistema SHALL listar en `pending.yml` los endpoints llamados en core sin doc y marcar como sin cobertura los docs sin código en core.

#### Scenario: Llamada sin doc
- **WHEN** core llama `POST /v2/users` y no existe su doc
- **THEN** aparece en `pending.yml`

#### Scenario: Doc sin core
- **WHEN** existe `orders/list.get.md` y ningún service lo llama
- **THEN** `--uncovered` lo lista

### Requirement: Salida generada
El sistema MUST escribir `index.yml` y `pending.yml` con cabecera de archivo generado, soportar `--check` (sale 1 si algo cambiaría) y fallar con mensaje claro si `paths.core` es `null`.

#### Scenario: Sin core configurado
- **WHEN** `paths.core` es `null`
- **THEN** el comando termina con error que menciona `paths.core`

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

### Requirement: Hook de refresco instalado por front
La skill `deck-front-endpoint-index` SHALL instalar el hook `haui-refresh-index.mjs` y registrarlo en `.claude/settings.json` con el comando protegido, de forma idempotente, migrando el comando antiguo si existe.

#### Scenario: Instalación idempotente
- **WHEN** se ejecuta `install-hook.mjs` dos veces
- **THEN** la primera registra 1 entrada y la segunda 0

#### Scenario: Regeneración al editar core
- **WHEN** se edita un `.ts` dentro de `paths.core` y el hook está instalado
- **THEN** se regeneran `index.yml` y `pending.yml`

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
