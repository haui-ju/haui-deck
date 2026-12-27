## ADDED Requirements

### Requirement: libs aloja los paquetes y el catálogo
`project/libs/` SHALL ser el workspace pnpm de los paquetes `@haui-ju/*` (por capacidad, con los adaptadores como subrutas) y SHALL conservar `catalog/` con los manifiestos que lee `deck-core-add`.

#### Scenario: Paquetes y catálogo juntos
- **WHEN** se lista el contenido de `project/libs/`
- **THEN** hay `packages/{api,query,i18n}` y la carpeta `catalog/`
