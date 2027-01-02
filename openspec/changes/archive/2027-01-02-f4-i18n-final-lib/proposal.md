## Why

F4.66. Pasada final de la campaña (navegador con red lenta, auditoría de la librería): bugs medios de carreras y de red muy lenta, y detalles de robustez.

## What Changes

- **Cambio de idioma optimista**: `setLocale` aplica UI y cookie en cuanto el diccionario está cargado, sin esperar a `save`; `save` corre por detrás y, si falla o vence `saveTimeout`, queda pendiente (hoy la UI espera hasta `saveTimeout` con un backend lento).
- **Carga tardía que se aplica**: si el usuario elige un idioma cuyo bundle tarda más que `loadTimeout`, `setLocale` devuelve `false` pero cuando el bundle llega se aplica, salvo que el usuario haya elegido otro (hoy el cambio se pierde; con RTT de 5 s nunca se aplica). Una carga que venció no se reutiliza colgada: se vuelve a pedir en el siguiente intento.
- **Pendiente**: el reintento pasa por la cola de guardado y se descarta si hay una elección más nueva; cuando se guarda, se avisa por BroadcastChannel para que las otras pestañas dejen de estar pendientes (hoy una pestaña puede quedar pendiente para siempre y dejar de revalidar).
- **Next**: `createNextInstance` con contador de peticiones y guardados en orden (gana el último clic), `setLocale`/`applyLocale` normalizados con `matchLocale`; `NextSync` compara la cookie con el idioma del servidor al hidratar (una pestaña que no estaba escuchando el canal no queda desfasada) y no se reinicia porque cambie la identidad de la server action `resolve`.
- **`t.rich`** con renderers de claves propias y funciones (`{__proto__}` no lanza).
- **`ready()`** carga el idioma por defecto en paralelo: el peor caso es `loadTimeout`, no el doble.
- **Proxy**: el prefijo de idioma se compara sin distinguir mayúsculas y redirige (308) a la forma canónica (`/ES/about` → `/es/about`); no prefija rutas de metadatos de Next (`/icon`, `/apple-icon`, `/opengraph-image`, `/twitter-image`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`) ni las internas de desarrollo (`/__nextjs…`). `localePath` trata `''`, `.` y `..` como relativos a la página actual.
- **`dispose()`** en la instancia: cierra el canal, quita los listeners de `visibilitychange`/`online` y detiene los reintentos.
- **Validaciones en tiempo de ejecución**: `persist` (forma y tipo de storage), `dev` booleano, `maxAge` menor a 1000 ms avisa (probable error de unidades), `locales` con `Intl.getCanonicalLocales` (`pt_BR` se rechaza con un mensaje claro).
- **Tipos**: una traducción puede usar categorías de plural aunque el idioma por defecto no las use; una clave que parece regla pero no se reconoce avisa con `dev`.
- **Consola**: el vencimiento de `resolveTimeout` se reporta a `onError` siempre, pero a `console.error` solo con `dev: true` (en móvil es normal); los errores reales (save, carga) siguen en consola.
- **`MissingKey`**: tope de claves recordadas (1000) para no crecer sin límite en un servidor.
- **Un solo guardado por elección**: la elección y el reintento del pendiente comparten cola y se deduplican (modo URL: dos `PATCH` tras elegir y recargar).
- **`clearPending()`** en la instancia (React y Next) y en `useLocale()`: borra `<nombre>-pending` y detiene los reintentos; para el cierre de sesión con navegador compartido.
- **Modo URL**: la cookie del último idioma no se actualiza en una página 404.
- **`peerDependencies`**: `react: ">=19.0.0 <20"` y `next: ">=16.0.0 <17"`.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` y sus pruebas; changeset.
