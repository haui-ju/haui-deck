## Why

F4.59. La campaña de pruebas (skills ejecutadas en proyectos nuevos Vite, Next y Turborepo) encontró fallos reales en las skills principales.

## What Changes

- **`resolveRoot`** (todas las skills): busca `.haui-deck` hacia arriba pero se detiene en el primer directorio con `.git` o `turbo.json`; si no encuentra `.haui-deck`, la raíz es el directorio con `package.json` más cercano (o el cwd). Nunca escribe en un ancestro ajeno (hoy, sin `.git`, subía a `project/example` y escribió ahí).
- **Apps sin `src/`** (create-turbo pone `app/` en la raíz de la app): `/deck-front-i18n` detecta si la app usa `src/` y usa la raíz de la app si no; `proxy.ts` se escribe donde Next lo lee (`src/proxy.ts` si existe `src/app`, si no `proxy.ts`); `check` falla si `proxy.ts` está donde Next no lo carga. `/deck-core-rules` y `/deck-front-rules` escriben los globs según esa carpeta real.
- **`/deck-core-add`**: `plan` lista los `peerDependencies` de cada paquete que faltan (p. ej. `axios` de `@haui-ju/api`, `@tanstack/react-query` de `@haui-ju/query`) y `--install` los instala con la versión del peer. `tokenSet` considera también un `_authToken` ya configurado en el `.npmrc` del proyecto o en `~/.npmrc`; solo se escribe la línea `${GITHUB_TOKEN}` si no hay token configurado (evita el aviso de pnpm en cada comando).
- **`/deck-front-i18n init`**: si ya hay `config.ts` y el modo (`--routing`) o los idiomas pedidos difieren, lo informa como `conflicts` sin pisar nada. En modo URL no crea archivos que no use.
- **`/deck-core-init`**: antes de sobrescribir un `config.yaml` que no se puede leer, lo copia a `config.yaml.bak`; `set paths.*` en un Turborepo da error claro.
- **Rutas escritas a mano**: `requireApprovedPaths` y `requirePath` rechazan rutas absolutas o con `..`.
- **Generador de i18n**: escribe `module =>` (sin paréntesis) para que `generated.ts` sea estable con el prettier del deck (`arrowParens: "avoid"`).
- **`SKILL.md`**: el alias `@views/*` en los pasos de i18n, los pasos de cableado del modo cookie en Next, y que `tidy` también escribe `generated.ts`, bundles y proxy.

## Capabilities

### Modified Capabilities
- `deck-init`, `config-yaml`, `core-add`, `core-rules`, `front-rules`, `front-i18n`

## Impact

`suit/core/*`, `suit/front/deck-front-i18n`, `suit/front/deck-front-rules`, copias de `haui-config.mjs`, pruebas.
