## ADDED Requirements

### Requirement: Escape de saltos de línea en el generador
El generador de `sync` SHALL escapar `\r`, `\u2028` y `\u2029` además de `\`, `'` y `\n` al escribir los archivos de idioma.

#### Scenario: Traducción con CRLF
- **WHEN** una traducción contiene `\r\n`
- **THEN** el archivo generado no contiene un retorno de carro literal y `node --check` lo acepta
