## Why

F4.82. La ronda 2 de ruptura encontró tres fallos reales en `@haui-ju/i18n`: en Next, `wanted` nunca caduca si el refresco se pierde o el servidor pinta otro idioma, y desde entonces se ignoran respuestas de `resolve`, mensajes de otras pestañas y la corrección de la cookie; los mensajes de idioma entre pestañas no llevan versión, así que dos pestañas que eligen a la vez quedan intercambiadas (Next, ~25 % con latencia) o divergen para siempre (React, visto en e2e con pestañas alternando `en`/`es`); y en React cambiar de idioma sin red se pierde en silencio.

## What Changes

- `NextSync`: el idioma que se espera pintar (`wanted`) caduca a los 10 s; pasado ese tiempo valen de nuevo las respuestas de `resolve`, los mensajes y `reconcile` con el backend.
- Mensajes de idioma versionados en React y Next: `{ locale, version: { wall, counter, tab } }` con un reloj híbrido (`LocaleClock`). Una pestaña aplica un idioma recibido solo si su versión es mayor que la de su elección vigente; cada elección propia sube la versión; versiones con `wall` fuera de `[0, ahora + 60 000]`, no enteras o mal formadas se rechazan; las respuestas de `ask` llevan la versión. Todas las pestañas convergen a la última elección con cualquier orden y latencia de entrega.
- Next: la pestaña recuerda el idioma de su última elección versionada (`target`, con la misma caducidad) y `reconcile` corrige un repintado viejo que llega tarde hacia él; con `broadcast` activo ya no sigue a la cookie (que no tiene versión).
- React: si el diccionario no carga por falta de red (sin conexión, `TypeError` o `ChunkLoadError`), la elección queda esperando y se reintenta en `online` (`OnlineRetry`); una elección posterior la anula.
- `docs/usage/i18n.usage.md` documenta el contrato.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (F4.82) y `docs/usage/i18n.usage.md`. Formato del canal: los mensajes sin versión ya no se aplican, así que todas las pestañas abiertas deben actualizar `@haui-ju/i18n` a la vez (cada pestaña nueva lo hace al recargar). Fuera de alcance: `@haui-ju/web`, las apps de `project/usage` y `docs/ROADMAP.md`.
