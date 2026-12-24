## MODIFIED Requirements

### Requirement: Estilo de imports
La regla de arquitectura SHALL establecer `./` para lo que vive dentro de la misma carpeta de componente y, al cruzar ámbitos, uno de 6 alias fijos por ámbito (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`), sin alias por vista, y prohibir `../`, con ejemplo de cada caso.

#### Scenario: Import entre ámbitos
- **WHEN** un componente importa `lib/api`
- **THEN** la regla indica `@lib/api` y no una ruta con `../`

### Requirement: Política de pruebas
`code-quality.md` SHALL fijar que los tests viven junto al código en un `__test__/` por carpeta (no un archivo de test por archivo), que son obligatorios para mappers, libs y hooks con lógica, y que los flujos de pantalla se cubren con Playwright.

#### Scenario: Ruta de la prueba de un mapper
- **WHEN** existe `src/core/users/v2/list.get/mapUsersList.ts`
- **THEN** su prueba está en `src/core/users/v2/list.get/__test__/mapUsersList.test.ts`

## ADDED Requirements

### Requirement: Libs de piezas independientes
`code-quality.md` SHALL establecer que una librería de piezas independientes (los validadores) tiene un archivo por pieza con su nombre y un `index.ts` que las reexporta, y que las demás libs propias son clases estáticas.

#### Scenario: Validadores
- **WHEN** existen `lib/validate/email.ts` y `lib/validate/phone.ts`
- **THEN** se importan con `import { email, phone } from '@lib/validate'` y el bundler descarta los no usados

### Requirement: Estilos en un CSS general
La estructura de ejemplo SHALL mostrar `src/styles/globals.css` (Tailwind, tokens y base) y `src/styles/variants/<nombre>.css` como único lugar de CSS general, sin un CSS por componente.

#### Scenario: Variante visual
- **WHEN** se agrega la variante `periodo`
- **THEN** vive en `src/styles/variants/periodo.css` y cambia los tokens
