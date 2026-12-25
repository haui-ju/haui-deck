## ADDED Requirements

### Requirement: Vista como carpeta con index.tsx
El test de arquitectura SHALL identificar la vista de un archivo como la carpeta más profunda de su ruta (antes de `components/`, `hooks/`, `store/`, `lib/`, `i18n/`, `types/` o `blocks/`) que tiene `index.tsx`, y los componentes de app SHALL contar vistas así.

#### Scenario: Dominio con dos vistas
- **WHEN** `views/billing/invoices` y `views/billing/payments` importan `components/app/Card`
- **THEN** el componente se considera usado por 2 vistas

### Requirement: Máximo de niveles de vistas
El test `views-nesting` SHALL fallar si una ruta tiene más de 4 niveles de vistas bajo `views/` (configurable con `ARCH_MAX_VIEW_DEPTH`).

#### Scenario: Quinto nivel
- **WHEN** existe `views/billing/invoices/detail/lines/extra/index.tsx`
- **THEN** el test falla indicando más de 4 niveles bajo `views/`

### Requirement: Tests administrados fuera de prettier
`deck-front-tooling` SHALL incluir `tests/architecture/` en el `.prettierignore` que instala.

#### Scenario: Prettier sobre el proyecto
- **WHEN** se ejecuta `prettier --write` sobre el proyecto
- **THEN** no reformatea `tests/architecture/` ni las marca como editadas
