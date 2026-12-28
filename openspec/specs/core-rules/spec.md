# core-rules Specification

## Purpose

Instalar y definir la regla de arquitectura común a cualquier proyecto TypeScript (F4.30).

## Requirements

### Requirement: Instalar la regla de arquitectura común
La skill `deck-core-rules` SHALL copiar `assets/rules/architecture-base.md` a `.claude/rules/` con el mismo script y el mismo manifiesto de hashes que `deck-front-rules`, sin pisar ediciones locales (salvo `--force`).

#### Scenario: Primera instalación e idempotencia
- **WHEN** se ejecuta `apply-rules.mjs` dos veces en un proyecto limpio
- **THEN** `architecture-base.md` sale `created` y luego `unchanged`

#### Scenario: Convive con las reglas de front
- **WHEN** se ejecutan `deck-core-rules` y `deck-front-rules` en el mismo proyecto
- **THEN** el manifiesto tiene el hash de ambas reglas y ninguna pisa a la otra

### Requirement: La base no depende de la tecnología
`architecture-base.md` SHALL fijar la regla de ámbito (ancestro común más bajo), las capas, cuándo un `index` es barrel, el tamaño de carpeta (aviso a 10, fallo a 20), las pruebas en un `__test__/` por carpeta y la forma de un paquete publicado (`lib/<nombre>/index.ts`, entradas de subruta como carpetas, adaptadores por framework como subrutas), sin mencionar vistas, componentes de app ni `core` de front.

#### Scenario: Paquete publicado
- **WHEN** se abre `architecture-base.md`
- **THEN** muestra un árbol de paquete con `lib/<nombre>/index.ts`, `__test__/` por carpeta y `react/index.ts` como entrada de subruta

#### Scenario: Sin front
- **WHEN** se busca `views/` o `components/app` en la base
- **THEN** no aparecen
