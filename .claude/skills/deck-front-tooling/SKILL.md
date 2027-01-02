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

1. cwd = raíz del proyecto. Exige las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo): si el script lo reclama, muestra su mensaje tal cual (sin config: `/deck-core-init` y luego `/deck-core-init approve`; con config: solo revisar las rutas y `/deck-core-init approve`) y detente. En un Turborepo (`workspace` en `.haui-deck/config.yaml`) instala en cada app de `workspace.apps`, o solo en la de `--app <nombre>`; sin `--app` el script avisa qué apps tocará (`warnings`) y lista lo que falta a cada una (`missingByApp`): muéstralo tal cual y, si hay una app fuera del deck (p. ej. la `docs` de create-turbo), ofrece limitarlo con `--app <nombre>`; el resultado viene agrupado por app (`apps.<nombre>`) y el manifiesto (`.haui-deck/tooling.json`) queda en la raíz. Una app que no existe se informa con la lista de apps: pídela de nuevo. No hay alias `@core` que exigir en las apps (el core es el paquete `@repo/core`).
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-tooling.mjs" $ARGUMENTS
```

3. Responde con una línea por archivo (`created`, `updated`, `unchanged`, `skipped`) y, al final, lo que falta según `missing` (dependencias de desarrollo: `oxlint`, `prettier`, `vitest`, `oxc-parser`, `typescript`, `@types/node`) y los `warnings` **tal cual** (están escritos en el script, con los fragmentos exactos: alias de ámbito en `tsconfig.json` —en Vite, `tsconfig.app.json` más `vite.config.ts`—, aviso de `.oxlintrc.json` existente, apps del Turborepo).
4. Si hay `skipped` (editado a mano, o un `.oxlintrc.json` que ya traía el proyecto, como Vite 8): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force` (pisa todos los `skipped`). Para combinar en vez de pisar, el aviso indica el archivo del deck del que copiar las reglas.
5. No instales dependencias ni edites código del proyecto salvo que el usuario lo pida.

Uso posterior (comandos, `ARCH_*`, monorepo, vitest): [references/usage.md](references/usage.md).
