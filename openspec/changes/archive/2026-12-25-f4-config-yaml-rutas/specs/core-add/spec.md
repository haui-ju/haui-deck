## ADDED Requirements

### Requirement: Destinos desde las rutas aprobadas
`plan` y `apply` SHALL exigir las rutas aprobadas de `.haui-deck/config.yaml` y SHALL resolver los destinos con `{src}`, `{lib}`, `{hooks}`, `{components}`, `{core}`, `{views}` y `{store}`; `list` SHALL funcionar sin ellas. No SHALL existir una opción `--src`.

#### Scenario: Rutas sin aprobar
- **WHEN** `paths.approved` es `false` y se ejecuta `plan x` o `apply x`
- **THEN** termina con error que pide aprobar las rutas y no crea archivos

#### Scenario: Carpeta de libs distinta
- **WHEN** `paths.lib` es `app/libs`
- **THEN** una librería con destino `{lib}/x/a.ts` se copia a `app/libs/x/a.ts`

#### Scenario: Sin config
- **WHEN** no existe `.haui-deck/config.yaml`
- **THEN** `plan` falla pidiendo `/deck-core-init`
