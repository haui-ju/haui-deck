## Decisiones

- `withTimeout(pending, ms, controller?)` llama a `controller.abort()` al vencer; `decide()` crea un `AbortController` por llamada y pasa `controller.signal` a `resolve`. Compatible hacia atrás: una función sin parámetros lo ignora.
- El rechazo causado por el aborto (`error.name === 'AbortError'` o `signal.aborted`) no se informa a `onError` (el timeout ya lo hizo).
- `Translate.fill/parts`: `Object.hasOwn(params, name) ? … : ''`, escrito sin ternario.
- El generador agrega `\r` a la tabla de escapes de `quote`.
