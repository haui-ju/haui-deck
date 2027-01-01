---
'@haui-ju/i18n': minor
---

El backend es la fuente de la verdad del idioma. `resolve` se consulta en cada carga, como mucho `resolveTimeout` (ahora 500 ms por defecto), manda sobre la cookie y su respuesta se escribe en ella; si no responde a tiempo o falla se pinta con la cookie o `Accept-Language` y el cliente reintenta a 1 s y a 3 s y aplica la respuesta (también la tardía), salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. En React la petición tardía ya no se aborta al vencer `resolveTimeout` (solo a los 10 000 ms); en el servidor de Next sí. En Next, `resolve` puede ser una server action: `loadI18n` indica el `origin` (`backend`, `fallback` o `local`) y `I18nProvider` la reintenta desde el cliente tras hidratar (cookie más `router.refresh()`).

Sincronía sin websockets: al volver a la pestaña se vuelve a consultar `resolve` como mucho una vez por `revalidate.minInterval` (60 000 ms; `revalidate: false` lo desactiva) y las pestañas del mismo navegador se avisan por `BroadcastChannel` (`haui-i18n:<cookie>`).

Guardado pendiente: si `save` falla o vence `saveTimeout`, `setLocale` aplica el idioma igual y devuelve `true` (el fallo llega a `onError`); el idioma queda en la cookie `<nombre>-pending` y se reintenta al volver la red, en la próxima carga y a los 2 s, 10 s y 30 s. Mientras haya pendiente `resolve` no lo pisa y el servidor de Next no consulta al backend. `useLocale()` expone `pending` y `retrySave()`; la instancia, `isPending()` y `retrySave()`.

Cookie: nueva opción `sameSite` (`'lax'` por defecto, `'strict'` o `'none'`, que escribe `SameSite=None; Secure` y permite guardar el idioma dentro de un iframe de otro sitio; solo en https y `localhost`).
