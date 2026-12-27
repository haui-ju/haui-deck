## ADDED Requirements

### Requirement: Backend de pruebas en usage/nextjs
`usage/nextjs` SHALL exponer `GET /api/config/v2/company/{companyId}/plants` y `POST …/plants/metricts` y `GET /api/control?scenario=<nombre>[&delay=ms][&retryAfter=s]`, que cambia el escenario, reinicia los contadores y devuelve `hits`, `aborted` y las últimas cabeceras; los escenarios SHALL incluir `ok`, `empty`, `slow`, `hang`, `flaky`, `auth`, `expired`, `badjson`, `429`, `429-long` y los estados 400, 403, 404, 409, 422, 500, 502, 503 y 504.

#### Scenario: Cambiar de escenario
- **WHEN** se pide `/api/control?scenario=503`
- **THEN** el siguiente `GET` a `plants` responde 503 y `hits.GET` vale 1 tras esa petición

#### Scenario: Retry-After
- **WHEN** el escenario es `429` con `retryAfter=2`
- **THEN** la respuesta lleva la cabecera `Retry-After: 2`

### Requirement: Pruebas de navegador
`project/usage/e2e` SHALL correr con `pnpm test` los casos de Playwright de `usage/react` y `usage/nextjs`, y MUST afirmar el número exacto de peticiones: el servidor hace 1 con el backend caído, el cliente hace 1 intento y hasta 5 reintentos solo en 429, 502, 503, 504, timeout y red, y ninguno en 400, 403, 404, 409, 422 y 500.

#### Scenario: Reintentos del cliente
- **WHEN** el backend responde 503 siempre y se abre `/plants`
- **THEN** la vista pasa por «Reintentando (5 de 5)» y el backend recibió 7 peticiones (1 del servidor y 6 del cliente)

#### Scenario: Doble clic
- **WHEN** se hace doble clic en «Crear métrica»
- **THEN** el backend recibe un solo POST y la lista se vuelve a pedir

## MODIFIED Requirements

### Requirement: Precarga en el servidor sin esperar al backend
`/plants` en `usage/nextjs` SHALL entregar la lista ya cargada cuando el backend responde, sin que el cliente la vuelva a pedir, y cuando el backend falla (500, 503, 502, 504, 429 o 401) MUST responder de inmediato con la fase `loading` y exactamente una petición, sin reintentar en el servidor; con `hang` SHALL cortar a los 3 s por el timeout de la instancia.

#### Scenario: Backend correcto
- **WHEN** el escenario es `ok` y se pide `/plants`
- **THEN** el HTML contiene `Planta Norte` y `hits.GET` vale 1 aunque pase tiempo

#### Scenario: Lista vacía
- **WHEN** el escenario es `empty`
- **THEN** el HTML contiene `Sin plantas`

#### Scenario: Backend caído
- **WHEN** el escenario es `503`
- **THEN** el HTML contiene `Cargando…`, la respuesta tarda menos de 5 segundos y `hits.GET` vale 1
