## MODIFIED Requirements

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
