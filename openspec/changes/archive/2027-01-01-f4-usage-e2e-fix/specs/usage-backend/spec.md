## MODIFIED Requirements

### Requirement: CORS para las apps
El backend SHALL permitir los orígenes `http://localhost:5194`, `5195`, `5196`, `5198` y `5199` y las cabeceras `content-type`, `x-session`, `x-request-id` y `authorization`.

#### Scenario: Origen permitido
- **WHEN** una petición llega con origen `http://localhost:5199` y `x-session` en el preflight
- **THEN** la respuesta permite ese origen y esa cabecera

#### Scenario: Origen ajeno
- **WHEN** llega una petición con origen `http://localhost:9`
- **THEN** la respuesta no incluye `access-control-allow-origin`

#### Scenario: Cabecera de trazado de la librería
- **WHEN** el preflight de un origen permitido pide la cabecera `x-request-id`
- **THEN** `access-control-allow-headers` la incluye
