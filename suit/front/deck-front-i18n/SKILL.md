---
name: deck-front-i18n
description: >-
  Sets up and maintains optional i18n on top of @haui-ju/i18n. With init it
  scaffolds config.ts, locale.map.ts and the default-locale dictionary; with
  sync (default) it makes the other locales match the default one without
  questions (manual edits in them do not survive) and generates the typed
  loaders file. Use when the user runs /deck-front-i18n, enables i18n, adds a
  language, or edits a default-locale dictionary.
disable-model-invocation: true
argument-hint: "[init | sync]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write
---

# Deck front i18n

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. Esta skill crea las plantillas (`init`), genera `generated.ts`, un bundle por idioma y los idiomas (`sync`). i18n se activa con la existencia de `src/i18n/config.ts`: no hay nada en `config.yaml`.

## Instructions

1. cwd = raíz del proyecto. Si el script se niega por rutas sin aprobar, indica `/deck-core-init approve` y detente. Según `$ARGUMENTS`:
   - `init` → pasos de **Init** (abajo) y detente.
   - vacío o `sync` → si `src/i18n/config.ts` no existe, indica `/deck-front-i18n init` y detente; si existe, sigue.
   - otro valor → muestra `[init | sync]` y detente.
2. **Valida:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error de config (no de estado), muestra los errores tal cual y **detente**: no generes nada.
3. **Limpia sin preguntar:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" tidy` (borra los archivos de idiomas que ya no están en `locales`, deja como diccionario propio el nuevo idioma por defecto si venía generado y migra el lock global viejo y rehace `.haui-deck/i18n/`: un lock por ámbito y su `index.json`). Informa `deleted`, `promoted` y `migrated`.
4. `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. La fuente es siempre `defaultLocale` de `config.ts`. **Sin preguntar**, por cada ítem traduce las claves de `pending` y de `retranslate` (cambió el idioma por defecto, edición a mano, sin entrada en el lock o `invalid`: el idioma por defecto gana, incluso sobre una edición a mano):
   - Conserva cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…); usa `retranslate[clave].value` como texto fuente.
   - Arma `{ "<ámbito>": { "<idioma>": { clave: valor } } }` en un archivo temporal y ejecuta **un solo** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`; `apply` también reescribe `generated.ts`, los bundles por idioma (`src/i18n/bundles/<idioma>.bundle.ts`, un archivo por idioma no principal que junta todos sus ámbitos) y el lock del ámbito.
   - Si `apply` devuelve errores, corrige y repite; no escribe nada hasta que todo sea válido.
5. `removed` (claves que ya no existen en el idioma por defecto) lo borra `apply`. Un idioma nuevo en `locales` sale como `pending` en cada ámbito y `apply` crea su archivo.
6. `apply` ya reescribe `generated.ts` y los bundles. Solo si `generated` no es `ok` y no hubo `apply` (un solo idioma, vista nueva), ejecuta el comando interno `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" generate`.
7. Cierra con `check` y responde con lo escrito y lo pendiente (`check` falla mientras haya `pending` o `retranslate`; `sync` lo resuelve). Lista una línea por cada valor pisado de `retranslate`: `<ámbito>/<idioma> <clave>: <previous> → <nuevo>`.

## Init

1. Pregunta los idiomas, el idioma por defecto y si el proyecto es Next.js, salvo que el usuario ya los dio.
2. Ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" init --locales es,en --default es [--next]`. Si devuelve errores (idioma inexistente o repetido…), muéstralos, vuelve a preguntar y no escribas nada.
3. Muestra `files` (`created` o `exists`) y `next` tal cual: instalar `@haui-ju/i18n` con el gestor del proyecto (pide aprobación) y declarar los alias `@i18n/*` y `@i18n-app/*`. Los `// TODO` de `resolve` y `save` son del usuario: dependen de su backend.
   `config.ts` ya trae `resolveTimeout: 1_500` (y `loadTimeout: 5_000` en React) explícitos: todos los tiempos del paquete, incluido `maxAge` de la cookie, van en **milisegundos**. `resolveTimeout` retrasa el primer pintado; ajústalo a tu backend.
4. Termina indicando `/deck-front-i18n` para generar `generated.ts` y traducir.

## No hace

- `init` no pisa archivos existentes ni escribe `generated.ts`.
- No escribe el diccionario del idioma por defecto (lo escribe el usuario), no implementa `resolve` ni `save`, ni cambia texto en el JSX.
- No instala el paquete sin aprobación del usuario.
