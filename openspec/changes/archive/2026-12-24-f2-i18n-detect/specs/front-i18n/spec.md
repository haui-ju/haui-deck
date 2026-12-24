## ADDED Requirements

### Requirement: Idioma inicial del navegador
Con `detect` activo, sin idioma guardado, el idioma inicial SHALL ser el primero de `navigator.languages` que coincida con `locales` (exacto o por idioma, p. ej. `pt` para `pt-BR`) y, si ninguno coincide o `detect` es `false`, el principal; un idioma guardado MUST mandar siempre.

#### Scenario: Navegador en inglés
- **WHEN** `navigator.languages` es `["en-US"]`, `locales` incluye `en` y no hay idioma guardado
- **THEN** el idioma inicial es `en`

#### Scenario: Idioma sin traducción
- **WHEN** el navegador está en `fr-FR` y `locales` no incluye `fr`
- **THEN** el idioma inicial es el principal

#### Scenario: Elección previa
- **WHEN** el usuario eligió `es` y el navegador está en `en-US`
- **THEN** la aplicación arranca en `es`

### Requirement: Atributo lang del documento
Con `htmlLang` activo, `document.documentElement.lang` SHALL igualar el idioma activo al arrancar y tras cada cambio; sin `document` no hace nada.

#### Scenario: Cambio de idioma
- **WHEN** el usuario cambia a `en`
- **THEN** `<html lang>` vale `en`

### Requirement: Claves de configuración booleanas
`libs.i18n.detect` y `libs.i18n.htmlLang` SHALL valer `true` por defecto, MUST ser booleanas si se declaran y `install` SHALL escribirlas como `DETECT` y `HTML_LANG` en `lib/i18n/locales.ts`.

#### Scenario: Valor no booleano
- **WHEN** `detect` vale `"si"`
- **THEN** la validación falla con «detect debe ser true o false» y no se escribe nada
