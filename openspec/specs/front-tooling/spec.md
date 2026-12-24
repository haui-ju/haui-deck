# front-tooling Specification

## Purpose

Instalar en un proyecto la configuración de lint y formato y el test de arquitectura que hacen cumplir automáticamente las reglas de código del frontend (F1.13, F1.14).

## Requirements

### Requirement: Instalar plantillas de cumplimiento
La skill `deck-front-tooling` SHALL copiar `.oxlintrc.json`, `.prettierrc` y `tests/architecture/` al proyecto, registrando hashes y sin pisar archivos editados salvo con `--force`.

#### Scenario: Primera instalación
- **WHEN** se ejecuta en un proyecto sin esas configuraciones
- **THEN** quedan creados `.oxlintrc.json`, `.prettierrc` y `tests/architecture/` con estado `created`

#### Scenario: Archivo editado
- **WHEN** el usuario editó `.oxlintrc.json`
- **THEN** el estado es `skipped` y el archivo no cambia

### Requirement: Lint de las reglas de código
La plantilla de oxlint SHALL activar `no-ternary`, `no-console`, `max-depth` (2), la prohibición de `any`, `import type` y la detección de ciclos.

#### Scenario: Ternario
- **WHEN** un archivo contiene `const x = a ? b : c`
- **THEN** oxlint reporta `no-ternary`

### Requirement: Test de arquitectura
La plantilla de test SHALL fallar cuando un archivo de `src/` tiene un comentario distinto de `// TODO:` y directivas de herramientas, tiene más de un símbolo principal, o exporta algo que ningún archivo importa.

#### Scenario: Comentario prohibido
- **WHEN** `src/views/a/index.tsx` contiene `// calcula total`
- **THEN** el test falla señalando archivo y línea

#### Scenario: TODO permitido
- **WHEN** el archivo contiene `// TODO: soportar paginación`
- **THEN** el test no falla por ese comentario

#### Scenario: Capas de importación
- **WHEN** un archivo de `components/` importa de `store/`
- **THEN** el test falla indicando la capa infringida

### Requirement: Plantillas que ninguna herramienta del proyecto recoge
Los archivos de código que la skill instala (test de arquitectura y soporte) SHALL vivir en la skill con sufijo `.tmpl`, y `apply-tooling` SHALL quitar el sufijo al copiar, para que `vitest`, `tsc` y `oxlint` no los detecten dentro de `.claude/skills/`.

#### Scenario: Copia sin sufijo
- **WHEN** se instala `tests/architecture/support.ts.tmpl`
- **THEN** el proyecto recibe `tests/architecture/support.ts` y la skill no contiene archivos `*.test.*` ni `.ts`

### Requirement: Análisis independiente de la versión de TypeScript
El test de arquitectura SHALL analizar el código con `oxc-parser` y MUST NOT depender de la API de compilador de `typescript`.

#### Scenario: TypeScript 7
- **WHEN** el proyecto usa TypeScript 7 (sin `ts.SyntaxKind`)
- **THEN** el test de arquitectura se ejecuta y detecta las violaciones

### Requirement: Dependencias faltantes
La skill SHALL informar en `missing` las dependencias de desarrollo que `package.json` no declara: `oxlint`, `prettier`, `vitest`, `oxc-parser`, `typescript`, `@types/node`.

#### Scenario: Proyecto sin dependencias
- **WHEN** `package.json` no declara `oxc-parser`
- **THEN** `missing` lo incluye

### Requirement: No pasar en vacío
El test de arquitectura SHALL fallar cuando ninguna carpeta de `ARCH_SRC` existe o no contiene archivos `.ts`/`.tsx`.

#### Scenario: ARCH_SRC inexistente
- **WHEN** `ARCH_SRC=nope`
- **THEN** el test `source-found` falla con un mensaje que indica definir `ARCH_SRC`

### Requirement: Monorepo
Con varias raíces en `ARCH_SRC`, los exports de un paquete que otro paquete importa por su nombre SHALL considerarse consumidos, y las capas SHALL evaluarse por raíz.

#### Scenario: Import entre paquetes
- **WHEN** `a/src` importa `@m/b/lib/y` y `b/src/lib/y/index.ts` exporta un default
- **THEN** ese export no se reporta como sin consumidor

### Requirement: Capa de componentes de app
El test de arquitectura SHALL tratar `components/app/**` como la capa `app`, que puede importar de `app`, `components`, `lib`, `store` y `core`, y SHALL rechazar que un componente genérico importe de `app` o de `core`.

#### Scenario: Genérico importa de app
- **WHEN** `components/Generic/index.tsx` importa `../app/Shared`
- **THEN** el test falla con «components no puede importar de app»

#### Scenario: App usa core
- **WHEN** `components/app/Shared/index.tsx` importa un hook de `core`
- **THEN** el test de capas no reporta violación

### Requirement: Un componente de app lo usan al menos 2 vistas
El test SHALL fallar si un componente de `components/app` es alcanzado por menos de 2 vistas, contando las que llegan a él directamente o a través de otro componente de app.

#### Scenario: Una sola vista
- **WHEN** `components/app/Solo` solo lo importa `views/a`
- **THEN** el test falla indicando que pertenece a `views/<feature>/components/`

#### Scenario: Alcanzado por cadena
- **WHEN** `views/a` y `views/b` importan `components/app/Chain`, que importa `components/app/Inner`
- **THEN** `Inner` cumple porque lo alcanzan 2 vistas

### Requirement: Capa de hooks globales
El test de arquitectura SHALL tratar `src/hooks/` como la capa `hooks`, que puede importar de `hooks`, `lib` y `store`; los componentes y las vistas pueden importar de ella.

#### Scenario: Hook global importa de core
- **WHEN** un archivo de `src/hooks/` importa de `core`
- **THEN** el test falla indicando que `hooks` no puede importar de `core`

### Requirement: Tamaño de carpetas
El test SHALL fallar si una carpeta de código tiene más de 10 elementos directos (configurable con `ARCH_MAX_ENTRIES`), sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni la carpeta `core/`.

#### Scenario: Once componentes en una carpeta
- **WHEN** `views/c/` tiene 11 archivos de código
- **THEN** el test falla indicando agrupar por tema o mover cada pieza a su ámbito

### Requirement: Reglas de bloque
El test SHALL fallar si un bloque contiene `components/` o `blocks/`, o si un archivo de fuera del componente dueño importa uno de sus bloques.

#### Scenario: Bloque usado por un hermano
- **WHEN** `HeadA` importa un bloque de `MainA/blocks/`
- **THEN** el test falla indicando subirlo como componente

### Requirement: Ubicación en el ancestro común más bajo
El test SHALL fallar si una entrada de `hooks/`, `lib/`, `store/` o `common/` la usa una sola parte del ámbito que la contiene (la señala y sugiere su destino), o si la usa código de fuera de ese ámbito.

#### Scenario: Hook de vista con un solo consumidor
- **WHEN** `views/users/hooks/useUsersView.ts` solo lo usa `MainContentUsers`
- **THEN** el test falla sugiriendo `views/users/components/MainContentUsers/hooks/`

#### Scenario: Hook compartido por dos secciones
- **WHEN** `views/a/hooks/useShared.ts` lo usan `HeadA` y `MainA`
- **THEN** el test no reporta violación
