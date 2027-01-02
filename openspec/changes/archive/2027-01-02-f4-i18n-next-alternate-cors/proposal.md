## Why

F4.80. En la campaña de ruptura, en modo cookie de Next, una ráfaga alternada `en, es, en, es, en` en una pestaña terminó en `es` en todas las pestañas (fallaba en la mayoría de las repeticiones con dos pestañas). Causa: la cookie es compartida y cada pestaña sigue a la cookie al repintar (`reconcile`) y compara los mensajes del canal con lo que tiene pintado, no con el idioma al que va; los valores intermedios se adoptan o se ignoran fuera de orden. Además el backend de pruebas no admitía el origen de `vite preview` (5291).

## What Changes

- `NextSync` recuerda el idioma al que va la página (`wanted`: la última elección del usuario o el último mensaje adoptado, hasta que se pinta): los mensajes se comparan con él y `reconcile` no sigue a la cookie ni la pisa mientras la página va hacia un idioma que aún no pinta.
- `createNextInstance` pasa el idioma elegido a `onChoose`.
- El backend de pruebas (`project/usage/nestjs`) admite `http://localhost:5291` en CORS.
- Caso e2e de ráfaga alternada con dos pestañas en `tests/broadcast.spec.ts`.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`NextSync`, `createNextInstance` y sus pruebas), `project/usage/nestjs/src/main.ts`, `project/usage/e2e/tests/broadcast.spec.ts`, `docs/ROADMAP.md` (F4.80). Fuera de alcance: el modo URL y `@haui-ju/web`.
