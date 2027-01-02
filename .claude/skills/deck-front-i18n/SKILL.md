---
name: deck-front-i18n
description: >-
  Sets up and maintains optional i18n on top of @haui-ju/i18n. With init it
  scaffolds config.ts, the actions (resolveLocale, saveLocale), locale.map.ts
  and the default-locale dictionary; with
  sync (default) it makes the other locales match the default one without
  questions (manual edits in them do not survive) and generates the typed
  loaders file. With add-broadcast-channel it connects the tab sync of
  @haui-ju/web, guiding through the missing steps. Use when the user runs
  /deck-front-i18n, enables i18n, adds a language, edits a default-locale
  dictionary, or wants the language synced between tabs.
disable-model-invocation: true
argument-hint: "[init | sync | add-broadcast-channel] [--app <nombre>]"
allowed-tools: Bash(node *i18n.mjs*), Read, Write
---

# Deck front i18n

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. Esta skill crea las plantillas (`init`), conecta la sincronía entre pestañas (`add-broadcast-channel`), genera `generated.ts`, un bundle por idioma y los idiomas (`sync`). i18n se activa con la existencia de `<src>/i18n/config.ts` (`<src>` es `src/`): no hay nada en `config.yaml`.

## Instructions

1. cwd = raíz del proyecto (o la carpeta de la app en un Turborepo; si hay `workspace` en `.haui-deck/config.yaml` y no estás dentro de una app, añade `--app <nombre>` a **todos** los comandos del script; sin `--app` desde la raíz el error trae el comando exacto por app). Los diccionarios y `generated.ts` son de la app y el lock va en `.haui-deck/i18n/<app>/` de la raíz. Si el script se niega por rutas sin aprobar, indica `/deck-core-init approve` y detente. Según `$ARGUMENTS`:
   - `init` → pasos de **Init** (abajo) y detente.
   - vacío o `sync` → si `<src>/i18n/config.ts` no existe, indica `/deck-front-i18n init` y detente; si existe, sigue.
   - `add-broadcast-channel` → pasos de **Add-broadcast-channel** (abajo) y detente.
   - otro valor → muestra `[init | sync | add-broadcast-channel]` y detente.
2. **Valida:** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" check`. Si sale con error de config (no de estado), muestra los errores tal cual y **detente**: no generes nada.
3. **Limpia sin preguntar:** (también agrega a `locale.map.ts` los idiomas nuevos de `config.ts` con su nombre nativo y quita los que ya no están, conservando las etiquetas editadas; `check` lo marca `localeMap: "stale"` si se desfasa) `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" tidy` (borra los archivos de idiomas que ya no están en `locales` **después de copiarlos** a `.haui-deck/i18n/removed/<fecha>/` con la misma ruta, deja como diccionario propio el nuevo idioma por defecto si venía generado, migra el lock global viejo, rehace `.haui-deck/i18n/`: un lock por ámbito y su `index.json`, y también escribe `generated.ts`, los bundles y `proxy.ts` si su contenido cambió). Informa `deleted`, `promoted`, `migrated`, `written` y, si hubo copias, `backedUp` (`{ file, backup }`): dile al usuario dónde quedó cada respaldo por si el archivo tenía ediciones a mano.
4. `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" status`. La fuente es siempre `defaultLocale` de `config.ts`. **Sin preguntar**, por cada ítem traduce las claves de `pending` y de `retranslate` (cambió el idioma por defecto, edición a mano, sin entrada en el lock o `invalid`: el idioma por defecto gana, incluso sobre una edición a mano):
   - Conserva cada `{valor}` y las mismas reglas (`=0`, `<=10`, `other`…); usa `retranslate[clave].value` como texto fuente. Si la clave está en `plurals` (`plurals[clave]`), la traducción lleva **exactamente** esas categorías (`one`, `few`, `many`…, siempre `other`) además de las reglas numéricas y claves exactas del original (`=0`, `!=12`…); `apply` rechaza las que faltan o sobran.
   - Arma `{ "<ámbito>": { "<idioma>": { clave: valor } } }` en un archivo temporal (el `<ámbito>` es la ruta de la carpeta del diccionario tal como la informa `status` en `scope`, relativa a la raíz de la app, p. ej. `src/views/products/i18n`) y ejecuta **un solo** `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" apply <archivo>`; `apply` también reescribe `generated.ts`, los bundles por idioma (`<src>/i18n/bundles/<idioma>.bundle.ts`, un archivo por idioma no principal que junta todos sus ámbitos) y el lock del ámbito.
   - `apply` solo acepta los `scope` que informa `status`. Si devuelve errores de validación, corrige y repite: no escribe nada hasta que todo sea válido. Si falla una escritura (`ok: false` con `written`), lo escrito queda con su lock al día: corrige la causa y repite `apply` con lo que falta.
   - Un diccionario que no es un literal (código, plantillas con `${}`) o una carpeta que no se puede importar (espacios, comillas) detiene el comando con un error JSON que nombra el archivo: muéstralo y detente.
   - También detienen el comando con un error JSON: una escritura que saldría del proyecto por un enlace simbólico (no escribe nada), dos carpetas con el mismo prefijo de ámbito (el error nombra ambas), una clave `__proto__` o un diccionario anidado a más de 200 niveles. Muéstralo y detente; corregirlo es del usuario.
5. `removed` (claves que ya no existen en el idioma por defecto) lo borra `apply`. Un idioma nuevo en `locales` sale como `pending` en cada ámbito y `apply` crea su archivo.
6. `apply` ya reescribe `generated.ts` y los bundles. Solo si `generated` no es `ok` y no hubo `apply` (un solo idioma, vista nueva), ejecuta el comando interno `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" generate`.
   - Si `check` o `status` traen `warnings` (falta `@haui-ju/i18n` en el `package.json`), muéstralos tal cual, con su comando `/deck-core-add i18n`.
7. Cierra con `check` y responde con lo escrito y lo pendiente (`check` falla mientras haya `pending` o `retranslate`; `sync` lo resuelve). Lista una línea por cada valor pisado de `retranslate`: `<ámbito>/<idioma> <clave>: <previous> → <nuevo>`.

## Init

1. Pregunta los idiomas y el idioma por defecto, salvo que el usuario ya los dio. El tipo de app lo detecta el script de su `package.json` (`next`, o `react` con `vite`). Solo si la app es **Next**, pregunta el modo: **cookie** (idioma por cookie y `Accept-Language`, páginas dinámicas) o **URL** (`/es`, `/en`: una dirección por idioma, páginas estáticas y SEO). No lo asumas. En React no preguntes el modo.
2. Ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" init --locales es,en --default es [--routing cookie|url]`. Si devuelve errores (idioma inexistente o repetido, tipo de app no detectado…), muéstralos, vuelve a preguntar y no escribas nada. Si devuelve `conflicts` (sale con código 1: ya hay `config.ts` con otro modo o idiomas de los pedidos, o la app Next tiene `cacheComponents: true` y pediste modo cookie), muéstralos tal cual: `init` no escribió nada; con `cacheComponents` ofrece al usuario las dos salidas de `next`: (1) desactivarlo: muestra la línea `cacheComponents: false` de `next.config.ts` (y `partialPrefetching` fuera o en `false`: exige `cacheComponents` y `next build` falla sin él) y, solo si el usuario lo aprueba, repite `init` con `--write-next-config`, que cambia las dos opciones (nunca edites `next.config.ts` sin esa aprobación); (2) usar `--routing url`, compatible con `cacheComponents`. Cambiar de modo o de idiomas es editar `config.ts` (y `/deck-front-i18n` sincroniza el resto), o borrarlo y repetir `init`.
3. Muestra `files` (`created` o `exists`) y `next` tal cual (en modo URL incluye los pasos para mover `app/*` a `app/[lang]/*`, `generateStaticParams` y `<html lang dir>`: los hace el usuario, `init` no mueve archivos): instalar `@haui-ju/i18n` solo si falta en el `package.json` (el paso trae el comando exacto `/deck-core-add i18n`, con `--app` en un Turborepo; pide aprobación) y declarar los alias `@i18n/*`, `@i18n-app/*`, `@providers/*` y el de cada carpeta con diccionarios (`@views/*`…). En React la nota de alias es fija y trae el fragmento exacto de `paths` y de `resolve.alias` de `vite.config.ts`; si `tsconfig.json` es solution-style (`"files": []` + `references`) apunta a `tsconfig.app.json`, no al raíz. `locale.map.ts` exporta solo `LOCALE_MAP` y `saveLocale` lo usa para validar el idioma. En modo cookie, `next` trae también cómo cablear `app/layout.tsx` (`loadI18n`, `<html lang dir>` e `<I18nAppProvider>`, de `@providers/I18nAppProvider`) y en React cómo usar `<I18nAppProvider>` en `main.tsx`. `init` crea siempre `<src>/i18n/actions/resolveLocale.ts` y `saveLocale.ts` (funciones async en React; server actions con `'use server'` en Next) y `config.ts` los importa (`resolve: resolveLocale`, `persist: { storage: 'cookie', save: saveLocale }`); en modo URL solo `saveLocale` (el idioma sale de la URL). Sin backend quedan como vienen (`resolveLocale` devuelve `undefined`, `saveLocale` no hace nada) y el idioma vive en la cookie; los `// TODO` son del usuario: dependen de su backend.
   `config.ts` ya trae `resolveTimeout: 500` (y `loadTimeout: 5_000` en React) explícitos: todos los tiempos del paquete, incluido `maxAge` de la cookie, van en **milisegundos**. `resolveTimeout` retrasa el primer pintado solo cuando hay que esperar al backend; ajústalo a tu backend.
   `init` crea siempre `<src>/providers/I18nAppProvider.tsx` (React y Next, sin broadcast): `main.tsx` y el layout usan ese provider, no el `I18nProvider` de la librería. Muestra tal cual la nota del alias `@providers/*` que trae `next`.
4. Termina indicando `/deck-front-i18n` para generar `generated.ts` y traducir.

## Add-broadcast-channel

Conecta la sincronía del idioma entre pestañas (opción `broadcast` de i18n, con `@haui-ju/web`). Ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/i18n.mjs" add-broadcast-channel [--app <nombre>]` y muestra `errors`, `guide` y `notes` **tal cual**: los textos son fijos y están escritos en el script; no los reformules ni agregues pasos.

- Modo URL (el config tiene `routing`): el script explica que no hay nada que conectar y sale con 0 sin cambiar nada.
- En un Turborepo todos los comandos de `guide` y `notes` ya traen `--app <nombre>`: no los edites.
- Si sale con 1, se detuvo en el primer paso que falta (paquete `@haui-ju/web`, skill `deck-front-web` o `src/web/broadcast-channel/config.ts`): `guide` trae los pasos que quedan con su comando exacto. Indícalos y detente; al terminar el usuario repite `/deck-front-i18n add-broadcast-channel`. Un `I18nAppProvider` editado a mano (Next) o un `config.ts` sin `createI18n({` (Vite) se rechazan con las ediciones a hacer en `errors`.
- Si sale con 0: `status` es `connected` (se escribió lo de `files`) o `already` (ya estaba conectado, no cambió nada).

## No hace

- `init` no pisa archivos existentes (tampoco las actions) ni escribe `generated.ts`, ni mueve `app/` a `app/[lang]`. El código siempre va en `src/`: una app con `app/` en su raíz y sin `src/` se rechaza (`init` y `check` no escriben nada) con el paso a seguir: mover `app/` a `src/app/` y ajustar los alias del `tsconfig`; la skill no mueve archivos. `proxy.ts` va en `src/proxy.ts` y `check` falla (`proxy: misplaced`) si está en la raíz.
- En modo URL `proxy.ts` repite los idiomas de `config.ts` (no puede importarlo): `sync` los mantiene iguales y `check` avisa si se desfasan.
- No escribe el diccionario del idioma por defecto (lo escribe el usuario), no implementa el backend de `resolveLocale` ni `saveLocale`, ni cambia texto en el JSX.
- No instala el paquete sin aprobación del usuario. `add-broadcast-channel` tampoco instala `@haui-ju/web` ni la skill `deck-front-web`: indica el comando.
- `add-broadcast-channel` no pisa un `I18nAppProvider` editado a mano ni toca `main.tsx`: la línea `import '@web/broadcast-channel/config';` la pone `/deck-front-web init broadcast-channel`.
