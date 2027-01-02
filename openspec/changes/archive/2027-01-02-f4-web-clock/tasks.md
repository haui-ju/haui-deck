## 1. Especificación

- [x] 1.1 Delta `web-package` de F4.81 (verificación: `openspec validate f4-web-clock`)

## 2. Librería

- [x] 2.1 Reloj híbrido `{ hora, contador, pestaña }` acotado (`lib/clock`), reinicios y respuestas de `ask` con la misma versión (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.2 `validate` exacto y aplicado a `set` local (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.3 `answer` quitado no responde, copia por suscriptor, handlers validados (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.4 `config` con errores claros, timeouts inválidos rechazan la promesa, `onSubscribeError` async y `watchRejection` sin lanzar (verificación: `pnpm -C project/libs/packages/web test`)
- [x] 2.5 Pruebas de regresión que fallan contra el código anterior (verificación: `Broadcast.clock.test.ts` y `lib/clock/__test__/clock.test.ts`)

## 3. Documento y cierre

- [x] 3.1 `docs/usage/web/broadcast-channel.usage.md` con el contrato nuevo
- [x] 3.2 `openspec validate f4-web-clock` y `pnpm -C project/libs check`
