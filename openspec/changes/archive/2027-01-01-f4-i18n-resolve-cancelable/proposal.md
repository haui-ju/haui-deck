## Why

F4.51. Auditoría de `@haui-ju/i18n`: (1) al vencer `resolveTimeout` la promesa de `resolve` sigue viva (`withTimeout` no la cancela): con un backend lento cada petición deja una llamada pendiente y se acumulan; (2) un texto con `{constructor}`, `{toString}` o `{__proto__}` imprime `function Object() { [native code] }` porque el valor se busca en el prototipo; (3) el generador de `sync` escapa `\` y `'` pero no `\r`: una traducción con CRLF rompe la sintaxis del archivo generado.

## What Changes

- `Config.resolve` y `NextConfig.resolve` reciben `{ signal: AbortSignal }`. Al vencer `resolveTimeout` se llama `abort()`; `resolve()` sin parámetros sigue siendo válido. Un `resolve` que rechaza por el aborto no se reporta como error (ya se reportó el timeout).
- `Translate` (relleno y partes) solo usa parámetros propios (`Object.hasOwn`); un nombre que no lo sea queda vacío.
- `quote()` y el serializador del generador escapan `\r` (y `\u2028`/`\u2029` por compatibilidad con otras herramientas).

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`

## Impact

`project/libs/packages/i18n` (`lib/withTimeout`, `lib/i18n/index.ts`, `i18n.type.ts`, `next/loadI18n.ts`, `next/next.type.ts`, `lib/translate`), `suit/front/deck-front-i18n/scripts/i18n.mjs`, `i18n.md`, pruebas, changeset.
