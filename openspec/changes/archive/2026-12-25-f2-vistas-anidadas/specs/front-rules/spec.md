## ADDED Requirements

### Requirement: Vistas anidadas
La regla SHALL definir una vista como una carpeta de `views/` con `index.tsx`, que una carpeta sin `index.tsx` solo agrupa (dominio), que una vista puede tener vistas hijas con su propio `index.tsx` y la misma estructura hasta 4 niveles bajo `views/`, que lo compartido por una vista y sus hijas vive en la padre y que cada vista cuenta como una a efectos de los componentes de app.

#### Scenario: Vista hija
- **WHEN** existe `views/products/detail/index.tsx`
- **THEN** `detail` es una vista hija de `products` con su propia estructura

#### Scenario: Nivel máximo
- **WHEN** una ruta tiene 5 niveles bajo `views/`
- **THEN** la regla la considera fuera del máximo
