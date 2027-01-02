## ADDED Requirements

### Requirement: set seguro
`ensure-haui-deck.mjs set` SHALL rechazar rutas con caracteres de control (saltos de línea incluidos) y `packages.*` cuando no hay `workspace`; MUST NOT aprobar nunca el bloque (la aprobación es de `approve`).

#### Scenario: salto de línea
- **WHEN** se ejecuta `set paths.lib $'a\nb: c'`
- **THEN** sale 1 y `.haui-deck/config.yaml` no cambia

### Requirement: check con claves ausentes
`--check` SHALL tratar `design`/`product` ausentes del config como no configurados (aviso en `warnings`) y MUST fallar solo si están presentes y no coinciden con `DESIGN.md`/`PRODUCT.md`.

#### Scenario: config a mano
- **WHEN** el config no tiene `design` ni `product`
- **THEN** `--check` sale 0 con 2 `warnings`

### Requirement: errores en JSON
Los errores de `ensure-haui-deck.mjs` SHALL salir como `{ "ok": false, "errors": [...] }` con código 1.

#### Scenario: approve sin config
- **WHEN** se ejecuta `approve` sin `.haui-deck/config.yaml`
- **THEN** stderr es un JSON con `ok: false`
