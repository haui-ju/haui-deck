## 1. Endpoint

- [x] 1.1 `make-endpoint-doc.mjs` y `plan-folder.mjs` acotan service, endpoint y out (verificación: `node tests/front-rules/endpoint-hardening.test.mjs`)

## 2. View dictionary

- [x] 2.1 `view-dictionary.mjs`: rutas aprobadas, `--view`, `--import`, escape y `humanize` (verificación: `node tests/front-rules/endpoint-hardening.test.mjs`)

## 3. init-services

- [x] 3.1 `--write` conserva comentarios, rutas locales sin `./`, sin filas no escribe, JSON mal formado (verificación: `node tests/front-rules/endpoint-hardening.test.mjs`)

## 4. Errores y cierre

- [x] 4.1 Errores JSON con `nota` y `openspec validate f4-endpoint-dictionary-hardening`
