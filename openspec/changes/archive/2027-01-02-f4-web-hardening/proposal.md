## Why

F4.79. La fase de ruptura de `@haui-ju/web` encontró fallos reales: un `sharedState` que diverge para siempre con escrituras simultáneas, valores de otra forma que rompen a quien los lee, tiempos inválidos que vencen al instante y varios errores sin avisar.

## What Changes

- `sharedState` versionado: cada valor lleva un reloj lógico y el id de pestaña; solo se aplica lo recibido si su versión es mayor, y `ask`, `reset` de estado, de namespace y global usan la misma regla. Todas las pestañas convergen en cualquier orden de llegada.
- `sharedState` ignora (y avisa a `onSubscribeError`) lo recibido que no trae versión o cuya forma difiere de la del valor inicial; opción `validate` para reemplazar esa revisión.
- Tiempos inválidos (`NaN`, infinito, negativos, mayores que 2 147 483 647) lanzan nombrando la opción; `undefined` en `config` restaura el valor por defecto, también en `onSubscribeError`.
- Rechazos de listeners `async` (`subscribe`, `waitFor`, `sharedState.subscribe`) llegan a `onSubscribeError`.
- `answer` se registra por token y no por función; los nombres que no son `string` lanzan el error de nombre; `includeSelf` entrega una copia; `subscribe` sin función lanza al suscribir.
- `docs/usage/web/broadcast-channel.usage.md` documenta el contrato nuevo.

## Capabilities

### Modified Capabilities
- `web-package`

## Impact

`project/libs/packages/web`, `docs/usage/web/broadcast-channel.usage.md` (F4.79). Fuera de alcance: `@haui-ju/i18n`, las apps de `project/usage` y `docs/ROADMAP.md`.
