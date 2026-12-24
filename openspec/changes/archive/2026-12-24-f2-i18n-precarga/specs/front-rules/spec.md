## ADDED Requirements

### Requirement: Carga de i18n sin parpadeo
`i18n.md` SHALL establecer que `I18n.define` registra los diccionarios, que `setLocale` carga el idioma nuevo antes de cambiar y que `main.tsx` espera `I18n.ready()` antes del primer render.

#### Scenario: Arranque
- **WHEN** se lee la regla
- **THEN** incluye el ejemplo de `main.tsx` con `I18n.ready()`
