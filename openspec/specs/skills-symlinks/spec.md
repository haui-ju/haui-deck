# skills-symlinks Specification

## Purpose

TBD - created by archiving change f4-skills-symlinks. Update Purpose after archive.

## Requirements

### Requirement: rutas reales dentro del proyecto
`assertRealInside(root, target, label)` SHALL resolver con `fs.realpathSync` el ancestro existente más profundo de `target` (y `target` si existe, incluso un enlace a un archivo) y lanzar un error si no queda dentro de `realpath(root)`. Un enlace roto MUST rechazarse. `resolveApp`, `appsOf`, apply-tooling, view-dictionary (`dictionary.tsx`, `i18n/*.locale.ts`, `--core`), make-endpoint-doc y add SHALL usarlo antes de escribir.

#### Scenario: app enlazada fuera
- **WHEN** `workspace.apps.ext` es `apps/ext` y `apps/ext` es un enlace a `../../outside/ext`
- **THEN** `resolveApp`, `apply-tooling --app ext` y `appsOf` fallan y `outside/` queda vacía

#### Scenario: vista con enlaces
- **WHEN** `src/views/plants/i18n`, `src/views/plants/dictionary.tsx` o `--core` son enlaces que salen del proyecto
- **THEN** `view-dictionary.mjs` sale con 1, JSON con `nota`, y no escribe ni lee fuera

#### Scenario: doc de endpoint
- **WHEN** `docs/endpoints/evil` es un enlace a `outside/`
- **THEN** `make-endpoint-doc.mjs --service evil` sale con 1 sin escribir fuera

#### Scenario: enlace interno
- **WHEN** el enlace apunta a otra carpeta dentro del proyecto
- **THEN** la escritura se permite

### Requirement: rutas y notas
`assertRelativePath` SHALL rechazar rutas con unidad de Windows sin barra (`C:foo`). En `add`, `unlessSkill` con `.` o `..` MUST NOT ocultar la nota.

#### Scenario: unlessSkill punto
- **WHEN** una nota lleva `unlessSkill: ".."` y existe `.claude/skills`
- **THEN** la nota sigue activa
