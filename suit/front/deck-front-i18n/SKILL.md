---
name: deck-front-i18n
description: >-
  Sets up and maintains optional i18n: validates libs.i18n in the config (locales
  and main language) and aborts on an invalid language, writes lib/i18n/locales.ts
  (the library itself comes from /deck-core-add i18n), and generates the other locales from the main one, translating only
  new or changed keys and keeping manual corrections. Use when the user runs
  /deck-front-i18n, enables or changes libs.i18n, adds a language, or edits a
  main locale dictionary.
disable-model-invocation: true
argument-hint: "[install | status | sync]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write, Edit
---

# Deck front i18n

La regla (formas del diccionario, uso con `useT`, carga) es `i18n.md`. Esta skill aplica el config y genera los idiomas.

## Instructions

1. cwd = raíz del proyecto. **Valida primero:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error (idioma inexistente, repetido, `main` fuera de `locales`, falta `libs.i18n`), muestra los errores tal cual y **detente**: no instales ni generes nada.
2. `install` (o primera vez): `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" install` escribe `lib/i18n/locales.ts` desde el config. Si devuelve `missingLib` (falta `lib/i18n` o `useT`), indica `/deck-core-add i18n`: esa skill mueve la librería, el hook y los tests `i18n-literals` e `i18n-scope`, e instala `zustand`, `react` y `react-dom` con aprobación del usuario. Los dos tests usan `tests/architecture/support.ts` (`/deck-front-tooling`).
3. `sync` (por defecto): `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. Si `indexes` no está vacío, `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" index` los regenera (también con un solo idioma). Por cada ítem con `pending`:
   - Traduce **solo** las claves de `pending` al idioma del ítem, conservando cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…); no traduzcas lo ya traducido.
   - Arma `{ "<scope>": { "<idioma>": { clave: valor } } }` en un archivo temporal y ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`.
   - Si `apply` devuelve errores (falta un valor, una variable cambiada…), corrige y repite; no escribe nada hasta que todo sea válido.
4. `conflicts` (la clave cambió en el principal y alguien corrigió la traducción a mano): no los resuelvas solo; muéstralos y pregunta cuál valor se queda. `edited` se respeta tal cual; `removed` se borra solo. `invalid` (una corrección a mano perdió un `{valor}` o una regla): avisa qué claves y pide corregirlas; no las reescribas. `orphans` (archivos de un idioma que ya no está en el config): avisa y pregunta si borrarlos.
5. Cierra con `check` y responde con lo escrito y lo pendiente. Un idioma nuevo en el config crea su archivo en cada ámbito.

## No hace

- No escribe el diccionario del idioma principal (lo escribe el usuario) ni cambia texto en el JSX.
