---
name: deck-front-view-dictionary
description: >-
  Generates the optional view dictionary (views/<view>/dictionary.tsx) on top of
  a core dictionary.ts: one satisfies Record<…> mapping per enum with i18n-prefixed
  label keys, and adds those keys to the view's i18n locale files. Use when the
  user runs /deck-front-view-dictionary, or a view needs icons, tones or labels
  for a core enum.
disable-model-invocation: true
argument-hint: "<vista> <dictionary.ts del core> [--app <nombre>]"
allowed-tools: Read, Edit, Bash(node *view-dictionary.mjs*), Bash(node *ensure-haui-deck.mjs*)
---

# Deck front view dictionary

El `dictionary.ts` del core es el vocabulario del backend; el de la vista es lo que se pinta (etiqueta, icono, tono). Diseño y ejemplo: `references/view-dictionary.md`.

## Instructions

1. `$ARGUMENTS`: la vista (`plants` o `billing/invoices`, relativa a `paths.views`, por defecto `src/views`; en un Turborepo, a `src/views` de la app) y el `dictionary.ts` del core que usa. Si falta alguno, pregunta. La vista debe existir. En un Turborepo la app es `--app <nombre>` o la carpeta donde estás; sin ninguna, el script lista las apps: pregunta cuál.
2. Averigua el alias de import del core de ese archivo (`@core/<servicio>/<…>`: la carpeta del endpoint sin `list.get/`; el `index.ts` del padre re-exporta el diccionario). En un Turborepo el alias es el paquete del core: `@repo/core/<servicio>/<…>`, y `--core` es la ruta desde la raíz (`packages/core/src/<…>/dictionary.ts`).
3. Las rutas del config deben estar aprobadas (`paths.approved`, o `packages.approved` en un Turborepo); si no, el script lo dice y no escribe. La vista es una carpeta relativa dentro de las vistas (sin `..`), el `--import` solo admite caracteres de un alias o paquete (sin comillas, `;` ni saltos de línea) y todo texto que entra al TS generado va escapado. Ejecuta desde la raíz del proyecto:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/view-dictionary.mjs" --view <vista> --core <ruta del dictionary.ts> --import <alias> [--app <nombre>]
```

   Los errores salen como JSON `{ ok: false, error, nota }`. Si el error es `{ "missing", "suggestion", … }`, falta esa ruta en el config: pregunta al usuario si `suggestion` es correcta y guárdala con `node "${CLAUDE_SKILL_DIR}/../deck-core-init/scripts/ensure-haui-deck.mjs" set <sección>.<missing> <ruta>` (`paths` en una app normal, `packages` en un Turborepo); luego repite.

4. Responde con `file`, la constante creada (`X_VIEW`) y las claves `i18nKeys`. Los textos iniciales son el nombre del valor: avisa que hay que traducirlos en `views/<vista>/i18n/*.locale.ts` y, si el proyecto usa i18n, corre `/deck-front-i18n` para regenerar `generated.ts`.
5. Pide al usuario los `icon` y `tone` (están como `// TODO`); no los inventes.

## Reglas

- La clave de cada entrada es el valor del front (`PLANT_STATUS.active`), nunca el del backend.
- Un solo `dictionary.tsx` por vista: un enum nuevo se agrega a ese archivo, no a otro.
- Todo campo traducible lleva el prefijo `i18n` y su valor es una clave para `t()`.
- Si `dictionary.tsx` ya tiene la constante `X_VIEW`, no se toca.

## No hace

- No edita el `dictionary.ts` del core ni crea la vista.
