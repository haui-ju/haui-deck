## ADDED Requirements

### Requirement: Alias limpio y argumentos respetados
El alias propuesto SHALL quitar los acentos y dejar solo `a-z`, `0-9` y guiones, y el CLI SHALL tratar el primer argumento como alias cuando va antes de un enlace, con o sin `--core`.

#### Scenario: Título con acento
- **WHEN** el título del spec es `Catálogo` y no hay otra pista
- **THEN** el alias propuesto es `catalogo`

#### Scenario: Alias explícito sin --core
- **WHEN** se ejecuta `init-services.mjs tienda <enlace>`
- **THEN** la fila usa el alias `tienda`
