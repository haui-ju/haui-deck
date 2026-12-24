## Why

Las reglas del front (`code-quality`, `architecture`) hoy solo dependen de que Claude las siga. En pickprompt y see-it-grab las hace cumplir un test de arquitectura propio y oxlint; en cada proyecto se vuelve a escribir. Hay que traerlos al deck como plantillas copiables para que el cumplimiento sea automático y no dependa de la memoria.

## What Changes

- Nueva skill `deck-front-tooling` (suit `front`) que copia al proyecto la configuración de lint, formato y test de arquitectura.
- Plantilla `.oxlintrc.json` con `no-ternary`, `no-console`, `max-depth`, `no-explicit-any`, `consistent-type-imports` y ciclos entre módulos.
- Plantilla de prettier.
- Plantilla de test de arquitectura (vitest) que comprueba: sin comentarios (salvo `// TODO` y directivas), un símbolo principal por archivo, exports con consumidor y capas de importación.
- La tabla «Qué comprueba cada herramienta» de `code-quality.md` se alinea con lo que cada plantilla realmente comprueba.

## Features

Implementa F1.13 y F1.14 (MVP1).

## Out of scope

- JSDoc obligatorio (no se puede comprobar con oxlint sin plugin); queda por revisión.
- Pruebas de carpetas por tema y de cajas negras (revisión a mano).
- Configuración de CI.
- Plantillas para back (MVP5).
