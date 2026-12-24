---
name: deck-core-init
description: >-
  Sets up haui-deck in the current project: writes .haui-deck/config.json
  (design/product docs, paths to endpoint docs and core), installs the reading
  rules and hooks (read DOMAIN.md before editing, refresh endpoint indexes).
  Safe to re-run. Use when the user runs /deck-core-init, after installing any
  haui-deck suit, or asks to init haui-deck.
disable-model-invocation: true
allowed-tools: Bash(node *ensure-haui-deck.mjs*), Bash(node *install-reading.mjs*)
---

# Deck init

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta, en orden:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs"
node "${CLAUDE_SKILL_DIR}/scripts/install-reading.mjs"
```

3. Responde corto: estado del config (`created`/`updated`/`unchanged`), `paths.core` y cuántos hooks nuevos se registraron.
4. `paths.core` es la carpeta detectada (`src/core` o `packages/common/src/core`) o `src/core` por defecto aunque aún no exista. Si el proyecto guarda su dominio en otro lado, dilo en una línea; el usuario lo edita en el config.
5. Si `settings.json` no es JSON válido (comentarios), el script no lo toca y lo dice: pide al usuario corregirlo.
6. Los hooks se ejecutan solo si su archivo existe; borrar uno no rompe las ediciones.
7. No crees DESIGN.md ni PRODUCT.md. No edites UI ni código.
