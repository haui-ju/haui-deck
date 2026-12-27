## REMOVED Requirements

### Requirement: Plantillas iniciales con init
**Reason**: las plantillas las crea la skill `deck-front-i18n-init`.
**Migration**: `/deck-front-i18n-init`.

## MODIFIED Requirements

### Requirement: Escritura con rutas aprobadas
`generate` y `apply` SHALL exigir las rutas aprobadas; `check` y `status` no. Los archivos se escriben bajo `paths.src` y `locales`/`defaultLocale` se leen de `<paths.src>/i18n/config.ts`.

#### Scenario: Otra carpeta de src
- **WHEN** `paths.src` es `app` y se ejecuta `generate`
- **THEN** escribe `app/i18n/generated.ts`

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `generate`
- **THEN** termina con error que pide `/deck-core-init` y no escribe
