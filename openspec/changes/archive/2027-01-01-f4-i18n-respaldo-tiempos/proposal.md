## Why

F4.41. Pruebas de Fer en `project/usage/nextjs` (ver `docs/pasos/trazo.md`, sección i18n): si `resolve` (el backend) vence el timeout o falla, el servidor usa `defaultLocale` sin mirar la cookie; tras cambiar a inglés y hacer `router.refresh`, la página vuelve a pintarse en español aunque la cookie diga `en`. El timeout además ocurre en silencio (no llega a `onError`) y la carga del diccionario del idioma elegido no tiene timeout: en React con internet lento la página no se pinta hasta bajar todos los archivos.

## What Changes

- En Next (`loadI18n`) y en React (`I18n`): si `resolve` vence el timeout o falla, el idioma sale de la cookie/storage de `persist`, luego de `Accept-Language` o del navegador (si `detect` no es `false`) y por último de `defaultLocale`; es el mismo orden que cuando `resolve` no devuelve nada. En React la respuesta tardía de `resolve` se sigue aplicando (`applyLate`).
- El timeout de `resolve` se reporta a `onError` (y `console.error`) con un error con mensaje claro; la falla ya se reportaba.
- Nueva opción `loadTimeout` (milisegundos, por defecto 5000): si el diccionario del idioma inicial tarda más, se pinta `defaultLocale` (ya en el bundle) y la carga sigue en segundo plano; cuando termina se aplica ese idioma, salvo que el usuario ya haya elegido otro. Solo React: en Next el diccionario se carga en el servidor y `loadI18n` no lo recorta.
- El timeout de la carga también se reporta a `onError`.
- Next sigue llamando a `resolve` en cada petición (el backend es la fuente de verdad); eso no cambia.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`lib/i18n/index.ts`, `lib/i18n/i18n.type.ts`, `next/loadI18n.ts`, `next/next.type.ts`, `lib/createNextInstance` si aplica) y sus pruebas; JSDoc de `createI18n`/`loadI18n`; changeset del paquete.
