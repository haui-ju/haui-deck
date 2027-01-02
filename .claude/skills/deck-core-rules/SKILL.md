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
allowed-tools: Bash(node *apply-rules.mjs*), Bash(node *ensure-haui-deck.mjs*), Read
---

# Deck core rules

Las reglas que no dependen de la tecnología. Cada suit agrega las suyas encima (`/deck-front-rules` instala `architecture.md`, que se apoya en la base).

Exige las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo): si el script lo reclama, indica `/deck-core-init` y luego `/deck-core-init approve` y detente. Si alguna regla no se puede escribir (p. ej. solo lectura), el script sale con un JSON de error y `written` con el estado de cada regla: muéstralo y pide corregir los permisos. Las reglas son del proyecto, no de una app (en una app normal sin `src/` y con `app/` o `pages/` en su raíz, la skill también se niega). En un Turborepo (`workspace` en `.haui-deck/config.yaml`) el script reescribe los `paths:` de cada regla con el prefijo de cada app de `workspace.apps` (`apps/web/src/**/*.{ts,tsx}`) y de `packages.core` (`packages/core/src/**/*.{ts,tsx}`); al agregar una app, vuelve a ejecutar la skill. El código siempre va en `src/`: si una app tiene `app/` en su raíz y no `src/`, la skill se niega (no escribe nada) y explica el paso: mover `app/` a `src/app/` y ajustar los alias del `tsconfig`; no mueve archivos. Si el error es `{ "missing", "suggestion", … }`, falta `packages.core`: pregunta al usuario si `suggestion` es correcta y guárdala con `node "${CLAUDE_SKILL_DIR}/../deck-core-init/scripts/ensure-haui-deck.mjs" set packages.<missing> <ruta>`; luego repite.

## Instructions

1. cwd = raíz del proyecto.
2. Ejecuta:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/apply-rules.mjs" $ARGUMENTS
```

3. Responde con una línea por regla: `created`, `updated`, `unchanged` o `skipped`.
4. Si hay `skipped` (editada a mano): dilo y pregunta si sobrescribir; solo entonces re-ejecuta con `--force`.
5. No edites las reglas ni el código del proyecto.
