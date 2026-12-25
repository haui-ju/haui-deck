## ADDED Requirements

### Requirement: Diccionario por vista
`i18n.md` SHALL establecer que la unidad de traducción es lo que viaja junto: el diccionario vive en la vista y es compartido por sus secciones con claves agrupadas por sección, y solo los componentes de app y comunes llevan el suyo; las secciones nunca tienen `i18n/` propio.

#### Scenario: Claves de una vista
- **WHEN** una vista tiene las secciones `Header` y `List`
- **THEN** sus claves son `header.title` y `list.empty` en `views/<feature>/i18n/`
