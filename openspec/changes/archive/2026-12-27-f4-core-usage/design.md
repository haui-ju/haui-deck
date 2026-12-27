## Context

Los ejemplos validan que los paquetes se usan como el doc dice, sin red.

## Decisions

- **Backend simulado como adaptador de axios**, no como servidor aparte. Alternativa: un servidor local. Se descartó: el mismo adaptador sirve en el navegador y en el servidor de Next, sin puertos.
- **Escenario por URL (cliente) y por variable `SCENARIO` (servidor).** Alternativa: cookie. Se descartó: la variable basta para comprobar el servidor.
- **Dedupe de `@tanstack/react-query`** en cada app: sin él, `QueryProvider` (paquete) y los hooks (app) usan copias distintas y falla con «No QueryClient set». Con los paquetes publicados y `peerDependencies` no hace falta. En Turbopack el alias debe ser una ruta relativa (`./node_modules/…`); una absoluta no se aplica a archivos fuera de la app.
- **Sin pruebas dentro de las apps de uso:** no tienen runner; se verifica con typecheck, lint, formato, build y `next start`.

## Risks

- El adaptador mantiene un contador (`flaky`) en memoria: en el servidor de Next se comparte entre peticiones.
