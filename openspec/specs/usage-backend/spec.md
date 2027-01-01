# usage-backend Specification

## Purpose

TBD - created by archiving change f4-backend-i18n. Update Purpose after archive.

## Requirements

### Requirement: Sesión por cabecera
El backend SHALL mantener el estado en memoria por sesión, identificada por la cabecera `x-session`; sin ella, la sesión es `anon`.

#### Scenario: Sesiones aisladas
- **WHEN** la sesión `a` guarda el idioma `it` y la sesión `b` pide `GET /v1/me`
- **THEN** `b` recibe `locale: null`

#### Scenario: Sin cabecera
- **WHEN** se pide `GET /v1/control` sin `x-session`
- **THEN** la respuesta indica `session: "anon"`

### Requirement: Leer el usuario
`GET /v1/me` SHALL devolver `{ name, locale }`, con `locale` en `null` hasta que se guarde uno.

#### Scenario: Idioma inicial
- **WHEN** una sesión nueva pide `GET /v1/me`
- **THEN** responde 200 con `locale: null`

### Requirement: Guardar el idioma
`PATCH /v1/me/locale` SHALL guardar el idioma si está en `es`, `en`, `it`, `ja`, `pt` y devolver `{ locale }`.

#### Scenario: Idioma válido
- **WHEN** se envía `{ "locale": "it" }`
- **THEN** responde 200 con `{ "locale": "it" }` y `GET /v1/me` lo devuelve

#### Scenario: Idioma inválido
- **WHEN** se envía `{ "locale": "xx" }`
- **THEN** responde 400 y no cambia el idioma guardado

### Requirement: Escenarios de control
`POST /v1/control` SHALL fijar el escenario de `GET /v1/me` de la sesión (`ok`, `slow`, `fail`, `bad-locale`, `region`) y `GET /v1/control` SHALL devolver el estado y el conteo de llamadas.

#### Scenario: Escenario fail
- **WHEN** el escenario es `fail` y se pide `GET /v1/me`
- **THEN** responde 500

#### Scenario: Escenario bad-locale
- **WHEN** el escenario es `bad-locale` y se pide `GET /v1/me`
- **THEN** devuelve `locale: "xx"`

#### Scenario: Escenario region
- **WHEN** el escenario es `region` y se pide `GET /v1/me`
- **THEN** devuelve `locale: "pt-BR"`

#### Scenario: Escenario slow
- **WHEN** el escenario es `slow` con `ms: 400` y se pide `GET /v1/me`
- **THEN** responde 200 después de al menos 400 ms (10000 si no se dio `ms`)

#### Scenario: Escenario inválido
- **WHEN** se envía `{ "scenario": "nope" }`
- **THEN** responde 400

#### Scenario: Conteo de llamadas
- **WHEN** la sesión hizo tres `GET /v1/me` y un `PATCH /v1/me/locale` válido
- **THEN** `GET /v1/control` devuelve `calls: { me: 3, locale: 1 }`

### Requirement: Contenido lento o roto
`GET /v1/slow?ms=` SHALL responder tras `ms` y dejar de esperar si el cliente corta la petición; `GET /v1/fail?status=` SHALL responder con ese estado (500 por defecto).

#### Scenario: Corte de slow
- **WHEN** el cliente aborta `GET /v1/slow?ms=5000` a los 150 ms
- **THEN** el servidor libera la espera y sigue atendiendo peticiones

#### Scenario: Fallo con estado
- **WHEN** se pide `GET /v1/fail?status=503`
- **THEN** responde 503

### Requirement: CORS para las apps
El backend SHALL permitir los orígenes `http://localhost:5194`, `5195`, `5196`, `5198` y `5199` y la cabecera `x-session`.

#### Scenario: Origen permitido
- **WHEN** una petición llega con origen `http://localhost:5199` y `x-session` en el preflight
- **THEN** la respuesta permite ese origen y esa cabecera

#### Scenario: Origen ajeno
- **WHEN** llega una petición con origen `http://localhost:9`
- **THEN** la respuesta no incluye `access-control-allow-origin`
