---
name: deck-front-tooling
description: >-
  Installs the frontend compliance tooling into a project: oxlint config,
  prettier config (+ ignore for generated docs) and an architecture test (vitest) that enforces no comments,
  one main symbol per file, exports with a consumer and import layers. Safe to
  re-run; never overwrites files edited locally. Use when the user runs
  /deck-front-tooling, sets up lint or formatting for a React/TypeScript
  project, or asks to enforce the frontend rules automatically.
disable-model-invocation: true
argument-hint: "[--force]"
allowed-tools: Bash(node *apply-tooling.mjs*), Read
---

# Deck front tooling

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-tooling.mjs" $ARGUMENTS
```

3. Responde con una línea por archivo (`created`, `updated`, `unchanged`, `skipped`) y, al final, los comandos que faltan por instalar según `missing`: dependencias de desarrollo que el proyecto aún no tiene (`oxlint`, `prettier`, `vitest`, `oxc-parser`, `typescript`, `@types/node`).
4. Si hay `skipped` (editado a mano): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force`.
5. No instales dependencias ni edites código del proyecto salvo que el usuario lo pida.

Uso posterior: `oxlint src`, `prettier --check src`, `vitest run tests/architecture`. Para otra carpeta de código, `ARCH_SRC=apps/web/src,packages/ui/src`. El `tsconfig` que incluya `tests/` necesita `"types": ["node"]`. En monorepo, los exports de un paquete que otro paquete importa por su nombre (`@repo/ui/Button`) se consideran consumidos (no se resuelven archivo por archivo). `ARCH_MAX_ENTRIES` cambia el máximo de elementos por carpeta (por defecto 10). Si no hay código en `ARCH_SRC`, el test de arquitectura falla (no pasa en vacío).
