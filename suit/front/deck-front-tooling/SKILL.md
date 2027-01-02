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
argument-hint: "[--force] [--app <nombre>]"
allowed-tools: Bash(node *apply-tooling.mjs*), Read
---

# Deck front tooling

## Instructions

1. cwd = raíz del proyecto. Exige las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo): si el script lo reclama, indica `/deck-core-init` y luego `/deck-core-init approve` y detente. En un Turborepo (`workspace` en `.haui-deck/config.yaml`) instala en cada app de `workspace.apps`, o solo en la de `--app <nombre>`; el resultado viene agrupado por app (`apps.<nombre>`) y el manifiesto (`.haui-deck/tooling.json`) queda en la raíz. Una app que no existe se informa con la lista de apps: pídela de nuevo. No hay alias `@core` que exigir en las apps (el core es el paquete `@repo/core`).
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-tooling.mjs" $ARGUMENTS
```

3. Responde con una línea por archivo (`created`, `updated`, `unchanged`, `skipped`) y, al final, lo que falta según `missing` (dependencias de desarrollo: `oxlint`, `prettier`, `vitest`, `oxc-parser`, `typescript`, `@types/node`) y los `warnings` (por ejemplo, faltan los 6 alias de ámbito en `tsconfig.json`: `@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`; también deben definirse en el bundler y en `vitest`).
4. Si hay `skipped` (editado a mano): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force`.
5. No instales dependencias ni edites código del proyecto salvo que el usuario lo pida.

Uso posterior (comandos, `ARCH_*`, monorepo, vitest): [references/usage.md](references/usage.md).
