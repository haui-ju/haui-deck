## MODIFIED Requirements

### Requirement: `sharedState` converge con escrituras simultáneas
Cada valor de un `sharedState` SHALL viajar con una versión: reloj lógico híbrido `{ hora, contador, pestaña }`, con la hora en milisegundos enteros. Una pestaña MUST aplicar un valor recibido solo si su versión es mayor que la actual (hora, luego un reinicio gana a una escritura con la misma hora, luego contador, luego pestaña), y cada `set`, `reset` y reinicio de namespace o global MUST tomar una versión por encima de todo lo aceptado. Una ráfaga en el mismo milisegundo SHALL subir el contador y no la hora. Las respuestas de `ask` y el mensaje de control de `reset` MUST llevar la versión. La hora física SHALL ser `Date.now()`. Un reinicio (`state.reset()`, de namespace o global) SHALL viajar versionado como reinicio y cada pestaña MUST aplicarlo con su propio valor inicial, sin validar ni usar el valor enviado. `get` SHALL devolver la misma referencia mientras el valor no cambie.

#### Scenario: Reset y sets simultáneos
- **WHEN** 8 pestañas comparten un estado y una hace `reset` mientras otras dos hacen `set(+1)`, con las entregas en orden mezclado
- **THEN** las 8 terminan con el mismo valor (prueba en `project/libs/packages/web/src/broadcast-channel/__test__/Broadcast.hardening.test.ts`)

#### Scenario: Reinicio de namespace y global
- **WHEN** `Broadcast.in(ns).reset()` o `Broadcast.reset()` ocurren a la vez que `set` en otras pestañas
- **THEN** todas las pestañas terminan con el mismo valor

#### Scenario: Reset de una pestaña sin el estado tras una ráfaga
- **WHEN** una pestaña hace 50 `set` en el mismo milisegundo y otra pestaña que no tiene el estado hace `Broadcast.in(ns).reset()`
- **THEN** todas terminan en el valor inicial (prueba en `project/libs/packages/web/src/broadcast-channel/__test__/Broadcast.clock.test.ts`)

#### Scenario: Reset con un `validate` que rechaza el inicial
- **WHEN** dos pestañas con `validate: v => v > 0` y valor inicial `0` hacen `set(5)` y una llama `cart.reset()`
- **THEN** ambas terminan en `0` sin errores (prueba en `project/libs/packages/web/src/broadcast-channel/__test__/Broadcast.round3.test.ts`)

#### Scenario: Cada pestaña reinicia a su propio inicial
- **WHEN** dos pestañas con valores iniciales `0` y `100` hacen `reset` desde la primera
- **THEN** la primera queda en `0` y la segunda en `100`

#### Scenario: Reloj del sistema hacia atrás
- **WHEN** el reloj del sistema salta 10 minutos hacia atrás entre dos escrituras de pestañas abiertas
- **THEN** las pestañas se siguen aceptando y convergen sin errores

### Requirement: Valores recibidos de otra forma se descartan
Por defecto `sharedState` MUST ignorar y avisar a `onSubscribeError` lo recibido (mensajes y respuestas de `ask`) que no traiga versión o cuya forma (`typeof`, `null`, arreglo) difiera de la del valor inicial; con valor inicial `null` o `undefined` no se revisa la forma. La opción `validate` de `sharedState` SHALL reemplazar esa revisión y aplicarse a todo valor recibido y a todo `set` local; MUST devolver exactamente `true` para aceptar (una promesa o un valor truthy se rechaza). Un `set` rechazado SHALL lanzar un error que nombra el canal y no cambiar ni enviar nada; `reset` no se valida: cada pestaña aplica el reinicio con su propio valor inicial.

#### Scenario: `data: null` en un canal de estado
- **WHEN** llega un sobre válido con `data: null` o con un valor `null`, texto o arreglo donde se espera un objeto
- **THEN** el valor no cambia y `onSubscribeError` recibe un error

#### Scenario: `validate` rechaza
- **WHEN** `validate` devuelve `false` para una respuesta de `ask`
- **THEN** el valor no cambia y `onSubscribeError` recibe un error

#### Scenario: `validate` no devuelve `true`
- **WHEN** `validate` devuelve `false`, un texto o una promesa para un valor recibido
- **THEN** el valor no cambia y `onSubscribeError` recibe un error

#### Scenario: `set` local inválido
- **WHEN** `cart.set('texto')` con un `validate` que exige números
- **THEN** lanza un error que nombra el canal, el valor no cambia y no se envía nada

### Requirement: Relojes recibidos acotados
Un valor, una respuesta de `ask` o un mensaje de control de `reset` cuya hora no sea un entero entre 0 y `max(Date.now(), mayor hora ya aceptada por la pestaña) + 60 s`, cuyo contador no sea un entero seguro no negativo, o cuya pestaña (`tab`, o quien envía un mensaje de control) pase de 64 caracteres, MUST ignorarse y avisarse a `onSubscribeError`. El reloj de la pestaña MUST avanzar solo con lo aceptado: un mensaje rechazado por reloj, forma o `validate` no lo modifica.

#### Scenario: Reloj forjado
- **WHEN** llega al canal `:state` un valor con reloj `1e308`, `2 ** 53` o `1e20`, o un `::control` de reset con ese reloj
- **THEN** el valor no cambia, `onSubscribeError` recibe un error y los `set` siguientes se propagan a todas las pestañas

#### Scenario: Mensaje rechazado por forma
- **WHEN** llega un valor de otra forma con un reloj enorme
- **THEN** los `set` posteriores de dos pestañas convergen en el último valor

#### Scenario: Cota relativa
- **WHEN** llega un valor forjado a `ahora + 60 s` y luego otro a `ahora + 120 s + 1 ms`
- **THEN** el primero se acepta y el segundo se rechaza con un error a `onSubscribeError`

#### Scenario: Pestaña demasiado larga
- **WHEN** llega un valor con `tab` de 2 MB, o un `::control` de reset enviado desde un id de 65 caracteres
- **THEN** se ignora y `onSubscribeError` recibe un error; un `tab` de 64 caracteres se acepta

#### Scenario: Id de pestaña perezoso
- **WHEN** se importa la librería
- **THEN** no se genera ningún valor aleatorio hasta el primer uso real en el navegador
