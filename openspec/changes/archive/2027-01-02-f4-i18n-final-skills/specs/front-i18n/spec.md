## ADDED Requirements

### Requirement: locale.map.ts sincronizado con config.ts
`check` SHALL marcar `locale.map.ts` como desfasado (`localeMap: "stale"`, `ok: false`) si faltan o sobran idiomas respecto de `locales` de `config.ts`; `tidy`, `generate` y `apply` SHALL agregar los que faltan (nombre nativo de `Intl.DisplayNames`, `lang` y `dir`) y quitar los que sobran, conservando las entradas ya editadas.

#### Scenario: Idioma nuevo
- **WHEN** `config.ts` agrega `ja` y `pt-BR` y se ejecuta `tidy`
- **THEN** `locale.map.ts` tiene `日本語` y `Português (Brasil)` y conserva una etiqueta editada a mano

#### Scenario: Idioma quitado
- **WHEN** `config.ts` quita `en` y se ejecuta `generate`
- **THEN** `en` desaparece de `locale.map.ts` y `check` informa `localeMap: "ok"`

### Requirement: Códigos de salida de init y check
`init` con `conflicts` y `check` con `ok: false` SHALL terminar con código 1; `check` con `ok: true`, con 0.

#### Scenario: Conflicto de init
- **WHEN** `init --routing url` se ejecuta sobre un `config.ts` en modo cookie
- **THEN** devuelve `conflicts` y sale con 1

### Requirement: cacheComponents en modo cookie
`init --routing cookie` en una app Next con `cacheComponents: true` SHALL devolver `cacheComponents` en `conflicts` y, en `next`, dos salidas (desactivarlo o `--routing url`), sin escribir nada. Con `--write-next-config` SHALL escribir `cacheComponents: false` en `next.config` y crear las plantillas; sin esa opción nunca edita `next.config`. El modo URL no se ve afectado.

#### Scenario: Conflicto
- **WHEN** `next.config.ts` tiene `cacheComponents: true` y se ejecuta `init --routing cookie`
- **THEN** sale con 1, `conflicts` empieza por `cacheComponents:` y no se crea `src/i18n`

#### Scenario: Escribir la config
- **WHEN** se repite con `--write-next-config`
- **THEN** `next.config.ts` queda con `cacheComponents: false` y `files` lo marca `updated`

#### Scenario: Modo URL
- **WHEN** se ejecuta `init --routing url` con `cacheComponents: true`
- **THEN** funciona y `next.config.ts` no cambia

### Requirement: Plantilla saveLocale de React
La plantilla `saveLocale` de React SHALL declarar el parámetro como `_locale` para compilar con `noUnusedParameters`.

#### Scenario: Plantilla
- **WHEN** `init` crea `actions/saveLocale.ts` en una app React
- **THEN** la función es `saveLocale(_locale: string)`
