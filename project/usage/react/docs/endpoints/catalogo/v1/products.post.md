> Fuente: http://localhost:5197/openapi.json · Generado: 2026-12-27 23:29:16

# [POST] /v1/products

| Campo | Valor |
| :--- | :--- |
| **Servicio** | catalogo |
| **Versión** | v1 |
| **Método y path** | `POST /v1/products` |
| **Seguridad** | No |
| **Operation ID** | ProductsController_create |
| **Tags** | Products |

Crea un producto

## Output (lo que enviamos)

### Query

_Sin parámetros._

### Path

_Sin parámetros._

### Body

**Content-Type:** `application/json`

| Campo | Tipo | Req | Nulo | Valores / reglas | Descripción |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `name` | string | Sí | No | mín. 2 caracteres; máx. 80 caracteres |   |
| `description` | string | No | Sí |   |   |
| `price` | number | Sí | No | mín. 0 |   |
| `stock` | number | Sí | No | mín. 0 |   |
| `status` | string (`"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`) | No | No | enum: `"ACTIVE"`, `"DRAFT"`, `"ARCHIVED"`; por defecto `"DRAFT"` |   |
| `tags` | string[] | No | No |   |   |

```json
{
  "name": "Teclado mecánico",
  "description": "Switches rojos",
  "price": 89.9,
  "stock": 12,
  "status": "ACTIVE",
  "tags": [
    ""
  ]
}
```

## Input (lo que recibimos)

### [201]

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
