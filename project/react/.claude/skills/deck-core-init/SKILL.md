---
name: deck-core-init
description: >-
  Sets up haui-deck in the current project: writes .haui-deck/config.yaml
  (design and product documents, plus the detected paths where libs, hooks,
  components and core live) and installs the cross-suit reading rule and the
  hook that forces reading DOMAIN.md before editing. "approve" marks the paths
  as approved by the user. Safe to re-run. Use when the user runs
  /deck-core-init, after installing any haui-deck suit, or asks to init
  haui-deck or to approve its paths.
argument-hint: "[approve]"
disable-model-invocation: true
allowed-tools: Bash(node *ensure-haui-deck.mjs*), Bash(node *install-reading.mjs*)
---

# Deck core init

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta, en orden:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs"
node "${CLAUDE_SKILL_DIR}/scripts/install-reading.mjs"
```

   Con `$ARGUMENTS` = `approve`, ejecuta solo `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" approve` (después de mostrar las rutas y que el usuario las confirme) y para.
3. Responde corto: estado del config (`created`/`updated`/`unchanged`), el de `reading.md` y cuántos hooks nuevos se registraron. Si `reading.md` sale `skipped` (editado a mano), dilo y pregunta si sobrescribir con `--force`.
4. **Rutas (`paths`):** el script las detecta (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`, `endpointDocs`) y las deja con `paths.approved: false`. Si `pathsApproved` es `false`, muestra las rutas al usuario y pregunta si son correctas: las skills que escriben archivos (`/deck-core-add`, `/deck-front-i18n`, `/deck-front-endpoint-doc`, `/deck-front-endpoint-index`) se niegan hasta que se aprueben. Si el usuario las corrige, que edite `.haui-deck/config.yaml`; si las aprueba, ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" approve` (o `/deck-core-init approve`). Nunca apruebes sin que el usuario lo diga.
5. Otras suits agregan sus propias claves a `config.yaml` (`libs`, `catalog`…); este script las conserva, y los valores de `paths` que ya existan. El archivo es YAML con un subconjunto sin dependencias: `scripts/haui-config.mjs`.
6. Si queda un `.haui-deck/config.json` antiguo (`legacyJson: true`), no se lee: avisa que se puede borrar.
7. Si `settings.json` no es JSON válido (comentarios), el script no lo toca y lo dice: pide al usuario corregirlo.
8. No crees DESIGN.md ni PRODUCT.md. No edites UI ni código.
