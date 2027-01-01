# domain-doc Specification

## Purpose

Documentar una vista o un recurso de core en `DOMAIN.md` (F1.12).

## Requirements

### Requirement: Fusionar, no sobrescribir
La skill SHALL leer el `DOMAIN.md` existente completo y fusionarlo: corrige lo que el código contradice y conserva lo manual aún cierto.

#### Scenario: DOMAIN existente
- **WHEN** ya existe `DOMAIN.md` con una sección manual vigente
- **THEN** la sección se conserva en el resultado

### Requirement: Solo lo verificable
La skill MUST NOT inventar decisiones; un comportamiento sin fuente SHALL ir a «Preguntas abiertas».

#### Scenario: Comportamiento sin fuente
- **WHEN** el código hace algo raro y no hay change, commit ni explicación
- **THEN** se registra en «Preguntas abiertas» y no en «Decisiones»

### Requirement: Solo a pedido
La skill SHALL ejecutarse solo cuando el usuario lo pide; si detecta un `DOMAIN.md` desactualizado en otro trabajo, lo avisa en una línea sin reescribirlo.

#### Scenario: Modo audit
- **WHEN** el segundo argumento es `audit`
- **THEN** no edita archivos y lista los gaps con prioridad

### Requirement: DOMAIN.md por app y por recurso compartido
En un Turborepo la skill SHALL tratar una vista como parte de una app (`<app>/src/views/<feature>/`, app por `--app`, por la carpeta actual o por la ruta dada; si hay dos con esa vista, pregunta) y un recurso de core como parte del paquete compartido (`<packages.core>/src/<servicio>/…`), nombrando en este último las apps y vistas que lo consumen; el `DOMAIN.md` SHALL escribirse dentro de la carpeta objetivo y nunca en la raíz del monorepo. Una ruta que falta del config SHALL preguntarse al usuario y guardarse con `ensure-haui-deck.mjs set`.

#### Scenario: Vista de una app
- **WHEN** se documenta `users` con `--app web`
- **THEN** el archivo es `apps/web/src/views/users/DOMAIN.md`

#### Scenario: Recurso compartido
- **WHEN** se documenta `packages/core/src/users/v2`
- **THEN** el archivo es `packages/core/src/users/v2/DOMAIN.md` y lista las vistas de las apps que lo usan

### Requirement: Lectura previa del DOMAIN.md en cualquier app
El hook `domain-first` SHALL denegar la edición de un archivo de cualquier carpeta del proyecto (`apps/*`, `packages/*`) cuyo ancestro tenga un `DOMAIN.md` no leído en la sesión, y permitirla tras leerlo.

#### Scenario: Otra app
- **WHEN** se lee `apps/web/src/views/users/DOMAIN.md` y se edita `apps/admin/src/views/team/List.tsx`, que tiene su propio `DOMAIN.md`
- **THEN** se deniega la edición indicando `apps/admin/src/views/team/DOMAIN.md`

#### Scenario: Paquete del core
- **WHEN** se edita `packages/core/src/users/v2/list.get/a.ts` y existe `packages/core/src/users/v2/DOMAIN.md` sin leer
- **THEN** se deniega la edición
