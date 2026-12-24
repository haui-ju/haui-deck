## Why

Al validar `architecture.md` quedaron cuatro políticas sin definir o mal definidas: el límite fijo de 10 elementos por carpeta no escala a proyectos grandes, los imports relativos largos (`../../../../lib/api`) se leen mal, la regla de Zod no coincidía con las plantillas de `core` y no había regla de pruebas.

## What Changes

- **Tamaño de carpeta:** aviso a los 10 elementos y fallo a los 20; se agrupa por tema solo cuando son del mismo tipo; un proyecto grande crece en profundidad.
- **Imports:** `./` dentro del componente, `@/` al cruzar ámbitos, nunca `../`; el alias se define en `tsconfig`, bundler y vitest. Las plantillas de `core` usan `@/`.
- **Zod:** solo entradas del usuario y del entorno; las respuestas del backend propio se tipan desde el `.md` del endpoint.
- **Pruebas:** en `tests/` con la misma estructura que `src/`; obligatorias en mappers, libs y hooks con lógica; flujos con Playwright. Nueva sección en `code-quality.md` y plantilla de prueba de mapper.
- **Test de arquitectura:** `folder-size` con aviso y fallo, `import-style` y `tests-exist`; `deck-front-tooling` avisa si `tsconfig` no define `@/*`.

## Features

Implementa F1.2 y F1.13 (MVP1, ajuste posterior al cierre).

## Out of scope

- Exigir pruebas de hooks con lógica (no se puede detectar automáticamente; queda como regla).
- Reglas de i18n, barrels y `// TODO` (siguen abiertas).
