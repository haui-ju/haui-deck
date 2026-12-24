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
