## ADDED Requirements

### Requirement: Regla de textos literales
`i18n.md` SHALL describir qué revisa el test `i18n-literals` con una tabla de ejemplos que fallan y su forma correcta, qué no cuenta como texto y cómo declarar excepciones en `libs.i18n.literals`.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** incluye la tabla de lo que se revisa y el ejemplo de `literals`
