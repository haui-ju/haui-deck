# libs

| Comando | Qué hace |
| --- | --- |
| `pnpm install` | Instala las dependencias (una vez) |
| `pnpm test` | Corre todas las pruebas |
| `pnpm test arrow` | Prueba solo una librería (`api`, `arrow`, `i18n`…) |
| `pnpm dev arrow` | Lo mismo, en watch |
| `pnpm typecheck` | Revisa los tipos |
| `pnpm lint` | Corre oxlint |
| `pnpm format:check` | Revisa el formato con prettier |
| `pnpm build` | Compila los paquetes de `packages/` |
| `pnpm check` | Tipos, lint, formato, build y pruebas |
| `pnpm changeset` | Anota un cambio en un paquete (versión y changelog) |
| `pnpm release` | Compila y publica los paquetes con cambios (lo hace el CI) |
