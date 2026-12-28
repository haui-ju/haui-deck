# Trazabilidad de endpoints

- Para saber qué vista, hook, service, endpoint o doc hay detrás de algo, usar
  `node .claude/skills/deck-front-endpoint-index/scripts/endpoint-find.mjs <texto>`
  (`--pending` para endpoints del core sin doc, `--uncovered` para docs sin `core`; lo calcula al vuelo con los `queries.yml` y los nombres de los `.md`).
- **No recorrer a mano los `queries.yml`** (hay uno por carpeta del core con endpoints): son salida generada, no se editan; se regeneran con `/deck-front-endpoint-index` (el hook que instala `/deck-front-endpoint-init hook` lo hace al editar `core/`). Para consultar, `endpoint-find`.
- Cada carpeta del core con endpoints tiene un `queries.yml` generado (`endpoint`, `service`, `core`, `invalidates`, `usedBy`): no se edita a mano; se regenera con `/deck-front-endpoint-index`.
- El contrato de un endpoint es su `.md` en `docs/endpoints/`; no se inventan campos que no estén ahí. Si el backend cambió, se regenera el doc primero con `/deck-front-endpoint-doc`.
