## Decisiones

- **Una config en la raíz** del monorepo; `paths` no existe en Turborepo: `packages` (solo `core` hoy; `ui`, `layout`, `styles` se agregarán cuando se definan). Las carpetas internas de cada app (vistas, hooks, store) siguen el estándar y sus alias están en el `tsconfig` de la app; no van en la config.
- **Detección**: `turbo.json` ⇒ Turborepo. Apps: `apps/*/package.json` con `next` ⇒ soportada; con `react` y `vite` ⇒ soportada; otra ⇒ omitida (`skipped: [{ dir, reason }]`). `packages/core` se propone aunque no exista (el usuario aprueba).
- **Resolución de app**: `--app <nombre>` gana; si no, la app cuyo `dir` contiene `cwd`; si no hay `workspace`, la app es la raíz.
- **Ruta que falta**: `requirePath` lanza `MissingPathError` con `{ key, suggestion }`; el CLI de cada skill lo imprime como JSON para que Claude pregunte y luego llame a `set`. `set` marca esa clave como aprobada solo si el usuario la confirmó (la skill lo pide antes).
- **Compatibilidad**: `endpointDocs(root)` lee `docs.endpoints`, luego `paths.endpointDocs`, luego `docs/endpoints`.
- Versión de config: sigue `version: 1`.
