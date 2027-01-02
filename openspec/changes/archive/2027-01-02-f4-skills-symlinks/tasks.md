## 1. Especificación

- [x] 1.1 Delta `skills-symlinks` (verificación: `openspec validate f4-skills-symlinks`)

## 2. Helper y scripts

- [x] 2.1 `assertRealInside` y `C:foo` en `haui-config.mjs` (copias idénticas) y `resolveApp` (verificación: `node tests/config/yaml.test.mjs`)
- [x] 2.2 apply-tooling, view-dictionary, make-endpoint-doc, scan y add comprueban la ruta real antes de escribir; `unlessSkill` con `.`/`..` (verificación: `node tests/config/symlinks.test.mjs`)

## 3. Pruebas

- [x] 3.1 `tests/config/symlinks.test.mjs` (fallan con la versión de HEAD) y `endpoint-hardening` con fixture propio (verificación: `node tests/front-rules/endpoint-hardening.test.mjs`)

## 4. Cierre

- [x] 4.1 `openspec validate f4-skills-symlinks`
