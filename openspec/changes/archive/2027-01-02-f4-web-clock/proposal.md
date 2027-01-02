## Why

F4.81. La segunda ronda de ruptura de `@haui-ju/web` encontró que un mensaje forjado del mismo origen con un reloj válido pero enorme (`1e308`, `2 ** 53`) congela o divide un `sharedState` para siempre, que los mensajes rechazados también adelantaban el reloj, y que un `reset` perdía contra una ráfaga de escrituras.

## What Changes

- Reloj lógico híbrido `{ hora, contador, pestaña }`: una ráfaga en el mismo milisegundo solo sube el contador; un reinicio gana a una escritura con la misma hora; lo recibido con una hora que no es un entero en `[0, ahora + 60 s]` o con un contador que no es un entero seguro se rechaza y se avisa (también en las respuestas de `ask` y en el mensaje de control de `reset`). Solo lo aceptado adelanta el reloj.
- `validate` debe devolver exactamente `true`; `validate` y la revisión de forma se aplican también a `set` local (lanza, no cambia ni envía).
- Un `answer` quitado o reemplazado mientras su función `async` está pendiente no publica su respuesta.
- `includeSelf` da una copia a cada suscriptor; `subscribe` valida que cada valor del objeto de handlers sea función.
- `Broadcast.config` lanza errores claros con `null`, no objetos o `timeouts` que no es objeto.
- `ask`, `waitFor` y `countTabs` con un `timeout` inválido devuelven una promesa rechazada.
- Un `onSubscribeError` `async` que rechaza va a `console.error`; `watchRejection` nunca lanza.
- `docs/usage/web/broadcast-channel.usage.md` documenta el contrato nuevo.

## Capabilities

### Modified Capabilities
- `web-package`

## Impact

`project/libs/packages/web`, `docs/usage/web/broadcast-channel.usage.md` (F4.81). Fuera de alcance: `@haui-ju/i18n`, las apps de `project/usage` y `docs/ROADMAP.md`.
