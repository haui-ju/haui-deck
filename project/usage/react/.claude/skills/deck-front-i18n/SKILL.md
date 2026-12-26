---
name: deck-front-i18n
description: >-
  Sets up and maintains optional i18n on top of @haui-ju/i18n: scaffolds
  src/i18n/config.ts, locale.map.ts and src/i18n-app/, reads locales and
  defaultLocale from config.ts (aborting on an invalid language), writes
  src/i18n/generated.ts (loaders and typed keys prefixed by owner folder), and
  generates the other locales from the default one, translating only new or
  changed keys and keeping manual corrections. Use when the user runs
  /deck-front-i18n, enables i18n, adds a language, or edits a default-locale
  dictionary.
disable-model-invocation: true
argument-hint: "[init | sync | generate]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write, Edit
---

# Deck front i18n

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. Esta skill crea las plantillas, genera `generated.ts` y los idiomas. i18n se activa con la existencia de `src/i18n/config.ts`: no hay nada en `config.yaml`.

## Instructions

1. cwd = raíz del proyecto. **`init`** (primera vez; pregunta los idiomas y el idioma por defecto si el usuario no los dio): `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" init --locales es,en --default es` (con `--next` en un proyecto Next). Crea `config.ts`, `locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts` sin pisar nada. Muestra `next` tal cual: instalar `@haui-ju/i18n` con el gestor del proyecto (pide aprobación) y declarar los alias `@i18n/*` y `@i18n-app/*`. Deja los `// TODO` de `resolve` y `save` para el usuario: dependen de su backend.
2. **Valida:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error (falta `config.ts`, `locales`/`defaultLocale` no literales, idioma inexistente o repetido, `defaultLocale` fuera de `locales`), muestra los errores tal cual y **detente**: no generes nada.
3. `sync` (por defecto): `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. Por cada ítem con `pending`:
   - Traduce **solo** las claves de `pending` al idioma del ítem, conservando cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…); no traduzcas lo ya traducido.
   - Arma `{ "<ámbito>": { "<idioma>": { clave: valor } } }` en un archivo temporal y ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`; `apply` también reescribe `generated.ts`.
   - Si `apply` devuelve errores (falta un valor, una variable cambiada…), corrige y repite; no escribe nada hasta que todo sea válido.
4. Si `generated` no es `ok` (por ejemplo, con un solo idioma o tras agregar una vista), `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" generate` lo regenera.
5. `conflicts` (la clave cambió en el idioma por defecto y alguien corrigió la traducción a mano): no los resuelvas solo; muéstralos y pregunta cuál valor se queda. `edited` se respeta tal cual; `removed` se borra solo. `invalid` (una corrección a mano perdió un `{valor}` o una regla): avisa qué claves y pide corregirlas; no las reescribas. `orphans` (archivos de un idioma que ya no está en `locales`): avisa y pregunta si borrarlos.
6. Cierra con `check` y responde con lo escrito y lo pendiente. Un idioma nuevo en `config.ts` crea su archivo en cada ámbito.

## No hace

- No escribe el diccionario del idioma por defecto (lo escribe el usuario), no implementa `resolve` ni `save`, ni cambia texto en el JSX.
- No instala el paquete sin aprobación del usuario.
