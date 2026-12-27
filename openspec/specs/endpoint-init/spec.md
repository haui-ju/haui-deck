# endpoint-init Specification

## Purpose

Cómo `/deck-front-endpoint-init` registra los servicios del backend en `.haui-deck/config.yaml` (F4.19).

## Requirements

### Requirement: Registrar servicios
La skill SHALL escribir `services.<alias>.spec` y `core:` en `.haui-deck/config.yaml` conservando las demás claves, solo después de mostrar la tabla de confirmación y con `--write`.

#### Scenario: Dos enlaces
- **WHEN** se ejecuta con `https://api.acme.com/billing/docs` y `https://api.agne.com/docs` y el usuario confirma
- **THEN** `.haui-deck/config.yaml` tiene `services.billing.spec` y `services.agne.spec` y `core: src/core`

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
Con `pnpm-workspace.yaml` en la raíz, la skill SHALL negarse a escribir sin `--core <ruta>`.

#### Scenario: Monorepo
- **WHEN** hay `pnpm-workspace.yaml` y no se pasa `--core`
- **THEN** sale con error que pide la ruta del core
