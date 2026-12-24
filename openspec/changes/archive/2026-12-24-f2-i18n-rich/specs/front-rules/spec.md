## ADDED Requirements

### Requirement: Regla de t.rich
`i18n.md` SHALL describir `t.rich(clave, datos, renderers)` con su ejemplo: renderer por variable, uso en cada aparición, variable sin renderer como texto y retorno como nodo de React.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** incluye el ejemplo de `t.rich` con un renderer en negrita
