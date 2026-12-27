## ADDED Requirements

### Requirement: Estructura del core por servicio
`core.md` SHALL fijar `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/` con el alias de `services:` como primera carpeta, una carpeta por palabra del path sin versión ni parámetros, y los archivos fijos `input.type`, `input.mapper`, `output.type`, `output.mapper`, `dictionary`, `service`, `options`, `query` o `mutation` e `invalidate`; con `shared/keys.ts`, `queries.yml` e `index.ts` en cada carpeta con endpoints.

#### Scenario: Ruta de un GET de lista
- **WHEN** el servicio `config` expone `GET /v2/company/{companyId}/plants`
- **THEN** `core.md` indica la carpeta `core/config/company/v2/plants/list.get/`

#### Scenario: Dos backends, misma ruta
- **WHEN** `config` y `datamgt` exponen `/v1/users`
- **THEN** viven en `core/config/users/v1/` y `core/datamgt/users/v1/`

### Requirement: Acciones del core
`core.md` SHALL listar las acciones `list`, `single`, `detail`, `create`, `update`, `remove`, `exists` y las de formato (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`), y SHALL ordenar detener y preguntar cuando dos endpoints den la misma carpeta.

#### Scenario: Objeto sin id
- **WHEN** un GET sin `{id}` final devuelve un objeto
- **THEN** la acción es `single`, no `detail`

### Requirement: Reintentos y fases de vista
`core.md` y `state-and-data.md` SHALL establecer que los reintentos viven en React Query (`@haui-ju/query`), solo en el navegador, y que el estado de una vista sale de `useQueryFeedback`.

#### Scenario: Axios
- **WHEN** se lee `core.md`
- **THEN** dice que axios no reintenta

## MODIFIED Requirements

### Requirement: Política de pruebas
`code-quality.md` SHALL fijar que los tests viven junto al código en un `__test__/` por carpeta (no un archivo de test por archivo), que son obligatorios para mappers, libs y hooks con lógica, y que los flujos de pantalla se cubren con Playwright.

#### Scenario: Ruta de la prueba de un mapper
- **WHEN** existe `src/core/config/users/v1/list.get/input.mapper.ts`
- **THEN** su prueba está en `src/core/config/users/v1/list.get/__test__/input.mapper.test.ts`

### Requirement: El index lleva código
La regla SHALL establecer que `index` contiene el código de su componente o lib y que solo es barrel en cada carpeta de `core/` con endpoints y en colecciones de piezas independientes.

#### Scenario: Lib
- **WHEN** existe `lib/api/index.ts`
- **THEN** contiene la clase `Api` y no solo reexportaciones
