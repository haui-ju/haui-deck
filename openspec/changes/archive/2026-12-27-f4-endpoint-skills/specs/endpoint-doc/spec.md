## ADDED Requirements

### Requirement: Spec desde services
Sin `--url`, `make-endpoint-doc.mjs` SHALL leer el spec de `services.<servicio>.spec` en `.haui-deck/config.yaml`; si el servicio no está, MUST fallar con un mensaje que sugiere `/deck-front-endpoint-init`; con `--url`, esa URL manda.

#### Scenario: Servicio desconocido
- **WHEN** se ejecuta con `--service nada` y sin `--url`
- **THEN** el error nombra `services:` y `/deck-front-endpoint-init`
