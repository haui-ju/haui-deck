## Why

Al validar skill por skill aparecieron conceptos escritos en más de un lugar (estándares en las reglas, en `SOLUTIONS.md` y en `openspec/config.yaml`; el catálogo de skills en 5 archivos; la estructura de core en 3) y una frontera mezclada: `deck-core-init`, de la suit `core`, instalaba cosas de `front` (`paths`, el hook `refresh-index`, la traza de endpoints). Con varias fuentes de verdad es fácil contradecirse.

## What Changes

- **Frontera:** `deck-core-init` solo hace lo transversal (`config.json` con `design` y `product`, la regla `reading.md` de «`DOMAIN.md` primero» y su hook `domain-first`) y conserva las claves que agreguen otras suits. Lo de endpoints pasa a `front`: la regla `endpoint-trace.md` (la instala `deck-front-rules`), el hook `refresh-index` (se instala con `/deck-front-endpoint-index hook`) y los `paths` (opcionales, con defaults).
- **Una fuente por concepto:** `SOLUTIONS.md` pasa a registro de decisiones con enlace a la fuente; el `context` de `openspec/config.yaml` ya no repite estándares; el catálogo de skills vive solo en el README (ordenado); `CLAUDE.md` deja de repetir el catálogo y los comandos de instalación; `templates.md`, `core-make/SKILL.md` y `endpoint-index/SKILL.md` apuntan a `core.md` y `endpoint-trace.md` en vez de repetirlos.
- **`deck-meta-review-skill`:** se quita su `references/haui-deck.md` (repetía el catálogo y el layout) y gana un check de fuente única (L5).
- Se eliminan la suit `design` (vacía) y `suit/meta/README.md`.

## Features

Implementa F1.7 y F1.8 (MVP1, ajuste posterior al cierre).

## Out of scope

- Nuevas reglas o skills.
- Un script que genere el catálogo del README a partir de los `SKILL.md`.
