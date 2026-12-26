> Fuente: http://localhost:8199/docs · Generado: 2026-12-24

# [GET] /v2/users/list

## Lista usuarios

## Información general

| Campo | Valor |
| :--- | :--- |
| **Método** | `GET` |
| **Seguridad** | No |
| **Tags** | — |
| **Operation ID** | `list_users_v2_users_list_get` |
| **Content-Type request** | — |
| **Content-Type response** | `application/json` |

---

## Parámetros de URL (Path)

_Sin parámetros de ruta._

## Parámetros de consulta (Query)

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `pnum` | integer |  |  | No |
| `size` | integer |  |  | No |

## Respuesta

### [200] Successful Response

**Content-Type:** `application/json`
**Schema:** `UsuarioLista`

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `data` * | `Usuario`[] |  |  | Sí |
| `totalCount` * | integer |  |  | Sí |

#### Ejemplo de Respuesta JSON

```json
{
  "data": [
    {
      "usuarioId": 1,
      "nombre": "Ana",
      "email": "",
      "estado": "activo"
    }
  ],
  "totalCount": 0
}
```

## Otras respuestas

| Código | Descripción | Schema |
| :--- | :--- | :--- |
| `422` | Validation Error | `HTTPValidationError` |

## Esquemas

### UsuarioLista

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `data` * | `Usuario`[] |  |  | Sí |
| `totalCount` * | integer |  |  | Sí |

### Usuario

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `usuarioId` * | integer |  | `1` | Sí |
| `nombre` * | string |  | `"Ana"` | Sí |
| `email` | string \| null | Correo opcional |  | No |
| `estado` | `Estado` |  |  | No |

### Estado

Enum: `"activo"`, `"baja"`
