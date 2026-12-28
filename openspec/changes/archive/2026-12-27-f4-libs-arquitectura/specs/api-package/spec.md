## ADDED Requirements

### Requirement: Estructura según la arquitectura base
El paquete `@haui-ju/api` SHALL organizar `src/` con una lib por carpeta (`lib/<nombre>/index.ts`), los interceptores en `interceptors/` con su barrel, los tipos como `*.type.ts` junto a su lib, un `__test__/` por carpeta y `src/index.ts` como API pública sin lógica; los nombres exportados y `exports` del `package.json` SHALL no cambiar.

#### Scenario: Sin archivos sueltos
- **WHEN** se lista `src/` del paquete
- **THEN** solo hay `index.ts` y las carpetas `lib/`, `interceptors/` y `__test__/`

#### Scenario: Pruebas por carpeta
- **WHEN** se ejecuta `pnpm test` en el paquete
- **THEN** las 15 pruebas corren desde `__test__/` de su lib o de `interceptors/`
