## Why

Los componentes ya tenían tipos por alcance, pero `hooks`, `lib` y `store` no: cada tipo tenía reglas sueltas de «≥2 consumidores» y no existía un nivel global de hooks. Sin un criterio común las carpetas acaban con cientos de archivos de ámbitos distintos mezclados.

## What Changes

- **Regla única de ámbito:** una pieza (componente, bloque, hook, lib o store) vive en el ancestro común más bajo de quienes la usan.
- **Anatomía recursiva:** un componente es una carpeta con `index.tsx` y, opcionalmente, `components/` (recursivo), `blocks/`, `hooks/`, `lib/` y `store/`. El bloque es la unidad mínima: archivo, o carpeta si necesita hooks/lib/store propios, nunca con `components/` ni `blocks/`; pertenece a un solo componente y, si lo necesitan dos, sube como componente.
- **Nivel global de hooks:** `src/hooks/` para hooks usados por 2 o más vistas, con su fila en la tabla de imports.
- **Límite:** máximo 10 elementos directos por carpeta de código (`core/` exento).
- `state-and-data.md`: el reset al desmontar aplica a todo store no global. `architecture.md` deja de tener reglas sueltas de ≥2 consumidores y la vista usa `lib/` en lugar de `utils/` (que `code-quality.md` ya prohibía).
- **Test de arquitectura:** capa `hooks`, y pruebas nuevas de tamaño de carpeta, reglas de bloque y ubicación en el ancestro común más bajo.

## Features

Implementa F1.2 y F1.13 (MVP1, ajuste posterior al cierre).

## Out of scope

- Mover piezas automáticamente (el test solo informa y sugiere el destino).
- Excepciones por carpeta al límite de 10 más allá de la variable `ARCH_MAX_ENTRIES`.
