# Trazabilidad de endpoints

- Para saber qué vista, hook, service, endpoint o doc hay detrás de algo, usar
  `node .claude/skills/deck-front-endpoint-index/scripts/endpoint-find.mjs <texto>`
  (`--pending` para endpoints usados sin doc, `--uncovered` para docs sin `core`).
- **No abrir completos** `index.yml` ni `pending.yml` de `docs/endpoints/`: son salida generada y pesan miles de tokens. Tampoco se editan a mano; se regeneran con `/deck-front-endpoint-index` (el hook `/deck-front-endpoint-index hook` lo hace al editar `core/`).
- Cada carpeta del core con endpoints tiene un `queries.yml` generado (`endpoint`, `service`, `core`, `invalidates`, `usedBy`): no se edita a mano; se regenera con `/deck-front-endpoint-index`.
- El contrato de un endpoint es su `.md` en `docs/endpoints/`; no se inventan campos que no estén ahí. Si el backend cambió, se regenera el doc primero con `/deck-front-endpoint-doc`.
