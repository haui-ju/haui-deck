---
name: deck-core-init
description: >-
  Sets up haui-deck in the current project: writes .haui-deck/config.yaml
  (design and product documents, plus the detected paths where libs, hooks,
  components and core live; in a Turborepo, the apps and the shared packages
  instead) and installs the cross-suit reading rule and the
  hook that forces reading DOMAIN.md before editing. "approve" marks the paths
  as approved by the user. Safe to re-run. Use when the user runs
  /deck-core-init, after installing any haui-deck suit, or asks to init
  haui-deck or to approve its paths.
argument-hint: "[approve | set <clave> <ruta>]"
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

   Con `$ARGUMENTS` = `approve`, ejecuta solo `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" approve` (después de mostrar las rutas y que el usuario las confirme) y para. Con `set <clave> <ruta>`, ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" set <clave> <ruta>` y para.
3. Si `backup` no es `null`, el `config.yaml` no se podía leer: el script lo copió ahí (`config.yaml.bak`) antes de reescribirlo; díselo al usuario para que recupere sus valores desde esa copia y, cuando los haya pasado al `config.yaml` nuevo, borre `config.yaml.bak` (no se versiona ni se usa después). Responde corto: estado del config (`created`/`updated`/`unchanged`), el de `reading.md` y cuántos hooks nuevos se registraron. Si `reading.md` sale `skipped` (editado a mano), dilo y pregunta si sobrescribir con `--force`.
4. **Sin `src/`:** si `srcWarning` no es `null` (la app tiene `app/` o `pages/` en su raíz y no `src/`; en un Turborepo, alguna app), muéstralo tal cual: el código siempre va en `src/` y `approve` se niega hasta que el usuario mueva `app/` a `src/app/` y ajuste los alias del `tsconfig` (la skill no mueve archivos).
5. **Rutas (`paths`):** el script las detecta (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`) y las deja con `paths.approved: false`. Si `pathsApproved` es `false`, muestra las rutas al usuario y pregunta si son correctas: las skills que escriben archivos (`/deck-core-add`, `/deck-front-i18n`, `/deck-front-endpoint`) se niegan hasta que se aprueben. Si el usuario las corrige, que edite `.haui-deck/config.yaml`; si las aprueba, ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" approve` (o `/deck-core-init approve`). Nunca apruebes sin que el usuario lo diga.
6. **Turborepo** (hay `turbo.json` en la raíz): no hay `paths`. El script escribe `workspace.apps` (carpetas de `apps/*` con `next`, o con `react` y `vite`), `packages.core` (`packages/core`, propuesta aunque no exista) y `packages.approved: false`. Muestra las apps detectadas, las omitidas (`workspace.skipped`, con su motivo) y `packages.core`, y pregunta si son correctas; aprueba con `approve` solo cuando el usuario lo diga. Las carpetas internas de cada app (vistas, hooks, store) siguen el estándar y sus alias están en el `tsconfig` de la app.
7. **`docs.endpoints`** (por defecto `docs/endpoints`) reemplaza a `paths.endpointDocs`: si el config antiguo lo tiene, el script lo migra conservando los comentarios.
8. **Ruta que falta:** cuando otra skill necesita una ruta que no está en el config (`MissingPathError` con `key` y `suggestion`), pregunta al usuario si la sugerida es correcta y, solo si la confirma (o da otra), guárdala con `node "${CLAUDE_SKILL_DIR}/scripts/ensure-haui-deck.mjs" set <paths|packages|docs>.<clave> <ruta>` (ruta relativa a la raíz, sin `..`). `set` nunca aprueba: tras guardar la ruta, la aprobación sigue siendo `approve`. `packages.*` solo existe en un Turborepo (sin `workspace` da error). La ruta no admite saltos de línea ni caracteres de control. En un Turborepo `set paths.*` da error (no hay `paths`: usa `packages.core`).
9. Otras suits agregan sus propias claves a `config.yaml` (`libs`, `catalog`…); este script las conserva, y los valores de `paths` que ya existan. El archivo es YAML con un subconjunto sin dependencias: `scripts/haui-config.mjs`.
10. Si queda un `.haui-deck/config.json` antiguo (`legacyJson: true`), no se lee: avisa que se puede borrar.
11. Si `settings.json` no es JSON válido (comentarios), el script no lo toca y lo dice: pide al usuario corregirlo.
12. No crees DESIGN.md ni PRODUCT.md. No edites UI ni código.
