---
'@haui-ju/i18n': minor
---

`resolve` recibe `{ signal }` (un `AbortSignal`) que se aborta al vencer `resolveTimeout`: pásalo a `fetch` para cancelar la petición en vez de dejarla pendiente. `resolve()` sin parámetros sigue siendo válido y el rechazo por el aborto no se informa a `onError`. Las plantillas solo usan parámetros propios (`{constructor}`, `{toString}` o `{__proto__}` ya no imprimen funciones del prototipo). El generador de `sync` escapa `\r`, `\u2028` y `\u2029`, así que una traducción con CRLF ya no rompe el archivo generado.
