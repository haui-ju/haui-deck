## ADDED Requirements

### Requirement: e2e estables sin debilitar expectativas
Las pruebas e2e de i18n SHALL esperar condiciones observables (una compuerta que libera el bundle, el botón de pendiente que se repinta, la hidratación de la pestaña) en vez de tiempos fijos, y `final.spec.ts` y `slow.spec.ts` SHALL estar versionados con `playwright.final.config.ts`.

#### Scenario: Bundle lento
- **WHEN** el bundle de `ja` está retenido
- **THEN** la app pinta el idioma por defecto antes de liberarlo y aplica `ja` después

#### Scenario: Pestañas
- **WHEN** dos pestañas de una app con cookie están abiertas
- **THEN** la prueba espera a que ambas hidraten antes de cambiar el idioma en una

### Requirement: Nombres nativos en las apps
`locale.map.ts` de las apps de `usage` SHALL usar el nombre nativo de cada idioma (日本語, no «Japonés»).

#### Scenario: React
- **WHEN** se lee `locale.map.ts` de `react`
- **THEN** la etiqueta de `ja` es `日本語`
