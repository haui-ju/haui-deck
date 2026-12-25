> Fuente: http://localhost:8199/docs · Generado: 2026-12-24

# [GET] /v2/users/{user_id}

## Detalle de usuario

## Información general

| Campo | Valor |
| :--- | :--- |
| **Método** | `GET` |
| **Seguridad** | No |
| **Tags** | — |
| **Operation ID** | `get_user_v2_users__user_id__get` |
| **Content-Type request** | — |
| **Content-Type response** | `application/json` |

---

## Parámetros de URL (Path)

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` * | integer |  |  | Sí |

## Respuesta

### [200] Successful Response

**Content-Type:** `application/json`
**Schema:** `Usuario`

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `usuarioId` * | integer |  | `1` | Sí |
| `nombre` * | string |  | `"Ana"` | Sí |
| `email` | string \| null | Correo opcional |  | No |
| `estado` | `Estado` |  |  | No |

#### Ejemplo de Respuesta JSON

```json
{
  "usuarioId": 1,
  "nombre": "Ana",
  "email": "",
  "estado": "activo"
}
```

## Otras respuestas

| Código | Descripción | Schema |
| :--- | :--- | :--- |
| `422` | Validation Error | `HTTPValidationError` |

## Esquemas

### Usuario

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `usuarioId` * | integer |  | `1` | Sí |
| `nombre` * | string |  | `"Ana"` | Sí |
| `email` | string \| null | Correo opcional |  | No |
| `estado` | `Estado` |  |  | No |

### Estado

Enum: `"activo"`, `"baja"`
