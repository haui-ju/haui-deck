## ADDED Requirements

### Requirement: `wanted` de Next caduca
`NextSync` SHALL dejar de esperar el idioma elegido (`wanted`) a los 10 000 ms de la última elección o del último mensaje adoptado si la página no lo pinta (refresco perdido, servidor que pinta otro idioma); elegir otro idioma reinicia el plazo y detener el sync lo cancela. Pasado el plazo MUST volver a aplicarse una respuesta de `resolve` igual al idioma elegido, un mensaje de otra pestaña con ese idioma y la corrección de la cookie con `reconcile('backend')`.

#### Scenario: resolve tras la caducidad
- **WHEN** el usuario eligió `en`, la página sigue en `es`, pasan 11 s y `resolve` responde `en` al volver a la pestaña
- **THEN** se adopta `en`; a los 5 s no se adopta

#### Scenario: Mensaje tras la caducidad
- **WHEN** el usuario eligió `en`, pasan 11 s y otra pestaña publica `en` con una versión mayor
- **THEN** se adopta `en`

#### Scenario: reconcile con el backend
- **WHEN** el usuario eligió `en` con la cookie en `en` y la página sigue en `es` del backend, y pasan 11 s
- **THEN** `reconcile('backend', false)` deja la cookie en `es`

### Requirement: Mensajes de idioma versionados
Los mensajes de idioma entre pestañas (React y Next) SHALL ser `{ locale, version: { wall, counter, tab } }`, con `wall` en milisegundos enteros, `counter` para elecciones del mismo milisegundo y `tab` un id aleatorio por página. Cada elección propia MUST tomar una versión mayor que todo lo aceptado. Una pestaña MUST aplicar un idioma recibido solo si su versión es mayor que la de su elección vigente y el reloj MUST avanzar solo con versiones aceptadas. MUST rechazarse una versión con `wall` fuera de `[0, ahora + 60 000]` o no entero, `counter` no entero o negativo, `tab` vacío o de más de 64 caracteres, o ausente. Las respuestas de `ask` SHALL llevar `{ locale, version }` y aplicarse con la misma regla; una pestaña sin elecciones responde la versión cero. Con `broadcast`, todas las pestañas MUST terminar en el idioma de la elección de mayor versión con cualquier orden y latencia de entrega.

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

### Requirement: Cambiar de idioma sin red en React
Si el diccionario de `setLocale` no carga por falta de red (`navigator.onLine` en `false`, un `TypeError` o un `ChunkLoadError`), `setLocale` SHALL devolver `false` y la elección MUST quedar esperando: al llegar `online` se repite la carga y, si funciona, se aplica, se guarda y se avisa a las demás pestañas. Una elección posterior, `clearPending` o `dispose` MUST anular la espera. Un error que no es de red MUST NOT reintentarse.

#### Scenario: Vuelve la red
- **WHEN** `setLocale('en')` falla con `TypeError` y luego el cargador funciona y llega `online`
- **THEN** el idioma pasa a `en`, se llama a `save('en')` y las otras pestañas reciben `en`

#### Scenario: Elección posterior
- **WHEN** tras el fallo el usuario elige `it` con éxito y luego llega `online`
- **THEN** el idioma sigue en `it`
