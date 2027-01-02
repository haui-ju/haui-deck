## ADDED Requirements

### Requirement: `sharedState` converge con escrituras simultáneas
Cada valor de un `sharedState` SHALL viajar con una versión (reloj lógico y id de pestaña). Una pestaña MUST aplicar un valor recibido solo si su versión es mayor que la actual, y cada `set`, `reset`, y reinicio de namespace o global MUST tomar un reloj por encima de todo lo visto. Las respuestas de `ask` MUST llevar la versión. `get` SHALL devolver la misma referencia mientras el valor no cambie.

#### Scenario: Reset y sets simultáneos
- **WHEN** 8 pestañas comparten un estado y una hace `reset` mientras otras dos hacen `set(+1)`, con las entregas en orden mezclado
- **THEN** las 8 terminan con el mismo valor (prueba en `project/libs/packages/web/src/broadcast-channel/__test__/Broadcast.hardening.test.ts`)

#### Scenario: Reinicio de namespace y global
- **WHEN** `Broadcast.in(ns).reset()` o `Broadcast.reset()` ocurren a la vez que `set` en otras pestañas
- **THEN** todas las pestañas terminan con el mismo valor

### Requirement: Valores recibidos de otra forma se descartan
Por defecto `sharedState` MUST ignorar y avisar a `onSubscribeError` lo recibido (mensajes y respuestas de `ask`) que no traiga versión o cuya forma (`typeof`, `null`, arreglo) difiera de la del valor inicial; con valor inicial `null` o `undefined` no se revisa la forma. La opción `validate` de `sharedState` SHALL reemplazar esa revisión y aplicarse a todo valor recibido.

#### Scenario: `data: null` en un canal de estado
- **WHEN** llega un sobre válido con `data: null` o con un valor `null`, texto o arreglo donde se espera un objeto
- **THEN** el valor no cambia y `onSubscribeError` recibe un error

#### Scenario: `validate` rechaza
- **WHEN** `validate` devuelve `false` para una respuesta de `ask`
- **THEN** el valor no cambia y `onSubscribeError` recibe un error

### Requirement: Tiempos y opciones globales válidos
Un `timeout` de la llamada o de `config` MUST ser un número de 0 a 2 147 483 647; si no, SHALL lanzar un error que nombra la opción, sin cambiar nada de lo configurado. En `config`, `undefined` SHALL restaurar el valor por defecto (tiempos y `onSubscribeError`) y una opción ausente SHALL conservarse.

#### Scenario: Tiempo inválido
- **WHEN** se llama `Broadcast.ask('a', { timeout: NaN })` o `Broadcast.config({ timeouts: { ask: -1 } })`
- **THEN** lanza un error que nombra la opción

#### Scenario: Restaurar
- **WHEN** se llama `Broadcast.config({ timeouts: { ask: undefined }, onSubscribeError: undefined })`
- **THEN** `ask` vuelve a 300 ms y los errores vuelven a `console.error`

### Requirement: Errores asíncronos y de uso avisados
El rechazo de un listener `async` de `subscribe`, `sharedState.subscribe` o del `predicate` de `waitFor` (que SHALL esperarse) y de un `answer` MUST llegar a `onSubscribeError`. Un nombre de canal o namespace que no es `string` SHALL lanzar el error de nombre. `subscribe` con algo que no es función ni objeto SHALL lanzar al suscribir. `send` con `includeSelf` SHALL entregar una copia (`structuredClone`).

#### Scenario: Listener async
- **WHEN** un `subscribe` `async` rechaza al recibir un mensaje
- **THEN** `onSubscribeError` recibe el error con el nombre del canal y no hay `unhandledRejection`

#### Scenario: Nombre no string
- **WHEN** se llama `Broadcast.subscribe(123, fn)`
- **THEN** lanza un error que dice que el canal debe ser un `string`

### Requirement: `answer` por registro
La función que devuelve `answer` SHALL quitar solo su propio registro, aunque se haya registrado la misma función dos veces.

#### Scenario: Mismo responder dos veces
- **WHEN** se registra la misma función dos veces y se llama la primera `unsubscribe`
- **THEN** el segundo registro sigue respondiendo a `ask`
