## Why

F4.62. Decisiones de Fer tras la campaña: el backend es la fuente de la verdad del idioma (la cookie es solo la memoria de una máquina); ninguna carga debe esperar al backend más de 500 ms; si no se pudo guardar, la elección del usuario manda hasta guardarla; el idioma se sincroniza entre dispositivos y pestañas sin websockets; `resolveLocale` y `saveLocale` viven en `src/i18n/actions/` en React y en Next.

## What Changes

- **Idioma inicial con `resolve`** (React y Next en modo cookie): se pregunta al backend en cada carga, como máximo `resolveTimeout` (nuevo valor por defecto **500 ms**). Si responde con un idioma válido, manda (aunque la cookie diga otro) y se escribe la cookie. Si no responde a tiempo o falla: cookie/storage → `Accept-Language`/navegador → `defaultLocale`; el cliente reintenta `resolve` (1 s y 3 s) y aplica su respuesta, salvo que el usuario haya elegido otro idioma o haya un guardado pendiente. En el servidor la llamada se corta al vencer (se aborta); en el navegador la respuesta tardía se aplica.
- **Next**: `resolve` puede ser una server action, así `NextI18nProvider` la reintenta desde el cliente tras hidratar cuando el servidor no la obtuvo (el resultado de `loadI18n` indica el origen: `backend` o respaldo). Aplicar en el cliente = escribir la cookie y `router.refresh()`.
- **Sincronía**: al volver a la pestaña (`visibilitychange`) se vuelve a preguntar al backend como mucho una vez por `revalidate.minInterval` (60 000 ms por defecto; `revalidate: false` lo desactiva); las pestañas del mismo navegador se avisan con `BroadcastChannel` al cambiar de idioma.
- **Guardado pendiente**: si `save` falla o vence `saveTimeout`, el idioma se aplica igual (UI + cookie), se escribe la cookie `<nombre>-pending=<idioma>` y se reintenta: al volver la red (`online`), en la próxima carga y con espera creciente (2 s, 10 s, 30 s). Mientras haya pendiente, `resolve` no lo pisa y el servidor de Next usa la cookie sin consultar al backend. Al guardar, se borra. `useLocale()` expone `pending: boolean` y `retrySave(): Promise<boolean>`; la instancia, `isPending()` y `retrySave()`. `setLocale` devuelve `true` (el idioma cambió) y el fallo llega a `onError`.
- **Cookie**: opción `sameSite: 'lax' | 'strict' | 'none'` (por defecto `lax`); `none` escribe `SameSite=None; Secure` (necesario en iframes de otro sitio, solo en https).
- **Estándar de archivos**: `src/i18n/actions/resolveLocale.ts` y `saveLocale.ts` (funciones async en React; `'use server'` en Next), importadas por `config.ts` (`resolve: resolveLocale`, `persist: { storage: 'cookie', save: saveLocale }`). La skill los genera siempre (en una app solo con cookie, `resolveLocale` devuelve `undefined` y `saveLocale` no hace nada, con `// TODO:`). La regla `i18n.md` lo documenta, junto con el matcher nuevo del proxy y el modelo.
- **Apps de `usage`** según su modo: `react` cookie + backend; `nextjs` solo cookie; `nextjs-url` y `turbo/docs` URL + backend (guardan); `turbo/web` cookie + backend. Usuario simulado `usr_1` por defecto (misma sesión en dos navegadores = dos dispositivos). Los `proxy.ts` con el matcher nuevo de F4.61. e2e: multi-dispositivo (dos contextos con `usr_1`), pestañas, backend caído con pendiente y reintento, iframe cross-site con `sameSite: 'none'` si el entorno lo permite (si no hay https, se documenta como no probado).

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`, `usage-backend`, `usage-turbo`

## Impact

`project/libs/packages/i18n`, `suit/front/deck-front-i18n` (plantillas de init), `suit/front/deck-front-rules/assets/rules/i18n.md`, `project/usage/{react,nextjs,nextjs-url,turbo}`, `project/usage/e2e`, changeset.
