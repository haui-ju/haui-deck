---
name: deck-core-rules
description: >-
  Installs the shared architecture rule (scope, layers, index and barrels, folder
  size, tests, shape of a published package) into a project's .claude/rules/ so
  Claude follows it in any TypeScript project, front or back. Safe to re-run;
  never overwrites rules edited locally. Use when the user runs
  /deck-core-rules or asks to apply or update the common architecture standards.
disable-model-invocation: true
argument-hint: "[--force]"
allowed-tools: Bash(node *apply-rules.mjs*), Read
---

# Deck core rules

Las reglas que no dependen de la tecnología. Cada suit agrega las suyas encima (`/deck-front-rules` instala `architecture.md`, que se apoya en la base).

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-rules.mjs" $ARGUMENTS
```

3. Responde con una línea por regla: `created`, `updated`, `unchanged` o `skipped`.
4. Si hay `skipped` (editada a mano): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force`.
5. No edites las reglas ni el código del proyecto.
