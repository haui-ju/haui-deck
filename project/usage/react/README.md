# usage/react

Ejemplo de uso de las librerías de `project/react` (hoy `@haui-ju/i18n`, enlazada con `link:`).

| Comando | Qué hace |
| --- | --- |
| `pnpm -C ../../react install && pnpm -C ../../react build` | Compila `@haui-ju/i18n` (una vez, o con cada cambio) |
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Levanta la app en el puerto 5199 |
| `pnpm typecheck` | Revisa los tipos |
| `pnpm lint` | Corre oxlint |
| `pnpm format:check` | Revisa el formato con prettier |

`@haui-ju/i18n` está enlazado con `link:`, así que el paquete y la app verían dos copias de React; `vite.config.ts` las deduplica (`resolve.dedupe`). Con el paquete instalado desde el registro no hace falta.
