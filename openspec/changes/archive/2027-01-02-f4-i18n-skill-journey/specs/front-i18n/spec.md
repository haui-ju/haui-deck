## MODIFIED Requirements

### Requirement: cacheComponents en modo cookie
`init --routing cookie` en una app Next con `cacheComponents: true` SHALL devolver `cacheComponents` en `conflicts` y, en `next`, dos salidas (desactivarlo o `--routing url`), sin escribir nada; la primera MUST mencionar `partialPrefetching`, que exige `cacheComponents`. Con `--write-next-config` SHALL escribir `cacheComponents: false` y `partialPrefetching: false` (si estaba en `true`) en `next.config` y crear las plantillas; sin esa opción nunca edita `next.config`. El modo URL no se ve afectado.

#### Scenario: Conflicto
- **WHEN** `next.config.ts` tiene `cacheComponents: true` y se ejecuta `init --routing cookie`
- **THEN** sale con 1, `conflicts` empieza por `cacheComponents:`, `next` menciona `partialPrefetching` y no se crea `src/i18n`

#### Scenario: Escribir la config
- **WHEN** `next.config.ts` tiene `cacheComponents: true` y `partialPrefetching: true` y se repite con `--write-next-config`
- **THEN** `next.config.ts` queda con `cacheComponents: false` y `partialPrefetching: false` y `files` lo marca `updated`

#### Scenario: Modo URL
- **WHEN** se ejecuta `init --routing url` con `cacheComponents: true`
- **THEN** funciona y `next.config.ts` no cambia

### Requirement: Plantilla saveLocale de React
Las plantillas `saveLocale` (React y Next) SHALL importar `LOCALE_MAP` de `@i18n/locale.map` (nunca con `../`) y lanzar si el idioma no es una clave de `LOCALE_MAP`.

#### Scenario: Plantilla
- **WHEN** `init` crea `src/i18n/actions/saveLocale.ts` en cualquier modo
- **THEN** importa `LOCALE_MAP` de `@i18n/locale.map` y valida con `Object.hasOwn(LOCALE_MAP, locale)`

### Requirement: guías con --app
En un Turborepo, todo comando de los textos fijos (`/deck-core-add …`, `/deck-front-web init broadcast-channel …`, `/deck-front-i18n …`) SHALL llevar `--app <nombre>`; `npx skills add` no cambia. `init` MUST incluir `app` en su salida. Desde la raíz sin `--app`, el error SHALL añadir el comando exacto por app (`/deck-front-i18n <comando> --app <app>`).

#### Scenario: falta la config de broadcast
- **WHEN** se ejecuta `add-broadcast-channel --app docs` en un Turborepo sin `src/i18n/config.ts`
- **THEN** el error trae `/deck-front-i18n init --app docs` y `/deck-front-i18n add-broadcast-channel --app docs`

#### Scenario: raíz sin --app
- **WHEN** se ejecuta `add-broadcast-channel` en la raíz de un Turborepo con las apps `web` y `docs`
- **THEN** el error lista `/deck-front-i18n add-broadcast-channel --app web` y `/deck-front-i18n add-broadcast-channel --app docs`

## ADDED Requirements

### Requirement: Alias de React según el tsconfig
En React (Vite), `init` SHALL incluir una nota fija con el fragmento exacto de `compilerOptions.paths` y de `resolve.alias` de `vite.config.ts` para `@i18n/*`, `@i18n-app/*` y `@providers/*`. Si `tsconfig.json` es solution-style (`"files": []` y `references`), MUST apuntar al tsconfig referenciado que incluye `src` (`tsconfig.app.json`) y explicar el fallo TS2307.

#### Scenario: Solution-style
- **WHEN** `tsconfig.json` tiene `"files": []` y referencia `./tsconfig.app.json` con `"include": ["src"]`
- **THEN** `next` dice «En tsconfig.app.json, dentro de compilerOptions:» con los tres `paths` y el bloque `resolve.alias`

### Requirement: locale.map.ts con un solo símbolo
`locale.map.ts` SHALL exportar únicamente `LOCALE_MAP` (`Record<Locale, { label, lang, dir }>`), sin `mapLocale` ni `mapLocales`.

#### Scenario: Plantilla
- **WHEN** `init` crea `src/i18n/locale.map.ts`
- **THEN** tiene un solo `export` y `check` informa `localeMap: "ok"`

### Requirement: I18nAppProvider con prettier
Las plantillas de `I18nAppProvider` SHALL pasar `prettier --check` con `printWidth: 100` del `.prettierrc` del deck.

#### Scenario: React
- **WHEN** `init` crea `src/providers/I18nAppProvider.tsx` en una app Vite
- **THEN** ninguna línea supera 100 caracteres y `prettier --check` pasa
