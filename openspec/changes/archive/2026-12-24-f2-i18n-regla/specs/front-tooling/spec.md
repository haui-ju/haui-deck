## ADDED Requirements

### Requirement: Diccionarios fuera de las reglas de código
El test de arquitectura SHALL ignorar los archivos `*.locale.ts` (datos generados con cabecera de «no modificar»), de modo que su comentario no se reporte.

#### Scenario: Cabecera de generado
- **WHEN** `views/products/i18n/en.locale.ts` empieza con `// Generado por /deck-front-i18n. No modificar.`
- **THEN** el test de comentarios no lo reporta
