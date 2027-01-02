# web-package Specification

## Purpose

TBD - created by archiving change f4-web-broadcast. Update Purpose after archive.

## Requirements

### Requirement: Paquete `@haui-ju/web` con una subruta por API
`project/libs/packages/web` SHALL ser el paquete `@haui-ju/web` en versión `1.0.0`, sin dependencias en ejecución, con `react` (`>=19.0.0 <20`) y `typescript` (`>=5.5.0`) como peers opcionales, `publishConfig` a GitHub Packages y `exports` `./broadcast-channel` y `./broadcast-channel/react`. Cada subruta MUST empaquetarse aparte y `pnpm -C project/libs check` SHALL incluir el paquete (build, tipos, lint y pruebas).

#### Scenario: Salidas del build
- **WHEN** se ejecuta `pnpm -C project/libs/packages/web build`
- **THEN** `dist/` tiene `broadcast-channel.mjs`, `broadcast-channel-react.mjs` y sus `.d.mts`, y solo `broadcast-channel-react.mjs` empieza con `'use client';`

#### Scenario: Sin código de Node
- **WHEN** se revisan los `.mjs` de `dist/`
- **THEN** no importan módulos `node:` ni dependencias distintas de `react`

### Requirement: Canales tipados por el proyecto
`@haui-ju/web/broadcast-channel` SHALL exportar las interfaces `Channels` y `Namespaces` para completarlas con `declare module`; con ellas declaradas, un canal o namespace inexistente y datos con otra forma MUST NOT compilar. Sin declarar nada SHALL aceptar cualquier nombre y cualquier dato. `Namespaces` MUST NOT admitir `root`.

#### Scenario: Forma equivocada
- **WHEN** el proyecto declara `shop: { cart: { items: number } }` y llama `Broadcast.in('shop').send('cart', { items: 'tres' })`
- **THEN** TypeScript da error de tipos (prueba en `project/libs/packages/web/src/broadcast-channel/__test__/Broadcast.types.test.ts`)

#### Scenario: Completar desde el paquete publicado
- **WHEN** un proyecto consume `dist/` y declara `Channels.session` con `declare module '@haui-ju/web/broadcast-channel'`
- **THEN** `Broadcast.send('sesion', …)` no compila y `waitFor('session', d => d.type === 'login')` estrecha el tipo

### Requirement: Escuchar y enviar
`Broadcast` y `Broadcast.in(namespace)` SHALL ofrecer `subscribe(canal, función u objeto por type)` que devuelve `unsubscribe`, y `send(canal, datos, { includeSelf })`. El canal real MUST llamarse `root:<canal>` (global) o `<namespace>:<canal>`. `send` SHALL llegar a las demás pestañas y solo a esta con `includeSelf`. Todos los `subscribe` de un canal SHALL compartir un `BroadcastChannel`, que se cierra cuando nadie escucha. Un `subscribe` que lanza MUST NOT impedir que los demás reciban y SHALL ir a `onSubscribeError`; un mensaje sin el sobre interno SHALL descartarse y avisarse a `onSubscribeError`. Un dato no clonable MUST hacer que `send` lance un error que nombra el canal; un `:` o un nombre vacío en namespace o canal MUST lanzar.

#### Scenario: Objeto por type
- **WHEN** otra pestaña envía `{ type: 'logout', redirect: true }` y se escucha con `{ login, logout }`
- **THEN** solo `logout` se llama, con el mensaje

#### Scenario: Dato no clonable
- **WHEN** se llama `Broadcast.in('shop').send('cart', () => 1)`
- **THEN** lanza un error cuyo mensaje contiene `shop:cart`

### Requirement: Preguntar, esperar y contar
`ask` SHALL devolver la primera respuesta de un `answer` de otra pestaña, o `undefined` al vencer `timeout` (300 ms por defecto) o al cancelar con `signal`. `answer` SHALL registrar una función por canal y la última MUST reemplazar a la anterior. `waitFor(canal, condición, { timeout, signal })` SHALL devolver el primer mensaje que cumpla la condición o `undefined` (30 000 ms por defecto o cancelación), y MUST dejar de escuchar al terminar. `countTabs` SHALL contar las pestañas con el canal abierto, incluida la actual, esperando `timeout` (100 ms por defecto). El tiempo SHALL resolverse: la llamada, luego `config`, luego el valor por defecto; todo en milisegundos.

#### Scenario: Prioridad del timeout
- **WHEN** `config({ timeouts: { ask: 1000 } })` y se llama `ask('cart', { timeout: 50 })` sin otras pestañas
- **THEN** la llamada devuelve `undefined` a los 50 ms y una segunda `ask('cart')` a los 1000 ms

#### Scenario: waitFor deja de escuchar
- **WHEN** `waitFor` recibe un mensaje que cumple o vence su timeout
- **THEN** el canal real se cierra si nadie más lo escucha

### Requirement: Estado compartido y reinicio
`sharedState(canal, inicial)` SHALL devolver un valor con `get`, `set` (valor o función), `subscribe`, `reset` e `initial`, sincronizado entre pestañas por el canal `<namespace>:<canal>:state`, sin mezclarse con `subscribe` del canal. MUST devolver el mismo estado por canal e ignorar un segundo `inicial`. Al crearse, en `pageshow` con `persisted` y en `resume` SHALL preguntar el valor actual. `estado.reset()`, `Broadcast.in(ns).reset()` y `Broadcast.reset()` SHALL reiniciar en todas las pestañas; los dos últimos con un solo mensaje de control que también reinicia los estados que solo existen en otra pestaña.

#### Scenario: Pestaña nueva
- **WHEN** una pestaña con el carrito en `{ items: 2 }` ya existe y otra crea `sharedState('cart', { items: 0 })`
- **THEN** la nueva termina en `{ items: 2 }`

#### Scenario: Reinicio de un namespace
- **WHEN** una pestaña sin estados llama `Broadcast.in('shop').reset()` y otra tiene `shop.cart` y `docs.reader` cambiados
- **THEN** `shop.cart` vuelve al inicial y `docs.reader` no cambia

### Requirement: Dejar de escuchar y limpiar
`unsubscribeAll(canal)` SHALL quitar las suscripciones de usuario de un canal en esta pestaña y `unsubscribeAllTabs(canal)` en todas, actuando en ese momento; ninguno MUST quitar la sincronía de un `sharedState`. `dispose()` SHALL cerrar todos los canales, quitar las suscripciones y olvidar los estados solo en esta pestaña y sin avisar a nadie.

#### Scenario: Estado intacto
- **WHEN** se llama `unsubscribeAllTabs('cart')` y luego otra pestaña hace `set` en el `sharedState` `cart`
- **THEN** el estado de esta pestaña recibe el cambio

### Requirement: Sin navegador no hace nada
Sin `window` (aunque Node tenga `BroadcastChannel`), la librería MUST NOT crear ningún `BroadcastChannel`; `subscribe` y `answer` SHALL devolver una función vacía, `send`, `unsubscribeAll`, `unsubscribeAllTabs`, `reset`, `dispose` y `sharedState().set` no hacen nada, `ask` y `waitFor` devuelven `undefined` al instante, `countTabs` devuelve `0` y `sharedState().get` devuelve el inicial.

#### Scenario: Servidor
- **WHEN** se ejecuta en un entorno Node sin `window` con un `BroadcastChannel` global espía
- **THEN** ningún método lo construye y los valores devueltos son los de la tabla

### Requirement: `useSharedState` en React
`@haui-ju/web/broadcast-channel/react` SHALL exportar `useSharedState(estado)` como `useSyncExternalStore(estado.subscribe, estado.get, () => estado.initial)`: solo lee, vuelve a pintar cuando el estado cambia, usa `initial` al hidratar sin error de hidratación y funciona en modo estricto.

#### Scenario: Hidratación con otro valor real
- **WHEN** el HTML del servidor pinta `initial` (`0`) y el navegador ya tiene `{ items: 3 }`
- **THEN** `hydrateRoot` no reporta errores y después pinta `3`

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

### Requirement: Tiempos y opciones globales válidos
Un `timeout` de la llamada o de `config` MUST ser un número de 0 a 2 147 483 647; si no, `config` SHALL lanzar un error que nombra la opción, sin cambiar nada de lo configurado, y `ask`, `waitFor` y `countTabs` SHALL devolver una promesa rechazada con ese error. `Broadcast.config` SHALL lanzar un error claro si recibe `null` o algo que no es un objeto, o si `timeouts` no es un objeto. En `config`, `undefined` SHALL restaurar el valor por defecto (tiempos y `onSubscribeError`) y una opción ausente SHALL conservarse.

#### Scenario: Tiempo inválido
- **WHEN** se llama `Broadcast.ask('a', { timeout: NaN })` o `Broadcast.config({ timeouts: { ask: -1 } })`
- **THEN** el primero devuelve una promesa rechazada y el segundo lanza, ambos con un error que nombra la opción

#### Scenario: `config` inválido
- **WHEN** se llama `Broadcast.config(null)` o `Broadcast.config({ timeouts: 'x' })`
- **THEN** lanza un error claro que nombra la opción, no un `TypeError`

#### Scenario: Restaurar
- **WHEN** se llama `Broadcast.config({ timeouts: { ask: undefined }, onSubscribeError: undefined })`
- **THEN** `ask` vuelve a 300 ms y los errores vuelven a `console.error`

### Requirement: Errores asíncronos y de uso avisados
El rechazo de un listener `async` de `subscribe`, `sharedState.subscribe` o del `predicate` de `waitFor` (que SHALL esperarse) y de un `answer` MUST llegar a `onSubscribeError`; si `onSubscribeError` lanza o devuelve una promesa que rechaza, el fallo MUST ir a `console.error`, y avisar un error nunca SHALL lanzar (ni con un `then` que lanza). Un nombre de canal o namespace que no es `string` SHALL lanzar el error de nombre. `subscribe` con algo que no es función ni objeto, o con un objeto de handlers con un valor que no es función, SHALL lanzar al suscribir. `send` con `includeSelf` SHALL entregar a cada suscriptor su propia copia (`structuredClone`).

#### Scenario: Listener async
- **WHEN** un `subscribe` `async` rechaza al recibir un mensaje
- **THEN** `onSubscribeError` recibe el error con el nombre del canal y no hay `unhandledRejection`

#### Scenario: Nombre no string
- **WHEN** se llama `Broadcast.subscribe(123, fn)`
- **THEN** lanza un error que dice que el canal debe ser un `string`

#### Scenario: `onSubscribeError` async que rechaza
- **WHEN** `onSubscribeError` es `async` y su promesa se rechaza
- **THEN** el fallo va a `console.error` y no hay `unhandledRejection`

#### Scenario: Handlers inválidos
- **WHEN** se llama `Broadcast.subscribe('c', { login: 5 })`
- **THEN** lanza al suscribir un error que nombra `login`

#### Scenario: Copia por suscriptor
- **WHEN** dos `subscribe` reciben un `send` con `includeSelf` y el primero muta lo recibido
- **THEN** el segundo recibe el dato original

### Requirement: `answer` por registro
La función que devuelve `answer` SHALL quitar solo su propio registro, aunque se haya registrado la misma función dos veces. Un `answer` quitado o reemplazado mientras su función `async` está pendiente MUST NOT publicar su respuesta.

#### Scenario: Mismo responder dos veces
- **WHEN** se registra la misma función dos veces y se llama la primera `unsubscribe`
- **THEN** el segundo registro sigue respondiendo a `ask`

#### Scenario: Responder en vuelo que se quita
- **WHEN** un `answer` `async` está pendiente, se llama su `unsubscribe` y luego la función resuelve
- **THEN** el `ask` devuelve `undefined` al vencer su `timeout`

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
