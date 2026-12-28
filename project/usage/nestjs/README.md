# usage/nestjs

Backend de pruebas con NestJS: catálogo de productos (`/v1/products`, CRUD) con Swagger y la referencia de Scalar.

```
cd project/usage/nestjs
pnpm install
pnpm build && pnpm start        # http://localhost:5197
```

| Qué | Dónde |
| --- | --- |
| Documentación (Scalar) | `http://localhost:5197/docs` |
| Spec OpenAPI 3 | `http://localhost:5197/openapi.json` |

Lo consume `project/usage/react` con el servicio `catalogo` (`src/core/catalogo/`), generado con las skills:

```
/deck-front-endpoint init catalogo http://localhost:5197/docs
/deck-front-endpoint doc    (servicio catalogo, paths /v1/products y /v1/products/{id})
/deck-front-endpoint core  (un endpoint a la vez)
/deck-front-endpoint index
```

Los datos viven en memoria: se reinician con el servidor. Las pruebas están en `project/usage/e2e/tests/catalogo.spec.ts`.
