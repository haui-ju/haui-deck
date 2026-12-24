## Why

Fer quiere i18n opcional con una usabilidad mínima: un diccionario por pantalla, el idioma principal como fuente, los demás generados y textos que cambian según un valor sin `if` ni ternarios. La propuesta se discutió con código de ejemplo y se aprobó.

## What Changes

- Regla nueva `i18n.md` (instalada por `deck-front-rules`): se activa con `libs.i18n { locales, main }` en el config; diccionario `.ts` `as const` por ámbito con cuatro formas de valor (texto, inserción `{name}`, selección por valor, reglas numéricas con `=`, `<`, `<=`, `>`, `>=` y `other`); uso con `useT(i18n)` importado de `@hooks/useT`; el principal viaja en el bundle y los demás bajo demanda.
- El test de arquitectura no revisa los archivos `*.locale.ts` (datos generados con cabecera de «no modificar»).
- ROADMAP: F2.10 (regla) hecha; F2.11 (`/deck-front-i18n`) y F2.12 (`lib/i18n` y `useT`) pendientes.

## Features

Implementa F2.10 (regla). Agrega F2.11 y F2.12 al plan.

## Out of scope

- La skill `/deck-front-i18n` (F2.11) y la plantilla de `lib/i18n` y `useT` (F2.12): se construyen en el MVP2.
- Formateo de fechas, números y monedas por idioma.
