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

### Requirement: Contrato de caja negra
La regla de arquitectura SHALL establecer que todo componente es una caja negra: el padre solo conoce sus props y lo que pinta o devuelve por callbacks, sin depender de los hooks, queries o store internos del componente.

#### Scenario: Componente con query interna
- **WHEN** un componente usa una query internamente
- **THEN** el padre solo le pasa las props de su contrato y no reproduce esa query

### Requirement: Glosario de tipos de componente
La regla SHALL definir cinco tipos —genérico, de app, común, de vista y de sección— con su ubicación, dónde se usan y qué pueden conocer, y SHALL indicar cuándo un componente sube o baja de tipo.

#### Scenario: Componente usado por dos secciones
- **WHEN** un componente de sección pasa a usarlo una segunda sección de la misma vista
- **THEN** la regla indica moverlo a `views/<feature>/components/common/`

#### Scenario: Componente usado por dos vistas que conoce la app
- **WHEN** un componente común pasa a usarlo una segunda vista y usa `core` o un store
- **THEN** la regla indica moverlo a `components/app/`

### Requirement: Regla de traza de endpoints
`deck-front-rules` SHALL instalar `endpoint-trace.md`, que indica usar `endpoint-find.mjs` para consultar la traza, no abrir completos `index.yml` ni `pending.yml`, y tratar el `.md` del endpoint como contrato.

#### Scenario: Instalación
- **WHEN** se ejecuta `apply-rules.mjs` en un proyecto nuevo
- **THEN** `.claude/rules/endpoint-trace.md` queda creado

### Requirement: Regla de ámbito
La regla de arquitectura SHALL establecer que todo componente, bloque, hook, lib o store vive en el ancestro común más bajo de quienes lo usan, con una escalera de ámbitos (proyecto, vista, componente, bloque) y ejemplos de su ubicación.

#### Scenario: Hook usado por una sola sección
- **WHEN** un hook de una vista solo lo usa una de sus secciones
- **THEN** la regla indica moverlo a `<sección>/hooks/`

#### Scenario: Hook usado por dos vistas
- **WHEN** un hook lo usan dos vistas
- **THEN** la regla indica `src/hooks/`

### Requirement: Anatomía de componente y bloque
La regla SHALL definir el componente como carpeta con `index.tsx` y, opcionalmente, `components/` recursivo, `blocks/`, `hooks/`, `lib/` y `store/`, y el bloque como unidad mínima (archivo o carpeta con `hooks/`, `lib/`, `store/`) que no contiene componentes ni bloques y pertenece a un solo componente.

#### Scenario: Bloque que necesitan dos componentes
- **WHEN** dos componentes hermanos necesitan el mismo bloque
- **THEN** la regla indica subirlo como componente

### Requirement: Límite de elementos por carpeta
La regla SHALL fijar un máximo de 10 elementos directos por carpeta de código, sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni `core/`.

#### Scenario: Carpeta con demasiados elementos
- **WHEN** una carpeta tiene 11 archivos de código
- **THEN** la regla indica agrupar por tema o mover cada pieza a su ámbito
