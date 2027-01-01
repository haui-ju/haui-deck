## Why

F4.43. Con N vistas, cambiar a un idioma no principal pide N archivos en paralelo (uno por ámbito): con 100 vistas y 4 idiomas, `generated.ts` tiene ~500 líneas y en internet lento las peticiones saturan la página (`docs/pasos/trazo.md`). Decisión de Fer: un archivo por idioma.

## What Changes

- `/deck-front-i18n sync` (y `generate`) escribe, por cada idioma que no es el por defecto, `<src>/i18n/bundles/<idioma>.bundle.ts` que importa y junta todos los ámbitos de ese idioma con sus claves prefijadas, y `generated.ts` carga cada idioma con una sola petición: `en: () => import('./bundles/en.bundle').then((module) => loadScopes(module.default))` (`loadScopes` aplana los ámbitos ya cargados al `Dictionary` plano que espera `LocaleLoader`).
- El idioma por defecto sigue dentro del bundle principal (importa todos sus ámbitos de forma estática).
- El bundle es un archivo generado ("No modificar") y lo mantiene `sync`; un idioma quitado borra su bundle (idiomas huérfanos); `check` dice si un bundle está desfasado, igual que `generated.ts`.
- `usage/react` y `usage/nextjs` regeneran sus `generated.ts` y bundles.
- El paquete no cambia: `LocaleLoader` ya admite `() => Promise<Dictionary>` y `loadScopes` se mantiene para quien lo use a mano.

## Capabilities

### Modified Capabilities
- `front-i18n`

## Impact

`suit/front/deck-front-i18n/scripts/i18n.mjs` (`generatedText`, `writeGenerated`, `generatedState`, `scopeReport`, `tidy`, `apply`), `SKILL.md`, `i18n.md` (sección de carga), `.prettierignore` o la regla de ignorados de archivos generados, specs `front-i18n`, y los `generated.ts` de `project/usage/{react,nextjs}`.
