# libs

Librerías del deck, una por paquete `@haui-ju/<lib>` en `packages/<lib>/`. Hoy: `api`, `query` e `i18n`. Cada paquete es por capacidad, no por framework: los adaptadores van como subrutas (`@haui-ju/query/react`, `@haui-ju/query/next`). `catalog/` guarda los manifiestos que lee `/deck-core-add`.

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
