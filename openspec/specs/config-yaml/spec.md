# config-yaml Specification

## Purpose

Config del deck en `.haui-deck/config.yaml`: lector YAML mínimo compartido y compuerta de rutas aprobadas (F4.10, F4.11).

## Requirements

### Requirement: Config en YAML
El deck SHALL guardar su configuración en `.haui-deck/config.yaml` y ninguna skill SHALL leer un `config.json`. El lector SHALL admitir mapas anidados por sangría, listas, listas en línea, textos con o sin comillas, números, booleanos, `null` y comentarios, y SHALL fallar con el número de línea cuando el YAML no sea válido o use sintaxis no admitida.

#### Scenario: YAML válido
- **WHEN** el config tiene `libs:` con `i18n:` y `locales: [es, en]`
- **THEN** `readConfig` devuelve `libs.i18n.locales` como `["es","en"]`

#### Scenario: YAML inválido
- **WHEN** el config contiene `a: [x`
- **THEN** el error dice `config.yaml no es YAML válido` con la línea y nada se modifica

### Requirement: Copias idénticas del lector
Cada skill que lee el config SHALL llevar una copia de `haui-config.mjs` idéntica a la de `deck-core-init`.

#### Scenario: Copia desfasada
- **WHEN** una copia difiere de la original
- **THEN** `tests/config/yaml.test.mjs` falla y nombra la copia

### Requirement: Compuerta de rutas aprobadas
`requireApprovedPaths` SHALL fallar, con el mensaje que indica `/deck-core-init`, cuando falte el config o su bloque `paths`; SHALL fallar mostrando las rutas cuando `paths.approved` no sea `true`; y SHALL fallar nombrando las rutas que falten.

#### Scenario: Sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** el error lista las rutas y sugiere `paths.approved` o `/deck-core-init approve`

#### Scenario: Aprobadas
- **WHEN** `paths.approved` es `true` y las ocho rutas existen en el config
- **THEN** devuelve las rutas
