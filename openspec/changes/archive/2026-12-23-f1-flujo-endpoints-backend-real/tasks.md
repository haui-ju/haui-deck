## 1. Decisiones

- [x] 1.1 Confirmar con el usuario las decisiones 1 y 2 de `design.md`. Verificar: decisión registrada en `docs/SOLUTIONS.md` con fecha.

## 2. Plantillas y reglas

- [x] 2.1 Escribir la regla de `<recurso>` en `core.md` y en `deck-front-core-make` (F1.15). Verificar: ejemplo de path anidado resuelto en `references/templates.md`.
- [x] 2.2 Crear plantilla `lib/api` y ajustar `templates.md` (F1.16). Verificar: el service de la plantilla compila contra la plantilla de `lib/api`.
- [x] 2.3 Ampliar el escáner del índice si la decisión 2 es la opción A (`Api.get(…)`). Verificar: caso nuevo en `tests/front-rules/endpoint-index.test.mjs`.

## 3. Prueba real

- [x] 3.1 Elegir un backend con OpenAPI y 3 endpoints (lista, detalle anidado, mutación) para `project/pruebas/mvp1` (FastAPI, OpenAPI 3.1, 6 endpoints). Verificar: spec accesible.
- [x] 3.2 Correr `/deck-core-init`, `/deck-front-endpoint-doc` y `/deck-front-core-make` sobre los 3 endpoints. Verificar: carpetas creadas según la regla.
- [x] 3.3 Correr `/deck-front-endpoint-index` y registrar hallazgos. Verificar: los 3 endpoints fuera de `pending` (cierra F1.17).
