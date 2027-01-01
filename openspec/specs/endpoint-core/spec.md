# endpoint-core Specification

## Purpose

Cómo `/deck-front-endpoint core` decide la carpeta, la acción y el hook del core de un endpoint y detecta choques (F4.19).

## Requirements

### Requirement: Una carpeta por endpoint
`plan-folder.mjs` SHALL devolver `<core>/<servicio>/<raíz>/<versión>/<palabras>/<acción>.<método>` con una carpeta por palabra estática del path, sin versión ni parámetros, la versión justo después de la raíz y `unversioned` si no hay.

#### Scenario: GET de lista
- **WHEN** el servicio `config` expone `GET /v2/company/{companyId}/plants` y devuelve un arreglo
- **THEN** la carpeta es `src/core/config/company/v2/plants/list.get`

#### Scenario: Verbo como carpeta
- **WHEN** se planifica `POST /v1/users/{id}/activate`
- **THEN** la carpeta es `src/core/config/users/v1/activate/create.post`

### Requirement: Acción por método y respuesta
La acción SHALL ser `detail` con `{id}` final, `list` con un arreglo y `single` con un objeto en un GET sin `{id}`, `create` en POST, `update` en PUT y PATCH, `remove` en DELETE, `exists` en HEAD y el nombre del formato (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`) cuando el GET no es JSON; `stream` y OPTIONS MUST rechazarse con un error.

#### Scenario: Objeto sin id
- **WHEN** `GET /v1/me` devuelve un objeto
- **THEN** la acción es `single`

#### Scenario: Descarga
- **WHEN** `GET /v1/reports/export` devuelve un archivo
- **THEN** la acción es `file`, el hook es `mutation` y el `responseType` es `blob`

### Requirement: Choques
Si otro endpoint ocupa la carpeta (según `queries.yml` o, sin él, la carpeta en disco), el script SHALL reportar `collision` con el endpoint que la ocupa y una propuesta `<acción>-by-<param>` (o `<acción>-many` en DELETE, PATCH y PUT sin parámetro), y la skill MUST detenerse y preguntar sin sobrescribir.

#### Scenario: Choque con un hermano
- **WHEN** existe `GET /v2/company/{companyId}/plants/metrics` y se planifica `GET /v2/company/{companyId}/plants/{plantId}/metrics`
- **THEN** `collision.proposal` es `src/core/config/company/v2/plants/metrics/list-by-plant.get`

### Requirement: Reuso
Si el mismo servicio, método y path ya están en un `queries.yml`, el script SHALL devolver `existing: true` con la carpeta registrada.

#### Scenario: Regeneración
- **WHEN** `GET /v1/users` ya está registrado en `core/config/users/v1/queries.yml`
- **THEN** `existing` es `true` y no hay `collision`

### Requirement: El doc es el contrato
La skill MUST NOT inventar campos fuera del documento del endpoint y SHALL detenerse con `Ejecuta /deck-front-endpoint-doc` si no existe.

#### Scenario: Doc inexistente
- **WHEN** no existe el `.md` del endpoint
- **THEN** responde `Ejecuta /deck-front-endpoint-doc` y no crea archivos

### Requirement: Path literal en el service
El service SHALL llamar a la instancia del servicio con el path literal incluida la versión, para que la traza lo lea.

#### Scenario: Traza tras crear
- **WHEN** se crea un endpoint y se corre el índice
- **THEN** el endpoint no aparece en `pending`

### Requirement: Core en el paquete compartido de Turborepo
Con `workspace` en `.haui-deck/config.yaml`, `plan-folder.mjs` SHALL planificar la carpeta bajo `<packages.core>/src` (relativa a la raíz del monorepo), SHALL devolver `import` con el módulo desde el que las vistas importan (`@repo/core/<servicio>/<raíz>/<versión>/…`; en una app normal, `@core/…`) y MUST fallar nombrando la app si `--app` no está en `workspace.apps`. Sin `packages.core`, SHALL imprimir `{ missing, suggestion }` en lugar de un error de texto.

#### Scenario: Carpeta en packages/core
- **WHEN** el servicio `users` expone `GET /v2/users/list` (arreglo) y se ejecuta `plan-folder.mjs --app web` desde `apps/web`
- **THEN** `folder` es `packages/core/src/users/users/v2/list/list.get` e `import` es `@repo/core/users/users/v2/list`

#### Scenario: App normal
- **WHEN** el config no tiene `workspace`
- **THEN** `folder` empieza por `src/core/users/` e `import` por `@core/users/`

#### Scenario: App inexistente
- **WHEN** se ejecuta con `--app nada`
- **THEN** termina con error que nombra `nada` y lista las apps

#### Scenario: Ruta que falta
- **WHEN** hay `workspace` y el config no tiene `packages.core`
- **THEN** el error es un JSON con `missing: "core"` y `suggestion: "packages/core"`

### Requirement: Paquete del core y dependencia de la app
`core-package.mjs` SHALL informar, en un Turborepo, si falta `packages/core/package.json` y la dependencia `"@repo/core": "workspace:*"` en el `package.json` de la app resuelta; solo con `--write` SHALL crear el primero (`name` `@repo/core`, `private`, `type` `module`, `exports` `{ "./*": "./src/*/index.ts" }`) y agregar la dependencia conservando las demás, sin repetir nada si ya existe. En una app normal SHALL devolver `applies: false` sin escribir.

#### Scenario: Solo informar
- **WHEN** se ejecuta sin `--write` con `app: web`
- **THEN** informa `core.status` `missing` y `dependency.status` `missing` y no existe `packages/core/package.json`

#### Scenario: Escribir con aprobación
- **WHEN** se ejecuta con `--write` con `app: web`
- **THEN** existe `packages/core/package.json` con `@repo/core` y `apps/web/package.json` declara `@repo/core` como `workspace:*` sin perder `next`; `apps/admin/package.json` no cambia

#### Scenario: Repetir
- **WHEN** se repite con `--write`
- **THEN** `written` está vacío
