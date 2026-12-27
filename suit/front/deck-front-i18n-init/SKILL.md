---
name: deck-front-i18n-init
description: >-
  Scaffolds optional i18n on top of @haui-ju/i18n: creates config.ts,
  locale.map.ts, the default-locale dictionary and, for Next.js, the saveLocale
  action, without overwriting anything. Use when the user runs
  /deck-front-i18n-init or enables i18n in a project for the first time.
disable-model-invocation: true
argument-hint: "[--locales es,en] [--default es] [--next]"
allowed-tools: Bash(node *init.mjs*)
---

# Deck front i18n init

La regla (formas del diccionario, `useT()`, `createI18n`, carga) es `i18n.md`. i18n se activa con la existencia de `src/i18n/config.ts`: no hay nada en `config.yaml`.

## Instructions

1. Si el usuario no dio los idiomas y el idioma por defecto, pregúntalos. Pregunta si el proyecto es Next.js.
2. Desde la raíz del proyecto:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/init.mjs" --locales es,en --default es [--next]
```

3. Muestra `files` (`created` o `exists`) y `next` tal cual: instalar `@haui-ju/i18n` con el gestor del proyecto (pide aprobación) y declarar los alias `@i18n/*` y `@i18n-app/*`.
4. Termina indicando `/deck-front-i18n` para generar `generated.ts` y traducir.

Crea `config.ts`, `locale.map.ts` y `src/i18n-app/<defaultLocale>.locale.ts`; con `--next` también `actions/saveLocale.ts`. Exige `paths.approved: true` (`/deck-core-init`). Los idiomas se validan antes de escribir: uno inexistente o repetido detiene todo.

## No hace

- No pisa archivos existentes ni implementa `resolve`/`save` (quedan como `// TODO`: dependen del backend).
- No traduce ni genera `generated.ts` (`/deck-front-i18n`).
- No instala el paquete sin aprobación del usuario.
