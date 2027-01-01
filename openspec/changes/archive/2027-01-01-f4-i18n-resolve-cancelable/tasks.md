## 1. Especificación

- [x] 1.1 Deltas: `specs/i18n-package/spec.md` (ADDED: resolve cancelable; parámetros propios; MODIFIED solo si contradice un requisito, copiar completo con todos sus escenarios) y `specs/front-i18n/spec.md` (ADDED: `\r` escapado)

## 2. Implementación

- [x] 2.1 `withTimeout` acepta un `AbortController` y lo aborta al vencer; `I18n.decide` y `next/loadI18n.ts` le pasan `signal` a `resolve`; el rechazo por aborto no llega a `onError`; tipos de `resolve` actualizados con JSDoc
- [x] 2.2 `Translate`: solo parámetros propios
- [x] 2.3 `i18n.mjs`: `quote` escapa `\r`, `\u2028`, `\u2029`; prueba en `tests/front-rules/i18n.test.mjs` (una traducción con CRLF genera un archivo válido que `node --check`/`tsc` aceptan)
- [x] 2.4 Pruebas del paquete: el signal se aborta al vencer el timeout; `resolve` sin parámetros sigue funcionando; el aborto no llama a `onError`; `{constructor}`, `{toString}`, `{__proto__}` rinden vacío; lo demás igual

## 3. Cierre

- [x] 3.1 `i18n.md` (resolve con `signal`: pásalo a `fetch`), changeset (minor), reinstalar skills (`npx skills add ./suit/front -a claude-code -y`), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-resolve-cancelable`
