> Fuente: http://localhost:5197/openapi.json · Generado: 2026-12-27 23:29:17

# [GET] /v1/products/{id}

| Campo | Valor |
| :--- | :--- |
| **Servicio** | catalogo |
| **Versión** | v1 |
| **Método y path** | `GET /v1/products/{id}` |
| **Seguridad** | No |
| **Operation ID** | ProductsController_get |
| **Tags** | Products |

Detalle de un producto

## Output (lo que enviamos)

### Query

_Sin parámetros._

### Path

| Campo | Tipo | Req | Valores / reglas | Descripción | Ejemplo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | string | Sí |   |   | `"b7e1c0a2-5d1f-4c6e-9a3b-0f2d7c1e8a41"` |

### Body

_Un GET no tiene body._

## Input (lo que recibimos)

### [200]

**Content-Type:** `application/json`

| Campo | Tipo | Nulo | Valores / reglas | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | string | No |   | Identificador del producto |
| `name` | string | No |   |   |
| `description` | string | Sí |   |   |
| `price` | number | No |   | Precio en USD |
| `stock` | number | No |   |   |
| `status` | string (`"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`) | No | enum: `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"` |   |
| `tags` | string[] | No |   |   |
| `createdAt` | string | No |   |   |

```json
{
  "id": "b7e1c0a2-5d1f-4c6e-9a3b-0f2d7c1e8a41",
  "name": "Teclado mecánico",
  "description": "Switches rojos, layout ISO",
  "price": 89.9,
  "stock": 12,
  "status": "ACTIVE",
  "tags": [
    "periféricos",
    "oficina"
  ],
  "createdAt": "2026-12-27T12:00:00.000Z"
}
```

## Errores

| Código | Cuándo | Mensaje del backend | Body |
| :--- | :--- | :--- | :--- |
| 404 |   | `Producto no encontrado` | `ErrorDto` |

### ErrorDto

| Campo | Tipo | Nulo | Valores / reglas | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `statusCode` | number | No |   |   |
| `message` | string | No |   |   |
| `error` | string | No |   |   |
