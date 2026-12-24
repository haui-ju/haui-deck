## MODIFIED Requirements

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
