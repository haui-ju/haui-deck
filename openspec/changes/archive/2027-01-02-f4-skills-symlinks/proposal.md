## Why

F4.83. Las comprobaciones de rutas de las skills son solo léxicas (sin `..`, sin rutas absolutas): una carpeta o un archivo que es un enlace simbólico a otro lugar hace que la skill escriba fuera del repositorio (`workspace.apps`, tooling, view-dictionary, make-endpoint-doc, add).

## What Changes

- `haui-config.mjs` (todas las copias): helper `assertRealInside(root, target, label)` que resuelve con `realpath` el ancestro existente más profundo y el propio destino, y exige que estén dentro de `realpath(root)`; `resolveApp` lo usa; `assertRelativePath` rechaza `C:foo`.
- `apply-tooling`, `view-dictionary`, `make-endpoint-doc`, `scan` (`appsOf`) y `add` comprueban la ruta real antes de escribir (y de leer `--core`), con los errores JSON con `nota`; todo se comprueba antes de escribir el primer archivo.
- `add`: `unlessSkill` con `.` o `..` ya no oculta notas.

## Capabilities

### New Capabilities
- `skills-symlinks`

## Impact

Implementa F4.83 (MVP4). `suit/*/*/scripts/haui-config.mjs`, `apply-tooling.mjs`, `view-dictionary.mjs`, `make-endpoint-doc.mjs`, `scan.mjs`, `add.mjs`, `tests/config/symlinks.test.mjs`. Fuera de alcance: `i18n.mjs` (otro change) y enlaces simbólicos en lecturas que no influyen en lo que se escribe.
