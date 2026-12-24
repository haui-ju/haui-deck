## ADDED Requirements

### Requirement: Persistencia del idioma
El idioma activo SHALL guardarse con un store de zustand con `persist` bajo la clave `locale`, recuperarse al arrancar solo si pertenece a `LOCALES`, leerse fuera de React con `I18n.getLocale()` y usar un respaldo en memoria cuando no hay `localStorage`.

#### Scenario: Recarga
- **WHEN** el usuario elige `en` y recarga la página
- **THEN** la aplicación arranca en inglés

#### Scenario: Valor guardado que ya no existe
- **WHEN** el valor guardado es un idioma que no está en `LOCALES`
- **THEN** se usa el idioma principal

#### Scenario: Sin localStorage
- **WHEN** se ejecuta en un entorno sin `localStorage`
- **THEN** la librería funciona con almacenamiento en memoria y sin errores

### Requirement: Dependencias declaradas
`install` SHALL devolver en `missing` las dependencias (`zustand`, `react`) que `package.json` no declara.

#### Scenario: Proyecto sin zustand
- **WHEN** `package.json` no declara `zustand`
- **THEN** `missing` incluye `zustand`
