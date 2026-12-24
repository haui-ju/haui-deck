## 1. Skill y script

- [ ] 1.1 Crear `suit/front/deck-front-tooling/SKILL.md` y `scripts/apply-tooling.mjs` con manifiesto de hashes (F1.13, F1.14). Verificar: prueba en `tests/front-rules/` análoga a `apply-rules`.
- [ ] 1.2 Plantilla `.oxlintrc.json` y `.prettierrc` en `assets/`. Verificar: oxlint reporta un ternario de prueba en `project/example`.

## 2. Test de arquitectura

- [ ] 2.1 Regla «sin comentarios» (con excepciones TODO y directivas). Verificar: casos válidos e inválidos.
- [ ] 2.2 Regla «un símbolo principal por archivo». Verificar: casos válidos e inválidos.
- [ ] 2.3 Regla «exports con consumidor». Verificar: export sin uso falla.
- [ ] 2.4 Regla de capas de importación según `architecture.md`. Verificar: `components` → `store` falla.

## 3. Integración

- [ ] 3.1 Alinear la tabla §9 de `code-quality.md` con lo que se comprueba de verdad y reinstalar reglas. Verificar: `pnpm test`.
- [ ] 3.2 Instalar en `project/example` y correr lint + test de arquitectura sobre su código de ejemplo. Verificar: verde con código válido, rojo con una violación sembrada (cierra F1.13 y F1.14).
