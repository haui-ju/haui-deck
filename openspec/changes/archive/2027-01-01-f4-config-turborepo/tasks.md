## 1. Especificación

- [x] 1.1 Deltas en `specs/deck-init/spec.md` y `specs/config-yaml/spec.md` (ADDED: config de Turborepo, `docs.endpoints`, resolución de app, ruta faltante y `set`; MODIFIED de "Config del deck" y de la compuerta de rutas si lo contradicen: copiar completos con todos sus escenarios)

## 2. Helpers

- [x] 2.1 `haui-config.mjs`: `resolveApp`, `requirePath` (con `MissingPathError`), `endpointDocs`; copiar el archivo a todas las skills que lo tienen (buscar con `find suit project/libs -name haui-config.mjs*`) para que el test de sincronía pase
- [x] 2.2 Pruebas en `tests/config/`: app normal; Turborepo desde la raíz con y sin `--app`; desde `apps/web/src/views`; app inexistente; clave faltante con sugerencia; `endpointDocs` con config nueva, vieja y vacía

## 3. `deck-core-init`

- [x] 3.1 Detección de Turborepo y apps (soportadas y omitidas); escribir `workspace` y `packages` en vez de `paths`; app normal igual que hoy
- [x] 3.2 Migración `paths.endpointDocs` → `docs.endpoints` conservando comentarios
- [x] 3.3 Subcomando `set <clave> <ruta>` (rechaza claves desconocidas y rutas absolutas o con `..`)
- [x] 3.4 `SKILL.md`: qué se muestra y pregunta en Turborepo; cómo las demás skills preguntan una ruta faltante y llaman a `set`
- [x] 3.5 Pruebas en `tests/deck-core-init/`: monorepo con `apps/web` (next), `apps/admin` (react+vite) y `apps/blog` (vue, omitida); migración; `set`

## 4. Cierre

- [x] 4.1 Reinstalar la skill (`npx skills add ./suit/core -a claude-code -y`), `pnpm test`, `openspec validate f4-config-turborepo`
