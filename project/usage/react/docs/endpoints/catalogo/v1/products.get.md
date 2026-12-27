> Fuente: http://localhost:5197/openapi.json · Generado: 2026-12-27 23:29:16

# [GET] /v1/products

| Campo | Valor |
| :--- | :--- |
| **Servicio** | catalogo |
| **Versión** | v1 |
| **Método y path** | `GET /v1/products` |
| **Seguridad** | No |
| **Operation ID** | ProductsController_list |
| **Tags** | Products |

Lista los productos

Paginada; filtra por estado.

## Output (lo que enviamos)

### Query

| Campo | Tipo | Req | Valores / reglas | Descripción | Ejemplo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `status` | string (`"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`) | No | enum: `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"` |   |  |
| `pageSize` | number | No |   |   | `10` |
| `page` | number | No |   |   | `1` |

### Path

_Sin parámetros._

### Body

_Un GET no tiene body._

## Input (lo que recibimos)

### [200]

**Content-Type:** `application/json`

| Campo | Tipo | Nulo | Valores / reglas | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `items[].id` | string | No |   | Identificador del producto |
| `items[].name` | string | No |   |   |
| `items[].description` | string | Sí |   |   |
| `items[].price` | number | No |   | Precio en USD |
| `items[].stock` | number | No |   |   |
| `items[].status` | string (`"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`) | No | enum: `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"` |   |
| `items[].tags` | string[] | No |   |   |
| `items[].createdAt` | string | No |   |   |
| `meta.page` | number | No |   |   |
| `meta.pageSize` | number | No |   |   |
| `meta.total` | number | No |   |   |

```json
{
  "items": [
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
  ],
  "meta": {
    "page": 1,
    "pageSize": 10,
    "total": 42
  }
}
```
