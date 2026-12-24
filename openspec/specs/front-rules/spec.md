# front-rules Specification

## Purpose

Instalar las reglas estándar del frontend (F1.1–F1.6) en `.claude/rules/` de un proyecto sin pisar lo que el usuario editó.

## Requirements

### Requirement: Instalar las reglas del deck
El sistema SHALL copiar cada archivo de `assets/rules/*.md` de la skill `deck-front-rules` a `.claude/rules/` del proyecto y registrar su hash en `.claude/rules/.haui-deck.json`.

#### Scenario: Primera instalación
- **WHEN** se ejecuta `apply-rules.mjs` en un proyecto sin `.claude/rules/`
- **THEN** cada regla queda en `.claude/rules/<nombre>.md` con estado `created`

#### Scenario: Re-ejecución sin cambios
- **WHEN** se ejecuta de nuevo sin cambios en el deck ni en el proyecto
- **THEN** cada regla queda con estado `unchanged`

### Requirement: No pisar ediciones locales
El sistema MUST NOT sobrescribir una regla cuyo contenido difiere del hash registrado, salvo con `--force`.

#### Scenario: Regla editada a mano
- **WHEN** el usuario editó `.claude/rules/code-quality.md` y el deck trae una versión nueva
- **THEN** el estado es `skipped` y el archivo conserva la edición

#### Scenario: Archivo previo no instalado por el deck
- **WHEN** existe `.claude/rules/commits.md` que el deck nunca instaló y su contenido difiere
- **THEN** el estado es `skipped`

#### Scenario: Actualización de una regla intacta
- **WHEN** el deck cambia una regla que el usuario no editó
- **THEN** el estado es `updated` y el archivo recibe la versión nueva

### Requirement: Carga por ruta
Las reglas de arquitectura, estado y core SHALL declarar `paths:` en su frontmatter para cargarse solo al editar los archivos que corresponden; `code-quality` y `commits` SHALL cargarse siempre.

#### Scenario: Regla de core
- **WHEN** se edita un archivo fuera de `core/`
- **THEN** `core.md` no se carga

### Requirement: Componentes de app
La regla de arquitectura SHALL definir `components/app/<Nombre>/` para componentes que conocen la app, se usan en 2 o más vistas, agrupan componentes genéricos y pueden tener hooks, store y acceso a `core`, y SHALL indicar que un componente usado por una sola vista vive en `views/<feature>/components/`.

#### Scenario: Componente de una sola vista
- **WHEN** un componente solo lo usa `views/orders`
- **THEN** la regla indica `views/orders/components/`

#### Scenario: Componente de dos vistas
- **WHEN** un componente que usa `core` y un store lo usan `views/orders` y `views/reports`
- **THEN** la regla indica `components/app/<Nombre>/`
