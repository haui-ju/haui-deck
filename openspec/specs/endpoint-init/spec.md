# endpoint-init Specification

## Purpose

Cómo `/deck-front-endpoint init` registra los servicios del backend en `.haui-deck/config.yaml` (F4.19).

## Requirements

### Requirement: Registrar servicios
La skill SHALL escribir `services.<alias>.spec` en `.haui-deck/config.yaml` conservando las demás claves, solo después de mostrar la tabla de confirmación y con `--write`. La carpeta del core MUST ser `paths.core` (con respaldo de lectura al `core:` de raíz de un config antiguo) y la skill MUST NOT escribir `core:` en la raíz; si el config trae ese `core:`, SHALL eliminarlo al escribir e informarlo en `removed`. Exige `paths.approved: true`.

#### Scenario: Dos enlaces
- **WHEN** se ejecuta con `https://api.acme.com/billing/docs` y `https://api.agne.com/docs` y el usuario confirma
- **THEN** `.haui-deck/config.yaml` tiene `services.billing.spec` y `services.agne.spec`, conserva `paths.core` y no tiene `core:` en la raíz

#### Scenario: Config antiguo con core de raíz
- **WHEN** el config tiene `core: src/core` en la raíz y se escribe
- **THEN** `core:` de raíz desaparece y el resultado trae `removed: ['core']`

### Requirement: Alias
La skill SHALL proponer el alias con el último segmento del path antes de `docs` o del archivo y, si no lo hay, con el host sin `api.` ni `www.`; un alias dado por el usuario MUST respetarse y un alias repetido sin alias dado MUST recibir un sufijo numérico.

#### Scenario: Alias propuesto
- **WHEN** el enlace es `https://test-grouper.acme.com/config/docs`
- **THEN** el alias propuesto es `config`

### Requirement: Alias existente
La skill MUST NOT sobrescribir un alias existente sin `--overwrite`.

#### Scenario: Conflicto
- **WHEN** `agne` ya está en `services:` y se pasa otro enlace con el alias `agne`
- **THEN** la fila queda `conflict` y `config.yaml` conserva el enlace anterior

### Requirement: Enlaces con secretos
La skill MUST NOT guardar un enlace cuyo query tenga `key`, `token`, `apikey`, `access_token`, `secret`, `password` o `auth`.

#### Scenario: Token en la URL
- **WHEN** el enlace es `https://a.com/openapi.json?token=abc`
- **THEN** la fila queda `secret` y no se escribe

### Requirement: Core en un monorepo
Sin `paths.core` (ni `core:` antiguo) la skill SHALL negarse a escribir e indicar que el usuario defina `paths.core` a mano; ya no acepta `--core`.

#### Scenario: Monorepo
- **WHEN** hay `pnpm-workspace.yaml` y el config no define `paths.core`
- **THEN** `--write` sale con error que pide definir `paths.core`

### Requirement: Hook de refresco
El subcomando `init hook` de `deck-front-endpoint` SHALL instalar el hook `haui-refresh-index.mjs` y registrarlo en `.claude/settings.json` con el comando protegido, de forma idempotente, migrando el comando antiguo si existe; SHALL avisar si `deck-front-endpoint-index` no está instalada.

#### Scenario: Instalación idempotente
- **WHEN** se ejecuta `install-hook.mjs` dos veces
- **THEN** la primera registra 1 entrada y la segunda 0

#### Scenario: Regeneración al editar core
- **WHEN** se edita un `.ts` dentro de `paths.core` y el hook está instalado
- **THEN** se regeneran los `queries.yml`

#### Scenario: Sin endpoint-index
- **WHEN** `endpoint-index` no está instalada
- **THEN** `indexSkill` es `missing` y se avisa por stderr

### Requirement: Alias limpio y argumentos respetados
El alias propuesto SHALL quitar los acentos y dejar solo `a-z`, `0-9` y guiones, y el CLI SHALL tratar el primer argumento como alias cuando va antes de un enlace, con o sin `--core`.

#### Scenario: Título con acento
- **WHEN** el título del spec es `Catálogo` y no hay otra pista
- **THEN** el alias propuesto es `catalogo`

#### Scenario: Alias explícito sin --core
- **WHEN** se ejecuta `init-services.mjs tienda <enlace>`
- **THEN** la fila usa el alias `tienda`
