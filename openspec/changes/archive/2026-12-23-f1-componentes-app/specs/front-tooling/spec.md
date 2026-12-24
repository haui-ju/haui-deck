## ADDED Requirements

### Requirement: Capa de componentes de app
El test de arquitectura SHALL tratar `components/app/**` como la capa `app`, que puede importar de `app`, `components`, `lib`, `store` y `core`, y SHALL rechazar que un componente genérico importe de `app` o de `core`.

#### Scenario: Genérico importa de app
- **WHEN** `components/Generic/index.tsx` importa `../app/Shared`
- **THEN** el test falla con «components no puede importar de app»

#### Scenario: App usa core
- **WHEN** `components/app/Shared/index.tsx` importa un hook de `core`
- **THEN** el test de capas no reporta violación

### Requirement: Un componente de app lo usan al menos 2 vistas
El test SHALL fallar si un componente de `components/app` es alcanzado por menos de 2 vistas, contando las que llegan a él directamente o a través de otro componente de app.

#### Scenario: Una sola vista
- **WHEN** `components/app/Solo` solo lo importa `views/a`
- **THEN** el test falla indicando que pertenece a `views/<feature>/components/`

#### Scenario: Alcanzado por cadena
- **WHEN** `views/a` y `views/b` importan `components/app/Chain`, que importa `components/app/Inner`
- **THEN** `Inner` cumple porque lo alcanzan 2 vistas
