---
name: deck-front-i18n
description: >-
  Maintains optional i18n on top of @haui-ju/i18n: translates the other locales
  from the default one keeping manual corrections, and generates the typed
  loaders file. Use when the user runs /deck-front-i18n, adds a language, or
  edits a default-locale dictionary. The first-time scaffold is
  /deck-front-i18n-init.
disable-model-invocation: true
argument-hint: "[sync | generate]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write, Edit
---

# Deck front i18n

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. Esta skill genera `generated.ts` y los idiomas; las plantillas las crea `/deck-front-i18n-init`. i18n se activa con la existencia de `src/i18n/config.ts`: no hay nada en `config.yaml`.

## Instructions

1. cwd = raíz del proyecto. Si `src/i18n/config.ts` no existe, indica `/deck-front-i18n-init` y detente.
2. **Valida:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error (falta `config.ts`, `locales`/`defaultLocale` no literales, idioma inexistente o repetido, `defaultLocale` fuera de `locales`), muestra los errores tal cual y **detente**: no generes nada.
3. `sync` (por defecto): `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. Por cada ítem con `pending`:
   - Traduce **solo** las claves de `pending` al idioma del ítem, conservando cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…); no traduzcas lo ya traducido.
   - Arma `{ "<ámbito>": { "<idioma>": { clave: valor } } }` en un archivo temporal y ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`; `apply` también reescribe `generated.ts`.
   - Si `apply` devuelve errores (falta un valor, una variable cambiada…), corrige y repite; no escribe nada hasta que todo sea válido.
4. `unverified` (la traducción existe pero no está en `.haui-deck/i18n.lock.json`: no se sabe si está al día con el idioma por defecto): **no la des por buena ni la retraduzcas sola**. Muestra las claves por ámbito e idioma y pregunta: *adoptar* (`node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" adopt`: crea el lock sin tocar los idiomas; un cambio posterior saldrá como `conflicts`) o *retraducir* (tradúcelas como `pending` y `apply`). El lock se versiona con el proyecto.
5. Si `generated` no es `ok` (por ejemplo, con un solo idioma o tras agregar una vista), `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" generate` lo regenera.
6. `conflicts` (la clave cambió en el idioma por defecto y alguien corrigió la traducción a mano): no los resuelvas solo; muéstralos y pregunta cuál valor se queda. `edited` se respeta tal cual; `removed` se borra solo. `invalid` (una corrección a mano perdió un `{valor}` o una regla): avisa qué claves y pide corregirlas; no las reescribas. `orphans` (archivos de un idioma que ya no está en `locales`): avisa y pregunta si borrarlos.
7. Cierra con `check` y responde con lo escrito y lo pendiente (`check` falla mientras haya `pending` o `unverified`). Un idioma nuevo en `config.ts` crea su archivo en cada ámbito.

## No hace

- No crea `config.ts` ni las plantillas (`/deck-front-i18n-init`).
- No escribe el diccionario del idioma por defecto (lo escribe el usuario), no implementa `resolve` ni `save`, ni cambia texto en el JSX.
