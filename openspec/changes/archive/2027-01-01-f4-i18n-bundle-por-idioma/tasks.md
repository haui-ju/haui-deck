## 1. Especificación

- [x] 1.1 Deltas en `specs/front-i18n/spec.md` (ADDED "Un archivo por idioma"; MODIFIED de los requisitos que hoy describen `generated.ts` con un `loadScopes` por idioma: copiar completos y con todos sus escenarios; "Idiomas huérfanos" incluye los bundles)

## 2. Generador

- [x] 2.1 `i18n.mjs`: `bundleText(root, config, locale)` y `generatedText` con los loaders por idioma; `writeGenerated` escribe bundles y `generated.ts` solo si cambian y devuelve todos los archivos escritos
- [x] 2.2 `generatedState`/`scopeReport`/`check`: `stale` si falta o difiere un bundle; `tidy`/`apply`: borrar el bundle de un idioma quitado y reescribir los bundles tras traducir
- [x] 2.3 Pruebas en `tests/front-rules/i18n.test.mjs` (o el archivo de pruebas de la skill): un bundle por idioma no principal, `generated.ts sin import directo de los ámbitos, bundle desfasado detectado, idioma quitado borra su bundle, salida determinista (dos ejecuciones = mismo texto)

## 3. Regla y usage

- [x] 3.1 `i18n.md` y `SKILL.md`: la carga es un archivo por idioma
- [x] 3.2 Regenerar `project/usage/{react,nextjs}/src/i18n/` (generated.ts y bundles) con el script; `pnpm typecheck`/`build` de cada uno pasan; ignorar los bundles en prettier/oxlint como `generated.ts` si corresponde
- [x] 3.3 `pnpm test` y `openspec validate f4-i18n-bundle-por-idioma`
