## Decisiones

- **Un solo orden de respaldo** para "resolve no devolvió nada", "resolve venció" y "resolve falló": cookie/storage guardada → `Accept-Language`/navegador (si `detect !== false`) → `defaultLocale`. Next ya tiene `fromRequest` con esa cadena; React ya tiene `fallback()`. Se reutilizan.
- **React**: tras un timeout de `resolve`, el idioma provisional sale de `fallback()`; si la respuesta tardía llega y es un idioma válido distinto, `applyLate` lo aplica como hoy.
- **Next**: la respuesta tardía se descarta (el servidor responde una sola vez); el error de timeout se reporta con `config.onError`.
- **`loadTimeout`** solo corta la espera del primer pintado: la carga no se cancela. Si el idioma provisional es `defaultLocale` (ya en el bundle, sin red) `start()` termina, y cuando la carga real acaba se aplica con `applyLocale` salvo que hubiera un `setLocale` posterior (contador `requests` existente).
- Los errores de timeout son `Error` con mensaje que dice la opción y los milisegundos (`resolve superó resolveTimeout (1500 ms)`).
- Nada de esto cambia la forma de `Config` salvo el campo nuevo `loadTimeout?: number`; el default se define en un único lugar.
