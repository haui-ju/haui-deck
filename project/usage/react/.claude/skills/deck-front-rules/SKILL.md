---
name: deck-front-rules
description: >-
  Installs the frontend rules (code quality, architecture, state and data, core,
  endpoint trace, commits, and the optional i18n rule) into a project's
  .claude/rules/ so Claude follows them without being told again; they build on
  the shared base from /deck-core-rules. Safe to re-run; never overwrites rules
  edited locally. Use when the user runs /deck-front-rules, starts a
  React/TypeScript project, or asks to apply or update the frontend standards.
disable-model-invocation: true
argument-hint: "[--force]"
allowed-tools: Bash(node *apply-rules.mjs*), Read
---

# Deck front rules

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-rules.mjs" $ARGUMENTS
```

3. Responde con una línea por regla: `created`, `updated`, `unchanged` o `skipped`.
4. Si hay `skipped` (editada a mano): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force`.
5. Si no existe `.claude/rules/architecture-base.md` (compruébalo con Read), dile al usuario que ejecute `/deck-core-rules`: `architecture.md` se apoya en esa base.
6. No edites las reglas ni el código del proyecto.
