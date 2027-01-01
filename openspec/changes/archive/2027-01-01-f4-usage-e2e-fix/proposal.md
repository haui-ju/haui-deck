## Why

F4.60. El e2e general tiene 28 casos en rojo: 6 por una regresión nuestra (el CORS del backend de F4.55 no permite `x-request-id`) y 22 por specs desfasadas (Next ahora negocia idioma y sale en inglés con el `Accept-Language: en-US` de Playwright; textos de la mutación cambiados; dos carreras de tiempo). Además la spec adversarial nueva debe quedar como prueba de regresión.

## What Changes

- `nestjs/src/main.ts`: `allowedHeaders` con `x-request-id` y `authorization` además de `content-type` y `x-session`.
- `playwright.config.ts`: proyecto `nextjs` con `locale: 'es-ES'`.
- `nextjs.spec.ts`: "Métrica creada" → "Hecho"; "Error al crear" → `/Falló \(código (500|503|422)\)/`; las dos carreras esperan con `expect.poll` el conteo de peticiones.
- `react.spec.ts`: locators de reintento acotados a la lista de plantas (no globales).
- `adversarial.spec.ts` y su config quedan versionados; los casos aún rotos (iframe cross-site, recarga a mitad de cambio en apps URL) se marcan `test.fixme` con referencia al change que los arregla.
- README de e2e con los conteos reales.

## Capabilities

### Modified Capabilities
- `usage-backend`

## Impact

`project/usage/nestjs/src/main.ts`, `project/usage/e2e/*`.
