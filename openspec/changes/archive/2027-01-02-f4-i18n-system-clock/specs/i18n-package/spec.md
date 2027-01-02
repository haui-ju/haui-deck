## MODIFIED Requirements

### Requirement: Mensajes de idioma versionados
Los mensajes de idioma entre pestañas (React y Next) SHALL ser `{ locale, version: { wall, counter, tab } }`, con `wall` en milisegundos enteros (`Date.now()`), `counter` para elecciones del mismo milisegundo y `tab` un id aleatorio por página. Cada elección propia MUST tomar una versión mayor que todo lo aceptado. Una pestaña MUST aplicar un idioma recibido solo si su versión es mayor que la de su elección vigente y el reloj MUST avanzar solo con versiones aceptadas. MUST rechazarse una versión con `wall` fuera de `[0, max(Date.now(), mayor wall aceptado) + 60 000]` o no entero, `counter` no entero o negativo, `tab` vacío o de más de 64 caracteres, o ausente. Las respuestas de `ask` SHALL llevar `{ locale, version }` y aplicarse con la misma regla; una pestaña sin elecciones responde la versión cero. Con `broadcast`, todas las pestañas MUST terminar en el idioma de la elección de mayor versión con cualquier orden y latencia de entrega.

#### Scenario: Elecciones simultáneas
- **WHEN** 2 a 4 pestañas eligen `es`, `en` e `it` de forma alternada durante 300 semillas con mensajes entregados en orden aleatorio, inmediatos o con latencia
- **THEN** todas las pestañas muestran el idioma de la versión mayor (pruebas `I18nConvergence.test.ts` y `NextSyncConvergence.test.ts`); en Next también la cookie

#### Scenario: Mensaje viejo o inválido
- **WHEN** llega un mensaje con una versión menor que la de mi elección, sin versión o con una versión mal formada
- **THEN** no cambia el idioma ni el reloj

#### Scenario: Respuesta de ask
- **WHEN** una pestaña nueva pregunta y otra responde `{ locale: 'en', version }`
- **THEN** se aplica `en`; una respuesta sin versión no se aplica

#### Scenario: Repintado viejo en Next
- **WHEN** con `broadcast` llega un repintado de un refresco anterior con otro idioma después de adoptar un mensaje
- **THEN** `reconcile` vuelve a adoptar el idioma de la última elección versionada y no sigue a la cookie

## ADDED Requirements

### Requirement: Reloj de `LocaleClock` basado en `Date.now()`
`LocaleClock` SHALL usar `Date.now()` como hora, con monotonía por pestaña: la hora de una elección propia MUST ser `max(Date.now(), wall vigente)`. Un mensaje recibido MUST aceptarse solo si su `wall` no pasa de `max(Date.now(), mayor wall aceptado) + 60 000` ms. Si el contador superaría `Number.MAX_SAFE_INTEGER`, `tick` SHALL devolver `wall + 1` con contador 0.

#### Scenario: El reloj del sistema retrocede
- **WHEN** una pestaña elige y luego el reloj del sistema retrocede una hora y elige otra vez
- **THEN** la segunda versión es mayor que la primera

#### Scenario: Tope relativo tras un salto
- **WHEN** una pestaña aceptó `wall = ahora + 50 000` y el reloj del sistema retrocede una hora
- **THEN** acepta `wall + 59 000` y rechaza `wall + 61 000`

#### Scenario: Contador al máximo
- **WHEN** la pestaña aceptó `{ wall: W, counter: Number.MAX_SAFE_INTEGER }` y elige
- **THEN** la versión es `{ wall: W + 1, counter: 0 }`, válida para `LocaleClock.parse` y mayor que la anterior

### Requirement: Id de pestaña validado y perezoso
`new LocaleClock(tab)` MUST lanzar `RangeError` si `tab` no es una cadena de 1 a 64 caracteres. Sin `tab`, el id aleatorio SHALL crearse la primera vez que se usa y MUST NOT crearse al construir el reloj, al renderizar en el servidor ni al evaluar módulos (no se llama a `crypto.randomUUID`).

#### Scenario: Id inválido
- **WHEN** se construye `new LocaleClock('')`, `new LocaleClock('x'.repeat(65))` o con un valor que no es texto
- **THEN** lanza `RangeError`; con 64 caracteres se acepta

#### Scenario: Id perezoso
- **WHEN** se construye `new LocaleClock()` y luego se llama a `tick()`
- **THEN** `crypto.randomUUID` no se llamó al construir y se llama una sola vez en el primer uso

#### Scenario: Prerender de Next
- **WHEN** `renderToString` renderiza `NextI18nProvider` (`src/components/NextI18nProvider/__test__/NextI18nProviderServer.test.tsx`)
- **THEN** `crypto.randomUUID` no se llama

### Requirement: `wanted` de Next no caduca con un guardado en curso
`SaveQueue` SHALL exponer `isBusy()` (hay un guardado esperando o en curso) y `onIdle(listener)` (se llama cada vez que la cola queda libre). `NextSync` MUST NOT borrar `wanted` ni `target` mientras haya un guardado en curso: el plazo de `WANTED_TTL` se aplaza y se rearma completo al quedar libre la cola. Mientras haya un guardado en curso una respuesta de `resolve` MUST NOT aplicarse.

#### Scenario: Guardado más largo que el plazo
- **WHEN** el usuario eligió `en`, su guardado dura 15 s y a los 11 s se consulta `resolve`
- **THEN** `wanted` sigue en `en`; 10 s después de terminar el guardado vuelve a `undefined`

#### Scenario: resolve con el idioma viejo
- **WHEN** el usuario eligió `en` con el guardado en curso y `resolve` responde `es`
- **THEN** no se adopta `es`

#### Scenario: Estado de la cola
- **WHEN** se encola un guardado
- **THEN** `isBusy()` es `true` hasta que termina y `onIdle` se llama una vez al terminar
