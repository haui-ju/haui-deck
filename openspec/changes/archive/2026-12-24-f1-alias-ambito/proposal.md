## Why

Tras validar las reglas, Fer decidió cuatro cosas: los imports `../../../` se leen mal y un solo alias `@/` tampoco dice a qué ámbito apunta; los tests por archivo estorban; los validadores deben poder importarse uno a uno; y los estilos no deben multiplicar archivos CSS por componente.

## What Changes

- **Alias por ámbito:** 6 alias fijos (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`) en lugar de `@/`; no hay alias por vista. El test de arquitectura los resuelve y `deck-front-tooling` avisa de los que falten en `tsconfig`.
- **Pruebas junto al código, por carpeta:** un `__test__/` por carpeta (endpoint, lib, componente), no un `.test` por archivo. Reemplaza `tests/` espejo. `tests-exist` exige el `__test__/` del mapper y de cada lib.
- **Validadores:** colección de piezas independientes: un archivo por validador y un `index.ts` que las reexporta (excepción justificada a «libs como clases estáticas»).
- **Estilos:** un solo CSS general en `src/styles/` (`globals.css` con Tailwind y los tokens `--st-*`, y `variants/<nombre>.css` para las variantes); sin un CSS por componente. Se registra la decisión y el árbol de ejemplo la muestra.

## Features

Implementa F1.2 y F1.13 (MVP1, ajuste posterior al cierre); precisa F2.1–F2.3 y F4.9.

## Out of scope

- i18n (F2.10): su forma se decide con código de ejemplo antes de escribirla.
- Implementar `lib/validate` (F4.9) y los estilos (MVP2).
