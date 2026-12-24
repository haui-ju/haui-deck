## ADDED Requirements

### Requirement: Imports sin `../`
El test de arquitectura SHALL fallar cuando un archivo importa con una ruta que empieza por `../`, indicando usar `./` dentro del componente o `@/` al cruzar ámbitos.

#### Scenario: Import con ../
- **WHEN** `views/w/index.tsx` importa `../../lib/zz`
- **THEN** el test falla señalando archivo, línea y el import

### Requirement: Pruebas obligatorias de mappers y libs
El test SHALL fallar cuando un mapper (`core/**/map*.ts`) o una lib (`lib/<nombre>/index.ts`) no tiene su prueba en `tests/` con la misma ruta, y SHALL indicar la ruta esperada.

#### Scenario: Mapper sin prueba
- **WHEN** existe `core/q/v1/l.get/mapQ.ts` sin `tests/core/q/v1/l.get/mapQ.test.ts`
- **THEN** el test falla con «falta tests/core/q/v1/l.get/mapQ.test.ts»

## MODIFIED Requirements

### Requirement: Tamaño de carpetas
El test SHALL imprimir un aviso cuando una carpeta de código tiene más de 10 elementos directos y fallar cuando tiene más de 20 (configurables con `ARCH_WARN_ENTRIES` y `ARCH_MAX_ENTRIES`), sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni la carpeta `core/`.

#### Scenario: Once componentes en una carpeta
- **WHEN** `views/c/` tiene 11 archivos de código
- **THEN** el test pasa e imprime un aviso

#### Scenario: Veintidós elementos
- **WHEN** `views/w/` tiene 22 archivos de código
- **THEN** el test falla indicando mover cada pieza a su ámbito o agrupar por tema

### Requirement: Instalar plantillas de cumplimiento
La skill `deck-front-tooling` SHALL copiar `.oxlintrc.json`, `.prettierrc`, `.prettierignore` y `tests/architecture/` al proyecto, registrando hashes y sin pisar archivos editados salvo con `--force`, y SHALL informar en `warnings` si `tsconfig.json` no define el alias `@/*`.

#### Scenario: Primera instalación
- **WHEN** se ejecuta en un proyecto sin esas configuraciones
- **THEN** quedan creados `.oxlintrc.json`, `.prettierrc` y `tests/architecture/` con estado `created`

#### Scenario: Archivo editado
- **WHEN** el usuario editó `.oxlintrc.json`
- **THEN** el estado es `skipped` y el archivo no cambia

#### Scenario: Sin alias
- **WHEN** `tsconfig.json` no define `@/*`
- **THEN** `warnings` indica cómo definirlo
