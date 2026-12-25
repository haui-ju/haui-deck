## Why

La estructura de ejemplo al inicio de `architecture.md` no mostraba el i18n, aunque ya forma parte de cómo se organiza un proyecto.

## What Changes

- El árbol de ejemplo incluye `libs.i18n` en el config, `i18n-literals` en el test de arquitectura, `src/i18n/` del componente raíz, `hooks/useT.ts`, `lib/i18n/` y la carpeta `i18n/` de una sección, con quién escribe cada archivo (el usuario o `/deck-front-i18n`).

## Features

Precisa F1.2 y F2.10.

## Out of scope

- Cambios en la regla de i18n.
