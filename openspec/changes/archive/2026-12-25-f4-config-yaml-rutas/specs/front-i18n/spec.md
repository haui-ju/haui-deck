## ADDED Requirements

### Requirement: Escribir solo con rutas aprobadas
`index`, `install` y `apply` SHALL exigir las rutas aprobadas; `check` y `status` no. `install` SHALL escribir `locales.ts` en `<paths.lib>/i18n/` y buscar `useT.ts` en `paths.hooks`. La configuración `libs.i18n` SHALL leerse de `.haui-deck/config.yaml`.

#### Scenario: Install con otra carpeta de libs
- **WHEN** `paths.lib` es `app/libs` y se ejecuta `install`
- **THEN** escribe `app/libs/i18n/locales.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `index`
- **THEN** termina con error que pide `/deck-core-init` y no escribe
