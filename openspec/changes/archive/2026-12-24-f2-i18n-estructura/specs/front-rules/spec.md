## ADDED Requirements

### Requirement: Estructura de ejemplo con i18n
La estructura de ejemplo de `architecture.md` SHALL mostrar los archivos del i18n: `libs.i18n` en el config, el test `i18n-literals`, `src/i18n/` del componente raíz con `es.locale.ts`, `en.locale.ts` e `index.ts`, `hooks/useT.ts`, `lib/i18n/` y la carpeta `i18n/` de una sección, indicando cuáles escribe el usuario y cuáles genera la skill.

#### Scenario: Lectura del árbol
- **WHEN** se abre `architecture.md`
- **THEN** el árbol de ejemplo incluye las carpetas `i18n/` y el hook `useT`
