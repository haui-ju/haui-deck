## REMOVED Requirements

### Requirement: Límite de elementos por carpeta
**Reason**: el tamaño de carpeta lo fija `architecture-base.md` (`core-rules`), con aviso a 10 y fallo a 20.
**Migration**: ver `architecture-base.md` § Tamaño de carpeta.

### Requirement: Tamaño de carpeta con aviso y fallo
**Reason**: pasa a `architecture-base.md` (`core-rules`).
**Migration**: ver `architecture-base.md` § Tamaño de carpeta.

### Requirement: El index lleva código
**Reason**: pasa a `architecture-base.md` (`core-rules`); en front solo queda que `core/` con endpoints es barrel.
**Migration**: ver `architecture-base.md` § El `index` lleva el código.

## MODIFIED Requirements

### Requirement: Política de pruebas
`code-quality.md` SHALL fijar que los tests son obligatorios para mappers, libs y hooks con lógica y que los flujos de pantalla se cubren con Playwright; la ubicación de las pruebas (un `__test__/` por carpeta, no un archivo de test por archivo) SHALL estar en `architecture-base.md` y `code-quality.md` SHALL remitir a ella.

#### Scenario: Ruta de la prueba de un mapper
- **WHEN** existe `src/core/config/users/v1/list.get/input.mapper.ts`
- **THEN** su prueba está en `src/core/config/users/v1/list.get/__test__/input.mapper.test.ts`
