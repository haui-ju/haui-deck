# Cómo leer el proyecto

- La configuración del deck está en `.haui-deck/config.json` (`paths.core`, `paths.endpointDocs`, `design`, `product`). Léela en vez de explorar para encontrar esas carpetas.
- **`DOMAIN.md` primero:** si una vista o un recurso de `core/` tiene `DOMAIN.md`, se lee completo antes de planear o cambiar algo ahí. Explica el negocio, el flujo de datos y las decisiones tomadas; no se deshace una decisión registrada sin avisar. Un hook bloquea la edición hasta que se lea.
- **Trazabilidad de endpoints:** para saber qué vista, hook, service, endpoint o doc hay detrás de algo, usar
  `node .claude/skills/deck-front-endpoint-index/scripts/endpoint-find.mjs <texto>`
  (`--pending` para endpoints usados sin doc, `--uncovered` para docs sin `core`).
- **No abrir completos** `index.yml` ni `pending.yml` de `docs/endpoints/`: son salida generada y pesan miles de tokens. Tampoco se editan a mano; un hook los regenera al editar `core/`.
- Contrato de un endpoint: su `.md` en `docs/endpoints/`; no se inventan campos que no estén ahí.
