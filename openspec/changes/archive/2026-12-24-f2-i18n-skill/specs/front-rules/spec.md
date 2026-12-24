## ADDED Requirements

### Requirement: Componente raíz con diccionario propio
`i18n.md` SHALL indicar que no hay un diccionario global compartido y que el componente raíz tiene el suyo en `src/i18n/`.

#### Scenario: Texto de App
- **WHEN** `App` tiene un texto de interfaz
- **THEN** vive en `src/i18n/es.locale.ts`
