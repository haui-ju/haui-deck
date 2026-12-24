---
name: deck-core-init
description: >-
  Sets up haui-deck in the current project: writes .haui-deck/config.json
  (design and product documents) and installs the cross-suit reading rule and
  the hook that forces reading DOMAIN.md before editing. Safe to re-run. Use
  when the user runs /deck-core-init, after installing any haui-deck suit, or
  asks to init haui-deck.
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

3. Responde corto: estado del config (`created`/`updated`/`unchanged`), el de `reading.md` y cuántos hooks nuevos se registraron. Si `reading.md` sale `skipped` (editado a mano), dilo y pregunta si sobrescribir con `--force`.
4. Otras suits agregan sus propias claves a `config.json` (p. ej. `paths`); este script las conserva.
5. Si `settings.json` no es JSON válido (comentarios), el script no lo toca y lo dice: pide al usuario corregirlo.
6. No crees DESIGN.md ni PRODUCT.md. No edites UI ni código.
