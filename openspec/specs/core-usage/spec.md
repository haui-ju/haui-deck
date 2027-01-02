# core-usage Specification

## Purpose

Ejemplos de uso del core en `project/usage` y comprobación de los docs de uso (F4.20).

## Requirements

### Requirement: Core de ejemplo en las apps de uso
`project/usage/react` y `project/usage/nextjs` SHALL tener `src/core/config/company/v2/plants/` con `list.get/` y `metrics/create.post/`, una instancia `configApi` que responde un backend simulado y `src/views/plants/` con `index.tsx`, `loading.tsx`, `retrying.tsx`, `error.tsx` y `empty.tsx`.

#### Scenario: Comprobaciones
- **WHEN** se ejecutan `pnpm typecheck`, `pnpm lint` y `pnpm format:check` en cada app
- **THEN** terminan sin errores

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

### Requirement: Docs de uso vigentes
`tests/docs/usage.test.mjs` SHALL fallar si un doc de `docs/usage/` tiene un bloque de código sin cerrar, un enlace relativo roto, una ruta `core/<recurso>/…` sin carpeta de servicio o una fila «Abierto» en `core.usage.md`.

#### Scenario: Ruta sin servicio
- **WHEN** `core.usage.md` contiene `core/company/v2/plants`
- **THEN** el test falla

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

### Requirement: Sincronía entre pestañas en las apps de uso
Las apps `react`, `nextjs`, `nextjs-url` y `turbo` SHALL depender de `@haui-ju/web` (`link:`), montar `src/providers/I18nAppProvider.tsx` en `src/main.tsx` o en el layout raíz, declarar los alias `@providers/*`, `@web/*` y `@broadcast-state/*` en `tsconfig.json`, y tener `src/web/broadcast-channel/{channels.type,config}.ts` cargado desde `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next). Las apps con idioma en cookie MUST pasar `broadcast` a i18n; las de idioma en URL MUST NOT cambiar por eso.

#### Scenario: App de cookie
- **WHEN** se abren dos pestañas de `react` en `http://localhost:5199` y se elige `en` en una
- **THEN** la otra pasa a inglés sin recargar, y una pestaña nueva abre ya en inglés

#### Scenario: App de URL
- **WHEN** se elige `en` en una pestaña de `nextjs-url` (`http://localhost:5196/es`)
- **THEN** la URL de las demás pestañas sigue en `/es`

### Requirement: Carrito compartido de ejemplo
`react`, `nextjs`, `nextjs-url` y `turbo/apps/web` SHALL tener un `sharedState` `shop/cart` en `src/broadcast-state/cartState.ts` declarado en `src/web/broadcast-channel/channels.type.ts`, un contador en la navegación (`useSharedState`, `data-testid="cart-count"`) y botones `cart-add` y `cart-empty`, con sus textos en todos los idiomas de la app.

#### Scenario: Agregar y vaciar
- **WHEN** se agrega dos veces en la pestaña A con B abierta, y luego se vacía en B
- **THEN** A y B muestran 2 y después 0, y una pestaña C abierta después de agregar muestra el valor actual

#### Scenario: Hidratación en Next
- **WHEN** se abre una pestaña nueva de una app Next con el carrito en 3
- **THEN** el HTML del servidor trae 0, no hay error de hidratación en la consola y la pestaña acaba mostrando 3

### Requirement: Pruebas de navegador de la sincronía
`project/usage/e2e/tests/broadcast.spec.ts` (`playwright.broadcast.config.ts`) SHALL cubrir el carrito, la hidratación en Next, el idioma por broadcast, el modo URL y el regreso a una pestaña (`pageshow`).

#### Scenario: Corrida completa
- **WHEN** se ejecuta `npx playwright test -c playwright.broadcast.config.ts --repeat-each 3` con las apps levantadas
- **THEN** pasan todos los casos que aplican a cada app
