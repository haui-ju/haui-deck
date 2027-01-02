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
argument-hint: "<lib> | list [--app <nombre>]"
allowed-tools: Bash(node *add.mjs*), Bash(node *ensure-haui-deck.mjs*), Read
---

# Deck core add

Mueve una librería del catálogo del deck (paquete `@haui-ju/<lib>` o archivos que se copian) al proyecto. Tipos de librería, `.npmrc`, opciones y destinos: [references/details.md](references/details.md).

## Instructions

1. cwd = raíz del proyecto (en un Turborepo, la raíz o la carpeta de una app: instala en la app resuelta, `--app <nombre>` gana; ver [references/details.md](references/details.md)). Si el error es `{ "missing", "suggestion", … }`, falta esa ruta en el config: pregunta al usuario si `suggestion` es correcta y guárdala con `node "${CLAUDE_SKILL_DIR}/../deck-core-init/scripts/ensure-haui-deck.mjs" set <sección>.<missing> <ruta>`; luego repite (el comando está en `deck-core-init`: si no está instalada, instálala antes con `npx skills add`). Una app inexistente se informa con la lista de apps. Las librerías de **copia** exigen que las rutas (`paths` de `.haui-deck/config.yaml`; en un Turborepo, `packages` si la librería escribe en el core) estén aprobadas (las de paquete no): si el script lo reclama, muestra las rutas al usuario y pide `/deck-core-init approve` (o que las edite); no sigas sin eso. Sin argumento o `list`: `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" list` y muestra las librerías.
2. **Plan, sin escribir nada:** `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" plan <lib>`. Muestra al usuario, en tablas cortas:
   - de un **paquete** (`kind: package`): el paquete, su versión exacta, sus `peers` y `npmrc.missing`. Si `npmrc.tokenSet` es `false` (no hay `GITHUB_TOKEN` ni un `_authToken` en el `.npmrc` del proyecto o en `~/.npmrc`), dile que exporte `GITHUB_TOKEN`; nunca pidas, leas ni escribas el valor del token;
   - `peersOutOfRange` (`{ name, required, found }`): los peers declarados por el paquete (`react`, `next`…) que el proyecto ya tiene en una versión fuera del rango; avisa al usuario antes de instalar (`notes` lo repite);
   - los archivos (`to`) de una **copia** con su estado: `new` (se crea), `same`, `update` (el deck cambió y tú no editaste), `edited` o `exists` (distinto: se **omite**);
   - las dependencias que faltan (`dependencies`, `devDependencies` y `peers`: los `peerDependencies` del paquete que la app no declara, p. ej. `axios` o `@tanstack/react-query`) con su versión y el gestor detectado (`manager`);
   - `needs` (archivos de otra skill que faltan, p. ej. `/deck-front-tooling`) y `notes`.
3. **Pide aprobación explícita** si faltan dependencias. No instales nada sin ella.
4. **Aplica** (en un paquete, `--install` escribe el `.npmrc` —sin la línea `${GITHUB_TOKEN}` si ya hay un token configurado— e instala el paquete con versión exacta y sus peers con la versión que declara):
   - con aprobación: `node "${CLAUDE_SKILL_DIR}/scripts/add.mjs" apply <lib> --install`;
   - si el usuario no quiere instalar: `… apply <lib> --no-install` (copia los archivos y deja las dependencias en `pendingDependencies`).
   Sin una de las dos opciones el script se niega si hay dependencias que instalar.
5. Un archivo `skipped` (editado a mano) se informa y solo se reemplaza con `--force` si el usuario lo pide.
6. Cierra con lo copiado, lo instalado y las `notes`; si hay `needs`, indica qué skill ejecutar. Sugiere correr las pruebas del proyecto.

## No hace

- No escribe configuración ni genera archivos: lo derivado del config (p. ej. `lib/i18n/locales.ts`) lo genera la skill de esa librería.
