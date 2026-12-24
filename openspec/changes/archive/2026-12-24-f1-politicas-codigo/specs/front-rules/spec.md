## ADDED Requirements

### Requirement: Estilo de imports
La regla de arquitectura SHALL establecer `./` para lo que vive dentro de la misma carpeta de componente, `@/` (raíz de `src`) al cruzar ámbitos, y prohibir `../`, con ejemplo de cada caso.

#### Scenario: Import entre ámbitos
- **WHEN** un componente importa `lib/api`
- **THEN** la regla indica `@/lib/api` y no una ruta con `../`

### Requirement: Política de pruebas
`code-quality.md` SHALL fijar que los tests viven en `tests/` con la misma estructura que `src/`, que son obligatorios para mappers, libs y hooks con lógica, y que los flujos de pantalla se cubren con Playwright.

#### Scenario: Ruta de la prueba de un mapper
- **WHEN** existe `src/core/users/v2/list.get/mapUsersList.ts`
- **THEN** su prueba está en `tests/core/users/v2/list.get/mapUsersList.test.ts`

### Requirement: Validación con Zod
`code-quality.md` SHALL limitar la validación con Zod a las entradas del usuario y del entorno (formularios, parámetros de URL, `localStorage`, variables de entorno) y a APIs de terceros, y establecer que las respuestas del backend propio se tipan desde el `.md` del endpoint sin validarse en ejecución.

#### Scenario: Respuesta del backend propio
- **WHEN** un service consume un endpoint del backend propio
- **THEN** la respuesta se tipa con `Output` y no se parsea con Zod

### Requirement: Tamaño de carpeta con aviso y fallo
La regla SHALL fijar un aviso a los 10 elementos directos y un fallo a los 20, y establecer que se agrupa por tema solo si son del mismo tipo.

#### Scenario: Carpeta de 12 elementos
- **WHEN** una carpeta tiene 12 elementos directos de código
- **THEN** la regla la trata como aviso y no como fallo
