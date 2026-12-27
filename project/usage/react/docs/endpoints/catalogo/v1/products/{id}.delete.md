> Fuente: http://localhost:5197/openapi.json · Generado: 2026-12-27 23:29:17

# [DELETE] /v1/products/{id}

| Campo | Valor |
| :--- | :--- |
| **Servicio** | catalogo |
| **Versión** | v1 |
| **Método y path** | `DELETE /v1/products/{id}` |
| **Seguridad** | No |
| **Operation ID** | ProductsController_remove |
| **Tags** | Products |

Elimina un producto

## Output (lo que enviamos)

### Query

_Sin parámetros._

### Path

| Campo | Tipo | Req | Valores / reglas | Descripción | Ejemplo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | string | Sí |   |   |  |

### Body

_Sin body._

## Input (lo que recibimos)

### [204]

_Sin cuerpo._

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
