## Why

F4.78. Fase de ruptura: `make-endpoint-doc.mjs` escribía fuera de `docs/endpoints` (incluso en `.claude/rules/`) con `..` en un path OpenAPI, `--service` u `--out`; `view-dictionary.mjs` escribía fuera del proyecto con `--view ../..` e inyectaba `--import` y nombres de vista en el TS generado; `init-services.mjs --write` perdía los comentarios del config y aceptaba argumentos ignorados en silencio.

## What Changes

- `make-endpoint-doc.mjs` y `plan-folder.mjs`: rechazan `..`, rutas absolutas y segmentos vacíos o con punto en servicio, endpoint y `--out`; la ruta final se resuelve y debe quedar dentro de `docs.endpoints` dentro del proyecto (también tras enlaces simbólicos); `kebab` descarta los puntos.
- `view-dictionary.mjs`: exige rutas aprobadas, valida `--view` dentro de la carpeta de vistas y `paths.views`, valida el especificador de `--import`, escapa todo texto que entra al TS y `humanize('ACTIVE')` da `Active`.
- `init-services.mjs --write`: edita `services:` en el texto (conserva comentarios), acepta rutas locales sin `./` o falla, no escribe sin filas y da error JSON con JSON mal formado.
- Errores en JSON con `nota` en estos scripts.

## Capabilities

### New Capabilities
- `endpoint-hardening`

## Impact

`suit/front/deck-front-endpoint/scripts`, `suit/front/deck-front-view-dictionary/scripts`, sus SKILL/referencias, `tests/front-rules/endpoint-hardening.test.mjs`, `package.json` (test). Fuera de alcance: `haui-config.mjs`, otras skills y `docs/ROADMAP.md`.
