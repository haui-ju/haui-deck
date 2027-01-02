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

### Requirement: Regla común en Turborepo
En un Turborepo, `deck-core-rules` SHALL reescribir los `paths:` de `architecture-base.md` con el prefijo de cada app de `workspace.apps` y de `packages.core`, bajo `src/` de cada una (`<app>/src/**`; una app con `app/` en su raíz y sin `src/` se rechaza con el paso a seguir), con el mismo manifiesto de hashes; sin `packages.core` SHALL imprimir `{ missing, suggestion }` sin escribir nada.

#### Scenario: Globs de Turborepo
- **WHEN** hay las apps `web` y `admin` con `src/` y `packages.core` es `packages/core`
- **THEN** `architecture-base.md` declara `apps/web/src/**/*.{ts,tsx}`, `apps/admin/src/**/*.{ts,tsx}` y `packages/core/src/**/*.{ts,tsx}`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** el comando falla con un mensaje que explica mover `app/` a `src/app/` y ajustar los alias del `tsconfig`, y no escribe nada

#### Scenario: App normal
- **WHEN** el config no tiene `workspace`
- **THEN** `architecture-base.md` es idéntico al del deck

### Requirement: Regla de src/ en una app normal
`deck-core-rules` y `deck-front-rules` SHALL negarse, sin escribir nada, en una app normal con `app/` o `pages/` en su raíz y sin `src/`.

#### Scenario: App normal sin src
- **WHEN** la raíz tiene `app/` y no `src/`
- **THEN** el script sale con 1, explica el paso y no crea `.claude/rules`

### Requirement: rutas aprobadas y errores de escritura
`apply-rules.mjs` SHALL exigir las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo) con la guía fija `/deck-core-init` y `/deck-core-init approve`, y no escribir nada si faltan. Si una regla no se puede escribir, MUST seguir con las demás, dejar el manifiesto coherente con lo escrito y salir con 1 y un JSON `{ "ok": false, "errors", "written" }`.

#### Scenario: rutas sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** sale 1 con un JSON de error y no existe `.claude/rules/`

#### Scenario: regla de solo lectura
- **WHEN** una regla existente no se puede sobrescribir
- **THEN** `written` marca esa regla como `error`, las demás como escritas y el manifiesto tiene el hash de lo que quedó en disco
