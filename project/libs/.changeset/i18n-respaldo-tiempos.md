---
'@haui-ju/i18n': minor
---

Si `resolve` vence `resolveTimeout` o falla, el idioma sale del mismo orden que cuando no devuelve nada (cookie o storage de `persist`, `Accept-Language` o navegador, `defaultLocale`) en vez de `defaultLocale` directo, y el timeout se reporta a `onError`. En React la respuesta tardía de `resolve` se sigue aplicando.

Nueva opción `loadTimeout` (milisegundos, por defecto 5000, solo React): si el diccionario del idioma inicial tarda más, se pinta `defaultLocale`, se reporta a `onError` y el idioma se aplica al terminar la carga salvo que el usuario ya haya elegido otro.
