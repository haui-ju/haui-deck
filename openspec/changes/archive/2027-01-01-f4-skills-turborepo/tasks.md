## 1. Especificación

- [x] 1.1 Deltas de las specs afectadas (MODIFIED copiando completos los requisitos con todos sus escenarios; ADDED para el comportamiento en Turborepo)

## 2. Skills

- [x] 2.1 `deck-front-endpoint` (`core`, `index`, `doc`, hook `refresh-index`) con `resolveApp`/`requirePath`/`endpointDocs`, `packages.core` e imports `@repo/core/…`; creación de `packages/core/package.json` y dependencia `workspace:*` con `--write`
- [x] 2.2 `deck-front-rules` y `deck-core-rules`: globs con prefijo de apps en Turborepo
- [x] 2.3 Hook `domain-first` para cualquier app
- [x] 2.4 `deck-core-add`: instalación en la app resuelta y copias en sus rutas
- [x] 2.5 `deck-front-domain-doc`, `deck-front-view-dictionary`, `deck-front-tooling` por app
- [x] 2.6 `SKILL.md` de cada skill: `--app`, ruta faltante → preguntar y `set`

## 3. Pruebas

- [x] 3.1 Por skill, un escenario Turborepo en un directorio temporal (`turbo.json`, `apps/web`, `apps/admin`, config de F4.52) además de las pruebas actuales de app normal; incluye ruta faltante y `--app` inexistente
- [x] 3.2 Reinstalar skills (`npx skills add ./suit/core -a claude-code -y` y `./suit/front`), `pnpm test`, `openspec validate f4-skills-turborepo`
