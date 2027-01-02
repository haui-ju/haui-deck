# usage/e2e

Pruebas de navegador (Playwright) de las apps de i18n contra el backend `usage/nestjs` (`tests/backend.ts` fija escenarios y lee `GET /v1/control`) y de `usage/react` (backend simulado con `?scenario=`) y `usage/nextjs` (API real de la app, escenario con `/api/control`): estados, reintentos y su conteo exacto, `Retry-After`, timeout, error de red, cancelación, renovación de sesión, precarga del servidor y mutación bloqueada.

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala Playwright (los navegadores, una vez: `pnpm exec playwright install chromium`) |
| `pnpm test` | Levanta Vite (5199) y Next (5198, compilado) y corre los 60 casos (~3 min; `nextjs` va con `locale: es-ES`) |
| `HEADED=1 pnpm test` | Con el navegador visible y en cámara lenta |
| `npx playwright test -c playwright.i18n.config.ts` | Todo el e2e de i18n, sin ventana (88 casos que aplican y 94 que cada proyecto omite por su modo, ~1 min). Levanta el backend (5197), `nextjs-url` (5196) y `turbo` (5194 y 5193) si no están corriendo; `react` (5199) y `nextjs` (5198) se reutilizan y deben estar en marcha |
| `… --project=react` (o `nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs`) | El guion común `tests/i18n-apps.spec.ts` de una app: idioma del backend, backend lento/roto que se recupera, `xx`, `pt-BR`, guardar con `PATCH`, doble cambio, cookies corruptas (cookie) y redirección, guardado y 404 (URL), `nextjs` solo con cookie, pestañas, dos dispositivos con el mismo `sid`, volver a la pestaña (reloj de Playwright) y guardado pendiente (backend caído, `retrySave`, recarga, `online`). Cada caso usa un `sid` aleatorio: una sesión propia en el backend (sin `sid` las apps son el usuario simulado `usr_1`, compartido: por eso `tests/session.ts` da una sesión propia a los specs que no la fijan) |
| `… --project=i18n-react`, `i18n-nextjs`, `i18n-url` | Las pruebas propias de `tests/i18n.spec.ts` y `tests/i18n-url.spec.ts`; los casos lentos de Next usan turbo web (5194, con backend) y el escenario `slow` (sesión propia); `nextjs` (5198) es solo cookie |
| `npx playwright test -c playwright.adversarial.config.ts` | Pruebas adversariales de i18n (red lenta o caída, ráfagas, pestañas, cookies corruptas y de pendiente hostiles, canal entre pestañas, iframe de otro sitio con `sameSite: 'none'`): 135 pasan, 12 se omiten por el modo de la app y 1 es `test.fixme` (slow 3G en `react`, que corre con Vite dev). ~4 min |
| `npx playwright test -c playwright.broadcast.config.ts` | Sincronía entre pestañas por `@haui-ju/web` (`tests/broadcast.spec.ts`): carrito compartido (agregar, vaciar, pestaña nueva, ráfagas, cerrar y volver), hidratación en Next (el HTML del servidor trae 0, sin error de consola), idioma por broadcast en las apps de cookie (también con el backend lento), modo URL (cada pestaña va por su cuenta), vuelta atrás y `pageshow` persistido. Sin `webServer`: deben estar levantados el backend (5197), `react` (5199), `nextjs` (5198), `nextjs-url` (5196) y `turbo` (5194 y 5193). Un proyecto por app: `--project=react` (`nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs`) |
| `pnpm test:ui` | Lo mismo con la interfaz de Playwright |

Si las apps ya están levantadas en esos puertos, las reutiliza.
