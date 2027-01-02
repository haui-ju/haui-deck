---
name: deck-front-web
description: >-
  Sets up the browser APIs of @haui-ju/web in a Vite or Next app. With
  init broadcast-channel it creates src/web/broadcast-channel/channels.type.ts
  and config.ts and loads the config (src/main.tsx or
  src/instrumentation-client.ts), never overwriting edited files. Use when the
  user runs /deck-front-web, wants to sync browser tabs, or adds
  broadcast-channel to an app.
disable-model-invocation: true
argument-hint: "init broadcast-channel [--app <nombre>]"
allowed-tools: Bash(node *web.mjs*), Read
---

# Deck front web

La regla (canales tipados, `subscribe` en `useEffect`, dónde vive un `sharedState`) es `web.md`; la API, `docs/usage/web/broadcast-channel.usage.md`. Esta skill solo prepara el proyecto (`init`).

## Instructions

1. cwd = raíz del proyecto (o la carpeta de la app en un Turborepo; si hay `workspace` en `.haui-deck/config.yaml` y no estás dentro de una app, añade `--app <nombre>` al comando). Si el script se niega por rutas sin aprobar, muestra su mensaje tal cual (sin config: `/deck-core-init` y luego `/deck-core-init approve`; con config: revisar las rutas y `/deck-core-init approve`) y detente.
2. Según `$ARGUMENTS`: `init broadcast-channel` → paso 3; cualquier otro valor → muestra `init broadcast-channel [--app <nombre>]` y detente.
3. Ejecuta `node "${CLAUDE_SKILL_DIR}/scripts/web.mjs" init broadcast-channel [--app <nombre>]`.
4. Si sale con error, muestra `errors` y `guide` **tal cual** (están escritos en el script; no los reformules ni agregues pasos) y detente: no se escribió nada. La guía indica el paquete que falta y el comando exacto.
5. Si sale bien, muestra `files` (`new`, `same` o `exists`: un archivo `exists` es distinto de la plantilla y no se pisó), `load` (`new`, `added`, `same` o `missing`) y `notes` **tal cual** (incluyen el fragmento exacto de los alias: en Vite, `tsconfig.app.json` más `vite.config.ts`). Repetir `init` no cambia nada.

## No hace

- No instala el paquete ni declara los alias: lo indican `guide` y `notes`.
- No pisa archivos existentes, no declara canales (los escribe el usuario) ni crea los `sharedState`.
