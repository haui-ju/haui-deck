---
name: deck-front-i18n
description: >-
  Sets up and maintains optional i18n on top of @haui-ju/i18n. With init it
  scaffolds config.ts, locale.map.ts and the default-locale dictionary; with
  sync (default) it translates the other locales from the default one keeping
  manual corrections and generates the typed loaders file. Use when the user
  runs /deck-front-i18n, enables i18n, adds a language, or edits a
  default-locale dictionary.
disable-model-invocation: true
argument-hint: "[init | sync]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write
---

# Deck front i18n

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. Esta skill crea las plantillas (`init`), genera `generated.ts` y los idiomas (`sync`). i18n se activa con la existencia de `src/i18n/config.ts`: no hay nada en `config.yaml`.

## Instructions

1. cwd = raíz del proyecto. Según `$ARGUMENTS`:
   - `init` → pasos de **Init** (abajo) y detente.
   - vacío o `sync` → si `src/i18n/config.ts` no existe, indica `/deck-front-i18n init` y detente; si existe, sigue.
   - otro valor → muestra `[init | sync]` y detente.
2. **Valida:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error de config (no de estado), muestra los errores tal cual y **detente**: no generes nada.
3. `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. La fuente es siempre `defaultLocale` de `config.ts`. Por cada ítem con `pending`:
   - Traduce **solo** esas claves al idioma del ítem, conservando cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…).
   - Arma `{ "<ámbito>": { "<idioma>": { clave: valor } } }` en un archivo temporal y ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`; `apply` también reescribe `generated.ts` y el lock.
   - Si `apply` devuelve errores, corrige y repite; no escribe nada hasta que todo sea válido.
4. Los demás estados no se resuelven solos:

   | Estado | Acción |
   | --- | --- |
   | `unverified` (existe pero no está en `.haui-deck/i18n.lock.json`) | Muestra las claves y pregunta: *adoptar* (`node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" adopt`, no toca los idiomas; un cambio posterior saldrá como `conflicts`) o *retraducir* (como `pending`) |
   | `conflicts` (cambió el idioma por defecto y alguien corrigió a mano) | Muestra ambos valores y pregunta cuál se queda |
   | `invalid` (una corrección a mano perdió un `{valor}` o una regla) | Avisa qué claves y pide corregirlas; no las reescribas |
   | `orphans` (idioma que ya no está en `locales`) | Avisa y pregunta si borrar los archivos |
   | `edited` | Se respeta tal cual |
   | `removed` | `apply` lo borra solo |

5. `apply` ya reescribe `generated.ts`. Solo si `generated` no es `ok` y no hubo `apply` (un solo idioma, vista nueva), ejecuta el comando interno `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" generate`.
6. Cierra con `check` y responde con lo escrito y lo pendiente (`check` falla mientras haya `pending` o `unverified`). Un idioma nuevo en `config.ts` crea su archivo en cada ámbito.

## Init

1. Pregunta los idiomas, el idioma por defecto y si el proyecto es Next.js, salvo que el usuario ya los dio.
2. Ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" init --locales es,en --default es [--next]`. Si devuelve errores (idioma inexistente o repetido…), muéstralos, vuelve a preguntar y no escribas nada.
3. Muestra `files` (`created` o `exists`) y `next` tal cual: instalar `@haui-ju/i18n` con el gestor del proyecto (pide aprobación) y declarar los alias `@i18n/*` y `@i18n-app/*`. Los `// TODO` de `resolve` y `save` son del usuario: dependen de su backend.
4. Termina indicando `/deck-front-i18n` para generar `generated.ts` y traducir.

## No hace

- `init` no pisa archivos existentes ni escribe `generated.ts`.
- No escribe el diccionario del idioma por defecto (lo escribe el usuario), no implementa `resolve` ni `save`, ni cambia texto en el JSX.
- No instala el paquete sin aprobación del usuario.
