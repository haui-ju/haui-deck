## ADDED Requirements

### Requirement: Traducciones inválidas
`status` SHALL listar en `invalid` las claves de un idioma generado cuya traducción actual no conserva los `{valores}` o las reglas del principal, y `check` MUST fallar mientras existan.

#### Scenario: Corrección que pierde un valor
- **WHEN** alguien edita `en.welcome` a mano y borra `{name}`
- **THEN** `status` lista `welcome` en `invalid` y `check` termina con código 1

### Requirement: Índices por ámbito
`status` SHALL informar los `index.ts` que faltan o difieren de lo esperado según el config, y el comando `index` SHALL regenerarlos de forma determinista, también cuando solo hay un idioma; `check` MUST fallar si alguno falta o está viejo.

#### Scenario: Un solo idioma
- **WHEN** `locales` es `["es"]` y un ámbito tiene `es.locale.ts` sin `index.ts`
- **THEN** `index` crea `index.ts` con `I18n.define(es)` y `check` pasa

#### Scenario: Idioma agregado
- **WHEN** se agrega `pt-BR` al config
- **THEN** `status` marca el `index.ts` como `stale` hasta regenerarlo

### Requirement: Idiomas huérfanos
`status` SHALL informar en `orphans` los archivos `*.locale.ts` de idiomas que ya no están en `locales`, sin borrarlos ni hacer fallar `check`.

#### Scenario: Idioma quitado
- **WHEN** se quita `en` del config
- **THEN** `orphans` lista `en.locale.ts` y el `index.ts` regenerado ya no lo carga
