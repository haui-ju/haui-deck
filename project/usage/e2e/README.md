# usage/e2e

Pruebas de navegador (Playwright) de las apps de i18n contra el backend `usage/nestjs` (`tests/backend.ts` fija escenarios y lee `GET /v1/control`) y de `usage/react` (backend simulado con `?scenario=`) y `usage/nextjs` (API real de la app, escenario con `/api/control`): estados, reintentos y su conteo exacto, `Retry-After`, timeout, error de red, cancelación, renovación de sesión, precarga del servidor y mutación bloqueada.

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala Playwright (los navegadores, una vez: `pnpm exec playwright install chromium`) |
| `pnpm test` | Levanta Vite (5199) y Next (5198, compilado) y corre los 60 casos (~3 min; `nextjs` va con `locale: es-ES`) |
| `HEADED=1 pnpm test` | Con el navegador visible y en cámara lenta |
| `npx playwright test -c playwright.i18n.config.ts` | Todo el e2e de i18n, sin ventana (66 casos, ~50 s). Levanta el backend (5197), `nextjs-url` (5196) y `turbo` (5194 y 5193) si no están corriendo; `react` (5199) y `nextjs` (5198) se reutilizan y deben estar en marcha |
| `… --project=react` (o `nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs`) | El guion común `tests/i18n-apps.spec.ts` de una app: idioma del backend, backend lento/roto, `xx`, `pt-BR`, guardar con `PATCH`, doble cambio, cookies corruptas (cookie) y redirección, guardado y 404 (URL). Cada caso usa un `sid` aleatorio: una sesión propia en el backend |
| `… --project=i18n-react`, `i18n-nextjs`, `i18n-url` | Las pruebas propias de `tests/i18n.spec.ts` y `tests/i18n-url.spec.ts`; el caso lento de Next usa el escenario `slow` del backend (sesión propia) |
| `npx playwright test -c playwright.adversarial.config.ts` | Pruebas adversariales de i18n (red lenta o caída, ráfagas, pestañas, cookies corruptas, iframe): 127 casos, 121 pasan y 6 son `test.fixme` (iframe de otro sitio, por la cookie `SameSite=Lax`, y slow 3G en `react`, que corre con Vite dev). ~3 min |
| `pnpm test:ui` | Lo mismo con la interfaz de Playwright |

Si las apps ya están levantadas en esos puertos, las reutiliza.
