## ADDED Requirements

### Requirement: Componentes de app
La regla de arquitectura SHALL definir `components/app/<Nombre>/` para componentes que conocen la app, se usan en 2 o más vistas, agrupan componentes genéricos y pueden tener hooks, store y acceso a `core`, y SHALL indicar que un componente usado por una sola vista vive en `views/<feature>/components/`.

#### Scenario: Componente de una sola vista
- **WHEN** un componente solo lo usa `views/orders`
- **THEN** la regla indica `views/orders/components/`

#### Scenario: Componente de dos vistas
- **WHEN** un componente que usa `core` y un store lo usan `views/orders` y `views/reports`
- **THEN** la regla indica `components/app/<Nombre>/`
