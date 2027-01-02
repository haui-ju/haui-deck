## 1. Especificación

- [x] 1.1 Fila F4.72 en `docs/ROADMAP.md` y delta `web-package` (verificación: `openspec validate f4-web-broadcast`)

## 2. Paquete y pruebas

- [x] 2.1 Paquete `project/libs/packages/web` (package.json, tsdown, vitest, tsconfig con alias) registrado en el workspace (verificación: `pnpm -C project/libs check` lo incluye)
- [x] 2.2 `lib/isBrowser`, `lib/envelope`, `lib/config` y `lib/channelPool` con sus pruebas
- [x] 2.3 `lib/scope` (con `channelName`, `race` y `sharedState`) y la clase `Broadcast`, con pruebas en varias "pestañas" (fake `BroadcastChannel` compartido)
- [x] 2.4 Pruebas del servidor (entorno `node`, sin usar el `BroadcastChannel` de Node) y de tipos (canal o namespace inexistente, forma equivocada, handlers por type, `waitFor` con TypeScript 5.5)
- [x] 2.5 `/react`: `useSharedState` con pruebas de hidratación (`renderToString` + `hydrateRoot`), modo estricto y actualización entre pestañas

## 3. Cierre

- [x] 3.1 Build: `'use client'` solo en la entrada react, sin código de Node, y `declare module` del proyecto completa los tipos del `dist/`
- [x] 3.2 `pnpm -C project/libs check`, `pnpm test` y `openspec validate f4-web-broadcast`
