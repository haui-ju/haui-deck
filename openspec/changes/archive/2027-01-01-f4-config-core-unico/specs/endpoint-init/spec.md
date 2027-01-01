## MODIFIED Requirements

### Requirement: Registrar servicios
La skill SHALL escribir `services.<alias>.spec` en `.haui-deck/config.yaml` conservando las demás claves, solo después de mostrar la tabla de confirmación y con `--write`. La carpeta del core MUST ser `paths.core` (con respaldo de lectura al `core:` de raíz de un config antiguo) y la skill MUST NOT escribir `core:` en la raíz; si el config trae ese `core:`, SHALL eliminarlo al escribir e informarlo en `removed`. Exige `paths.approved: true`.

#### Scenario: Dos enlaces
- **WHEN** se ejecuta con `https://api.acme.com/billing/docs` y `https://api.agne.com/docs` y el usuario confirma
- **THEN** `.haui-deck/config.yaml` tiene `services.billing.spec` y `services.agne.spec`, conserva `paths.core` y no tiene `core:` en la raíz

#### Scenario: Config antiguo con core de raíz
- **WHEN** el config tiene `core: src/core` en la raíz y se escribe
- **THEN** `core:` de raíz desaparece y el resultado trae `removed: ['core']`

### Requirement: Core en un monorepo
Sin `paths.core` (ni `core:` antiguo) la skill SHALL negarse a escribir e indicar que el usuario defina `paths.core` a mano; ya no acepta `--core`.

#### Scenario: Monorepo
- **WHEN** hay `pnpm-workspace.yaml` y el config no define `paths.core`
- **THEN** `--write` sale con error que pide definir `paths.core`
