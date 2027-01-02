# endpoint-hardening Specification

## Purpose

TBD - created by archiving change f4-endpoint-dictionary-hardening. Update Purpose after archive.

## Requirements

### Requirement: escritura acotada de los docs de endpoints
`make-endpoint-doc.mjs` SHALL rechazar con error JSON (`ok: false`, `nota`) un `--service`, `--endpoint` o `--out` con `..`, ruta absoluta, segmento `.` o vacío, y MUST NOT escribir fuera de `docs.endpoints` dentro del proyecto.

#### Scenario: path con ..
- **WHEN** se pide `--endpoint '/v1/../../../../.claude/rules/evil'`
- **THEN** sale 1 y no existe `.claude/rules/`

#### Scenario: --out fuera
- **WHEN** se pasa `--out ../x` o `--out src`
- **THEN** sale 1 y no se crea nada

### Requirement: plan-folder sin segmentos de escape
`plan-folder.mjs` SHALL devolver error (`ok: false`) si el servicio o el endpoint producen segmentos `..` o vacíos; `kebab` MUST descartar los puntos.

#### Scenario: servicio ..
- **WHEN** se ejecuta con `--service ..`
- **THEN** sale 1 con `ok: false`

### Requirement: view-dictionary acotado y sin inyección
`view-dictionary.mjs` SHALL exigir las rutas aprobadas, aceptar solo una `--view` relativa dentro de `paths.views`, validar el especificador de `--import` y escapar todo texto emitido al TS; `humanize('ACTIVE')` MUST dar `Active`.

#### Scenario: --view fuera
- **WHEN** se pasa `--view ../../x`
- **THEN** sale 1 y no existe `x/dictionary.tsx`

#### Scenario: import inyectado
- **WHEN** `--import "@core/x'; require('child_process'); //"`
- **THEN** sale 1 y no se genera `src/views/plants/dictionary.tsx`

### Requirement: init-services conserva el config
`init-services.mjs --write` SHALL editar `services:` en `.haui-deck/config.yaml` conservando sus comentarios, y MUST NOT escribir si no hay filas guardables; un alias sin enlace o un JSON mal formado MUST salir como error JSON sin escribir.

#### Scenario: comentarios
- **WHEN** el config tiene comentarios y se ejecuta `init-services.mjs tienda ./spec.json --write`
- **THEN** los comentarios siguen en `.haui-deck/config.yaml`
