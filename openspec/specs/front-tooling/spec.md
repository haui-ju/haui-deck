# front-tooling Specification

## Purpose

Instalar en un proyecto la configuración de lint y formato y el test de arquitectura que hacen cumplir automáticamente las reglas de código del frontend (F1.13, F1.14).

## Requirements

### Requirement: Instalar plantillas de cumplimiento
La skill `deck-front-tooling` SHALL copiar `.oxlintrc.json`, `.prettierrc`, `.prettierignore` y `tests/architecture/` al proyecto, registrando hashes y sin pisar archivos editados salvo con `--force`, y SHALL informar en `warnings` los alias de ámbito que `tsconfig.json` no define.

#### Scenario: Primera instalación
- **WHEN** se ejecuta en un proyecto sin esas configuraciones
- **THEN** quedan creados `.oxlintrc.json`, `.prettierrc` y `tests/architecture/` con estado `created`

#### Scenario: Archivo editado
- **WHEN** el usuario editó `.oxlintrc.json`
- **THEN** el estado es `skipped` y el archivo no cambia

#### Scenario: Sin alias
- **WHEN** `tsconfig.json` no define `@core/*`
- **THEN** `warnings` lista los alias que faltan y cómo definirlos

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
El test SHALL imprimir un aviso cuando una carpeta de código tiene más de 10 elementos directos y fallar cuando tiene más de 20 (configurables con `ARCH_WARN_ENTRIES` y `ARCH_MAX_ENTRIES`), sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni la carpeta `core/`.

#### Scenario: Once componentes en una carpeta
- **WHEN** `views/c/` tiene 11 archivos de código
- **THEN** el test pasa e imprime un aviso

#### Scenario: Veintidós elementos
- **WHEN** `views/w/` tiene 22 archivos de código
- **THEN** el test falla indicando mover cada pieza a su ámbito o agrupar por tema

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

### Requirement: Imports sin `../`
El test de arquitectura SHALL fallar cuando un archivo importa con una ruta que empieza por `../`, indicando usar `./` dentro del componente o el alias del ámbito al cruzar ámbitos, y SHALL resolver los 6 alias de ámbito en las demás pruebas (capas, ámbito, exports).

#### Scenario: Import con ../
- **WHEN** `views/w/index.tsx` importa `../../lib/zz`
- **THEN** el test falla señalando archivo, línea y el import

#### Scenario: Capa a través de un alias
- **WHEN** `components/G/index.tsx` importa `@core/q/v1/l.get/mapQ`
- **THEN** el test de capas falla indicando que components no puede importar de core

### Requirement: Pruebas obligatorias de mappers y libs
El test SHALL fallar cuando un mapper (`core/**/map*.ts`) no tiene su prueba en el `__test__/` de su carpeta o una lib (`lib/<nombre>/index.ts`) no tiene al menos una prueba en su `__test__/`, indicando la ruta esperada.

#### Scenario: Mapper sin prueba
- **WHEN** existe `core/q/v1/l.get/mapQ.ts` sin `core/q/v1/l.get/__test__/mapQ.test.ts`
- **THEN** el test falla con «falta core/q/v1/l.get/__test__/mapQ.test.ts»

### Requirement: Diccionarios fuera de las reglas de código
El test de arquitectura SHALL ignorar los archivos `*.locale.ts` (datos generados con cabecera de «no modificar»), de modo que su comentario no se reporte.

#### Scenario: Cabecera de generado
- **WHEN** `views/products/i18n/en.locale.ts` empieza con `// Generado por /deck-front-i18n. No modificar.`
- **THEN** el test de comentarios no lo reporta

### Requirement: Vista como carpeta con index.tsx
El test de arquitectura SHALL identificar la vista de un archivo como la carpeta más profunda de su ruta (antes de `components/`, `hooks/`, `store/`, `lib/`, `i18n/`, `types/` o `blocks/`) que tiene `index.tsx`, y los componentes de app SHALL contar vistas así.

#### Scenario: Dominio con dos vistas
- **WHEN** `views/billing/invoices` y `views/billing/payments` importan `components/app/Card`
- **THEN** el componente se considera usado por 2 vistas

### Requirement: Máximo de niveles de vistas
El test `views-nesting` SHALL fallar si una ruta tiene más de 4 niveles de vistas bajo `views/` (configurable con `ARCH_MAX_VIEW_DEPTH`).

#### Scenario: Quinto nivel
- **WHEN** existe `views/billing/invoices/detail/lines/extra/index.tsx`
- **THEN** el test falla indicando más de 4 niveles bajo `views/`

### Requirement: Tests administrados fuera de prettier
`deck-front-tooling` SHALL incluir `tests/architecture/` en el `.prettierignore` que instala.

#### Scenario: Prettier sobre el proyecto
- **WHEN** se ejecuta `prettier --write` sobre el proyecto
- **THEN** no reformatea `tests/architecture/` ni las marca como editadas

### Requirement: Tooling por app en Turborepo
Con `workspace` en el config, `apply-tooling.mjs` SHALL instalar las plantillas en cada app de `workspace.apps` (o solo en la de `--app`; una app inexistente falla listando las apps), guardar un único manifiesto `.haui-deck/tooling.json` en la raíz con rutas desde ella (`apps/web/tests/architecture/support.ts`), agrupar el resultado por app con sus `missing` y `warnings` (sin exigir el alias `@core`) y no crear `.haui-deck` dentro de las apps; el comportamiento sobre una app normal SHALL ser el de siempre.

#### Scenario: Todas las apps
- **WHEN** se ejecuta sin `--app` con las apps `web` y `admin`
- **THEN** existen `apps/web/tests/architecture/support.ts` y `apps/admin/.oxlintrc.json`, no existe `tests/architecture` en la raíz y `apps` del resultado tiene `web` y `admin`

#### Scenario: Una app
- **WHEN** se ejecuta con `--app admin`
- **THEN** solo se instala en `apps/admin` y una edición local de `apps/admin/.prettierrc` sale `skipped` hasta usar `--force`

#### Scenario: App inexistente
- **WHEN** se ejecuta con `--app nada`
- **THEN** el error nombra `nada` y lista las apps

### Requirement: rutas aprobadas
`apply-tooling.mjs` SHALL exigir las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo) y, si no lo están o falta el config, salir con 1 y un JSON de error con la guía fija `/deck-core-init` y `/deck-core-init approve`, sin escribir `.haui-deck/tooling.json` ni archivos.

#### Scenario: sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** sale 1 y no existe `.haui-deck/tooling.json`
