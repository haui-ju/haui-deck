## 1. Frontera core/front

- [x] 1.1 `deck-core-init`: config sin `paths` que conserva claves ajenas; instala solo `reading.md` y el hook `domain-first`. Verificar: `tests/deck-core-init` y `scenarios.test.mjs`.
- [x] 1.2 Mover a front el hook `refresh-index` (`install-hook.mjs` en `deck-front-endpoint-index`) y la regla `endpoint-trace.md` en `deck-front-rules`. Verificar: pruebas de instalación del hook y regeneración.

## 2. Una fuente por concepto

- [x] 2.1 `SOLUTIONS.md` como registro con enlaces; `openspec/config.yaml` sin estándares; README con el catálogo ordenado; `CLAUDE.md` sin catálogo ni comandos duplicados. Verificar: lectura cruzada.
- [x] 2.2 `templates.md`, `core-make/SKILL.md` y `endpoint-index/SKILL.md` apuntan a `core.md` y `endpoint-trace.md`. Verificar: búsqueda de la estructura de core (una sola fuente).
- [x] 2.3 `deck-meta-review-skill`: quitar `haui-deck.md`, agregar el check L5 de fuente única. Verificar: la skill no referencia archivos inexistentes.
- [x] 2.4 Eliminar suit `design` vacía y `suit/meta/README.md`.

## 3. Integración

- [x] 3.1 Reinstalar en `project/pruebas/mvp1/app` y repetir lint, prettier, arquitectura y Playwright. Verificar: todo en verde.
