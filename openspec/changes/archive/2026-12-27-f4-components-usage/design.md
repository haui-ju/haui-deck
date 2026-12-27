## Context

El doc ya existe; el change lo declara vigente y lo ata a la comprobación de docs. Los ejemplos de `f4-core-usage` lo ejercen.

## Decisions

- **Doc como propuesta, no como regla instalada.** Alternativa: llevarlo a `architecture.md`. Se descartó: sus filas «Propuesto» (componentes estándar, test de arquitectura) no están confirmadas.
- **Una fase, un archivo** (usuario, 2026-12-27): `index.tsx` elige la fase con `if` secuenciales sobre `feedback.phase`.
