## Why

F4.10 y F4.11: la config del deck pasa a YAML (más limpio, admite comentarios) y las rutas donde se guarda cada cosa (libs, hooks, componentes, core…) deben ser aprobadas por el usuario antes de que cualquier skill escriba en ellas, porque `/deck-core-add` y las futuras skills mueven archivos a esas carpetas.

## What Changes

- **BREAKING**: `.haui-deck/config.json` pasa a `.haui-deck/config.yaml`, sin compatibilidad (un `config.json` antiguo se ignora y se avisa).
- Módulo `haui-config.mjs` (YAML mínimo sin dependencias: parser, serializador, `readConfig`, `requireApprovedPaths`), copiado en cada skill que lee el config y verificado por un test de sincronía.
- `/deck-core-init` detecta `paths` (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`, `endpointDocs`) y los escribe con `approved: false`; `approve` lo cambia a `true` conservando los comentarios.
- `/deck-core-add`, `/deck-front-i18n` (index, install, apply), `/deck-front-endpoint-doc` (sin `--dry-run`) y `/deck-front-endpoint-index` (escritura y hook) se niegan mientras las rutas no estén aprobadas; `lib.json` usa `{lib}`, `{hooks}`… y desaparece `--src`.
- Los tests de arquitectura de i18n leen el YAML con la copia de `haui-config.mjs` que lleva la librería i18n.

## Capabilities

### New Capabilities
- `config-yaml`: lector/escritor YAML compartido y compuerta de rutas aprobadas.

### Modified Capabilities
- `deck-init`, `endpoint-index`, `endpoint-doc`, `core-add`, `front-i18n`.

## Impact

`suit/core/*`, `suit/front/*`, `suit/libs/*`, `tests/`, README, SOLUTIONS, `docs/avances.md`. F1.7 queda como ✅ con el formato nuevo.
