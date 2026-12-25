---
name: deck-core-add
description: >-
  Moves a library from the haui-deck catalog (api, i18n…) into the current
  project: shows which files will be copied and which npm dependencies are
  missing, waits for the user's approval, installs the dependencies and copies
  the files without overwriting local edits. Files are fetched from GitHub on
  demand. Use when the user runs /deck-core-add, asks to add or install a deck
  library, or another skill reports that a library is missing.
disable-model-invocation: true
argument-hint: "<lib> | list"
allowed-tools: Bash(node *add.mjs*), Read
---

# Deck core add

El catálogo es el mini repo `project/libs/` del repositorio del deck: código real y probado (`src/`), un `package.json` con las versiones y un manifiesto `catalog/<nombre>.json` por librería. Esta skill no lleva archivos de librerías: los trae de GitHub al momento (solo `project/libs`) o de una carpeta local con `--source`.

## Instructions

1. cwd = raíz del proyecto. `plan` y `apply` exigen que las rutas (`paths` de `.haui-deck/config.yaml`) estén aprobadas: si el script lo reclama, muestra las rutas al usuario y pide `/deck-core-init approve` (o que las edite); no sigas sin eso. Sin argumento o `list`: `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" list` y muestra las librerías.
2. **Plan, sin escribir nada:** `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" plan <lib>`. Muestra al usuario, en tablas cortas:
   - los archivos (`to`) con su estado: `new` (se crea), `same`, `update` (el deck cambió y tú no editaste), `edited` o `exists` (distinto: se **omite**);
   - las dependencias que faltan (`dependencies` y `devDependencies`) con su versión y el gestor detectado (`manager`);
   - `needs` (archivos de otra skill que faltan, p. ej. `/deck-front-tooling`) y `notes`.
3. **Pide aprobación explícita** si faltan dependencias. No instales nada sin ella.
4. **Aplica:**
   - con aprobación: `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" apply <lib> --install`;
   - si el usuario no quiere instalar: `… apply <lib> --no-install` (copia los archivos y deja las dependencias en `pendingDependencies`).
   Sin una de las dos opciones el script se niega si hay dependencias que instalar.
5. Un archivo `skipped` (editado a mano) se informa y solo se reemplaza con `--force` si el usuario lo pide.
6. Cierra con lo copiado, lo instalado y las `notes`; si hay `needs`, indica qué skill ejecutar. Sugiere correr las pruebas del proyecto.

## Opciones

- `--source <carpeta | url | github:dueño/repo>` y `--ref <rama o tag>`: por defecto `github:haui-ju/haui-deck` en `main`. También se pueden fijar en `.haui-deck/config.yaml` (`catalog:` con `source` y `ref`); para un repositorio privado usa su URL SSH.
- Los destinos salen de `paths`: `src/lib/x` del catálogo va a `paths.lib`, `src/hooks` a `paths.hooks`, y así `components`, `core`, `views` y `store`; lo demás (`tests/…`) conserva su ruta. Para otra carpeta se edita el config, no hay opción.
- Lo copiado se registra en `.haui-deck/libs.lock.json` (hash por archivo) para no pisar ediciones.

## No hace

- No escribe configuración ni genera archivos: lo derivado del config (p. ej. `lib/i18n/locales.ts`) lo genera la skill de esa librería.
