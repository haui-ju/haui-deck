## 1. Estándares (F4.32)

- [x] 1.1 `suit/front/deck-front-rules/assets/rules/i18n.md`: sección del lock (versionado, `unverified`, adoptar o retraducir, fuente `defaultLocale`) — verificar con `pnpm test` (`tests/front-rules/i18n.test.mjs`)
- [x] 1.2 `docs/usage/i18n.usage.md`: mismo contenido que la regla y aclarar que `es` de los ejemplos es el `defaultLocale` — verificar con `pnpm test` (`tests/docs/usage.test.mjs`)

## 2. Script y skill (F4.32)

- [x] 2.1 `i18n.mjs`: `unverified` en `status` y en `check` (código 1) — verificar con pruebas nuevas en `tests/front-rules/i18n.test.mjs`
- [x] 2.2 `i18n.mjs`: comando `adopt` (`out: null`, rutas aprobadas) — verificar con pruebas de los escenarios «Adoptar» y «Cambio tras adoptar»
- [x] 2.3 `i18n.mjs`: lock estable, una entrada por línea — verificar con la prueba de escritura determinista
- [x] 2.4 `suit/front/deck-front-i18n/SKILL.md`: paso de `unverified` (preguntar adoptar o retraducir), `adopt` en `allowed-tools` y cierre con `check` — verificar con `/deck-meta-review-skill`

## 3. Prueba y cierre (F4.32)

- [x] 3.1 Reinstalar con `npx skills add ./suit/front --skill deck-front-i18n -a claude-code -y` y repetir en `project/usage/react`: borrar el lock, cambiar `nav.logout`, comprobar `unverified`, `adopt` y el conflicto posterior — criterio de salida de F4.32
- [x] 3.2 `pnpm test` en verde; ROADMAP F4.32 ✅; sincronizar el delta en `openspec/specs/front-i18n/`
