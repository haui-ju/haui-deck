## Context

Las pruebas necesitan escenarios por petición, contadores de peticiones y cambiar de escenario sin reiniciar la app.

## Decisions

- **Estado global en el backend de pruebas (`globalThis`) controlado por `/api/control`.** Alternativas: escenario por cabecera o cookie, o variable de entorno. Se descartaron: la cabecera no llega al fetch del servidor sin importar `next/headers` en código de cliente, y la variable obliga a reiniciar. Cada ruta de Next se compila por separado, por eso el estado va en `globalThis`.
- **Contadores `hits`, `aborted` y últimas cabeceras** en el mismo panel: así las pruebas afirman el número exacto de reintentos, la cancelación y el Bearer.
- **Playwright en un paquete aparte (`usage/e2e`)** y no en la raíz: la raíz no tiene dependencias y el runner necesita su propio `node_modules`.
- **Workers: 1:** el estado del backend es único.
- Pedido por el usuario el 2026-12-27: probar todo en Next, con latencia y errores variados, con el navegador visible.

## Risks

- Si dos corridas usan el mismo servidor a la vez, se pisan los escenarios.
