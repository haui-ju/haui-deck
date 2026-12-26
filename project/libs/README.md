# libs

Librerías agnósticas de framework, una por paquete `@haui-ju/<lib>` en `packages/<lib>/`. Hoy está vacío: aquí irán `arrow`, `api` y las que no dependan de React.

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias (una vez) |
| `pnpm test` | Corre todas las pruebas |
| `pnpm typecheck` | Revisa los tipos |
| `pnpm lint` | Corre oxlint |
| `pnpm format:check` | Revisa el formato con prettier |
| `pnpm build` | Compila los paquetes de `packages/` |
| `pnpm check` | Tipos, lint, formato, build y pruebas |
| `pnpm changeset` | Anota un cambio en un paquete (versión y changelog) |
