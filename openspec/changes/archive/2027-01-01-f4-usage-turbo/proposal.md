## Why

F4.56. La cuarta app de pruebas: un monorepo Turborepo creado con `create-turbo`, para probar `@haui-ju/i18n` en las dos formas de Next dentro de un monorepo, con la config del deck en la raíz (diseño de F4.52).

## What Changes

- `project/usage/turbo` creado con `pnpm dlx create-turbo@latest` (gestor pnpm). Se conservan `apps/web` y `apps/docs` y los `packages/` que genere la plantilla, sin usarlos para i18n.
- `apps/web` (puerto 5194): i18n por cookie, como `usage/nextjs`. `apps/docs` (puerto 5193): idioma en la URL, como `usage/nextjs-url` (`app/[lang]`, `proxy.ts`, `Link`, `alternates`).
- Cada app con dos idiomas (`es`, `en`), una vista con su diccionario, un selector de idioma y `<html lang dir>`; `@haui-ju/i18n` enlazado con `link:` a `project/libs/packages/i18n`; versiones exactas.
- `.haui-deck/config.yaml` en la raíz del monorepo con `workspace` (`tool: turborepo`, `apps`) y `packages` (vacío de rutas salvo `approved`), según el diseño de F4.52.
- README (título + tabla de comandos).

## Capabilities

### New Capabilities
- `usage-turbo`

## Impact

`project/usage/turbo` (nuevo). No toca las demás apps ni el paquete.
