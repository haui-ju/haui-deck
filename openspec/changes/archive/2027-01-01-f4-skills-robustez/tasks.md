## 1. Especificación

- [x] 1.1 Deltas de las specs afectadas (MODIFIED copiando completos los requisitos con todos sus escenarios; ADDED para lo nuevo)

## 2. Implementación

- [x] 2.1 `resolveRoot` en `haui-config.mjs` (y copias) y su uso en todas las skills
- [x] 2.2 Apps sin `src/`: i18n (init, proxy, check) y reglas
- [x] 2.3 `deck-core-add`: peers en `plan`/`apply`; `tokenSet` con `.npmrc`; `.npmrc` solo si falta token
- [x] 2.4 `i18n init`: `conflicts` por modo o idiomas distintos; modo URL sin archivos sobrantes
- [x] 2.5 `deck-core-init`: respaldo `config.yaml.bak`; `set paths.*` en Turborepo da error
- [x] 2.6 Validación de rutas a mano (absolutas, `..`)
- [x] 2.7 Generador: `module =>`; prueba con el prettier del deck (formatear `generated.ts` y que `check` siga `ok`)
- [x] 2.8 `SKILL.md` de las skills tocadas

## 3. Pruebas y cierre

- [x] 3.1 Una prueba por hallazgo (proyecto sin `.git` dentro de otro con `.haui-deck`; app sin `src/`; peers; token en `.npmrc`; init con modo distinto; config corrupto; `set paths` en Turborepo; ruta `../etc`; prettier)
- [x] 3.2 Reinstalar skills, `pnpm test`, `openspec validate f4-skills-robustez`
