## Decisiones

- **`persist` no cambia de forma**: solo se agregan `sameSite` a la cookie y el comportamiento de pendiente; `save` sigue dentro de `persist`.
- **Prioridad**: URL (modo URL) > pendiente > backend (si responde a tiempo) > cookie/storage > navegador/`Accept-Language` > `defaultLocale`. La elección del usuario durante la sesión gana a cualquier respuesta tardía (F4.61).
- **Reintentos en cliente**: fijos (2 reintentos: 1 s y 3 s) para `resolve`; `save` pendiente: `online`, próxima carga, 2 s/10 s/30 s. Todos se cancelan si el usuario elige otro idioma.
- **Revalidación al volver a la pestaña**: usa el mismo `resolve`; respeta pendiente y elección del usuario; `minInterval` evita ráfagas.
- **BroadcastChannel**: nombre `haui-i18n:<cookie>`; si no existe (SSR, navegadores viejos) se omite sin error.
- **Server action en Next**: el servidor la llama con `signal` (se aborta); el cliente la llama sin argumentos (no se puede serializar un `AbortSignal`).
- **Sin websockets** ni polling.
