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

3. Responde corto: estado del config (`created`/`updated`/`unchanged`), `paths.core` detectado (o «sin core»), y cuántos hooks nuevos se registraron.
4. Si `paths.core` es `null` y el proyecto tiene una carpeta de dominio/API, dilo en una línea; no la inventes.
5. No crees DESIGN.md ni PRODUCT.md. No edites UI ni código.
