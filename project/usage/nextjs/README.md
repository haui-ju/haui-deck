# usage/nextjs

Ejemplo de uso de `@haui-ju/i18n` en Next.js (App Router), enlazado con `link:`. Valida las entradas `/next` y `/next/client`.

| Comando | Qué hace |
| --- | --- |
| `pnpm -C ../../react install && pnpm -C ../../react build` | Compila `@haui-ju/i18n` (una vez, o con cada cambio) |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la app en el puerto 5198 |
| `pnpm build` y `pnpm start` | Build de producción y servidor |
| `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | Tipos, oxlint y prettier |

- `src/lib/fakeBackend.ts` simula el backend con la cookie `backend-locale`: `resolve` la lee (`getMe`) y el server action `saveLocale` la escribe (`patchMe`). La cookie `locale` es la caché local.
- `next.config.ts` ajusta Turbopack por el `link:`: `root` abarca `project/` (si no, no sigue el enlace) y el alias de `react` evita dos copias. Con el paquete instalado desde el registro no hace falta.
