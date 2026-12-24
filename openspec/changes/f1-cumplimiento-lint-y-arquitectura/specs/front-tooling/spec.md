## ADDED Requirements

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
