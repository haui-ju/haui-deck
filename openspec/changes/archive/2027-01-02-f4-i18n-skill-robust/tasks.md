## 1. Especificación

- [x] 1.1 Fila F4.84 en `docs/ROADMAP.md` y delta `front-i18n` (verificación: `openspec validate f4-i18n-skill-robust`)

## 2. Script

- [x] 2.1 Guardián local de escrituras con `preflight` en `apply` y `tidy` (verificación: `node tests/front-rules/i18n.test.mjs`)
- [x] 2.2 `maskCode` con plantillas anidadas, lectura de `locales`/`defaultLocale`/`routing` del primer nivel y comprobación de llaves tras insertar `broadcast`
- [x] 2.3 Claves de `Object.prototype`, `__proto__`, prefijos repetidos, tope de 200 niveles, `satisfies`, CRLF y claves Unicode

## 3. Pruebas y skill

- [x] 3.1 Pruebas `F4.84-1` a `F4.84-10` en `tests/front-rules/i18n.test.mjs` que fallan contra el script anterior (verificación: `I18N_SCRIPT_UNDER_TEST=<script anterior> node tests/front-rules/i18n.test.mjs`)
- [x] 3.2 `SKILL.md` y cabecera del script al día
