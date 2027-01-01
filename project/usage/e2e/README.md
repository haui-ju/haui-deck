# usage/e2e

Pruebas de navegador (Playwright) de `usage/react` (backend simulado con `?scenario=`) y `usage/nextjs` (API real de la app, escenario con `/api/control`): estados, reintentos y su conteo exacto, `Retry-After`, timeout, error de red, cancelación, renovación de sesión, precarga del servidor y mutación bloqueada.

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala Playwright (los navegadores, una vez: `pnpm exec playwright install chromium`) |
| `pnpm test` | Levanta Vite (5199) y Next (5198, compilado) y corre los 56 casos (~3 min) |
| `HEADED=1 pnpm test` | Con el navegador visible y en cámara lenta |
| `npx playwright test -c playwright.i18n.config.ts` | Solo las pruebas de i18n (9 casos, ~30 s, sin ventana). No levanta nada: necesita `usage/react` (5199) y `usage/nextjs` (5198) ya corriendo; en Next usa el `resolve` lento de `src/i18n/config.ts` |
| `pnpm test:ui` | Lo mismo con la interfaz de Playwright |

Si las apps ya están levantadas en esos puertos, las reutiliza.
