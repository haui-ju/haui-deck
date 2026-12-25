## 1. Config en YAML (F4.10)

- [x] 1.1 `haui-config.mjs` (parser, serializador, `readConfig`, `requireApprovedPaths`) y copias en cada skill
- [x] 1.2 Migrar `deck-core-init`, `deck-core-add`, `deck-front-i18n`, `deck-front-endpoint-doc`, `deck-front-endpoint-index` (scan, hook) y los tests de arquitectura de i18n
- [x] 1.3 Test de sincronía de las copias y pruebas del lector

## 2. Rutas aprobadas (F4.11)

- [x] 2.1 `init` detecta `paths` con `approved: false`; `approve` conserva comentarios
- [x] 2.2 Compuerta en las skills que escriben; `lib.json` con `{lib}`, `{hooks}`…; quitar `--src`
- [x] 2.3 Probar en la app de ejemplo y actualizar docs (README, SOLUTIONS, avances, reglas)
