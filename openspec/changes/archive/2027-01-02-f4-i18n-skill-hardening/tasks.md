## 1. Especificación

- [x] 1.1 Delta `front-i18n` (verificación: `openspec validate f4-i18n-skill-hardening`)

## 2. Script

- [x] 2.1 `apply` solo en ámbitos descubiertos, validación previa y fallos de escritura informados (verificación: `node tests/front-rules/i18n.test.mjs`)
- [x] 2.2 Lector de literales sin ejecutar código y comentarios ignorados en `config.ts` (verificación: `node tests/front-rules/i18n.test.mjs`)
- [x] 2.3 `tidy` con respaldo, guías con `--app`, `generated.ts` seguro (verificación: `node tests/front-rules/i18n.test.mjs`)
- [x] 2.4 Notas según el estado real, validación de argumentos y errores JSON (verificación: `node tests/front-rules/i18n.test.mjs`)

## 3. Skill y reglas

- [x] 3.1 `SKILL.md` y `i18n.md` con respaldos y guías (verificación: `node tests/front-rules/apply-rules.test.mjs`)

## 4. Cierre

- [x] 4.1 `openspec validate f4-i18n-skill-hardening` y `node tests/front-rules/i18n.test.mjs` (pruebas de ruptura F4.76-1 a F4.76-12 fallan con el script anterior)
