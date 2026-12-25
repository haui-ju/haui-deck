> Fuente: http://localhost:8199/docs · Generado: 2026-12-24

# [PUT] /v2/users/{user_id}

## Actualiza usuario

## Información general

| Campo | Valor |
| :--- | :--- |
| **Método** | `PUT` |
| **Seguridad** | No |
| **Tags** | — |
| **Operation ID** | `update_user_v2_users__user_id__put` |
| **Content-Type request** | `application/json` |
| **Content-Type response** | `application/json` |

---

## Parámetros de URL (Path)

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` * | integer |  |  | Sí |

## Cuerpo (Body)

**Schema:** `UsuarioInput`

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `nombre` * | string | Nombre visible |  | Sí |
| `email` | string \| null |  |  | No |

#### Ejemplo de Body JSON

```json
{
  "nombre": "",
  "email": ""
}
```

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

### UsuarioInput

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `nombre` * | string | Nombre visible |  | Sí |
| `email` | string \| null |  |  | No |

### Usuario

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `usuarioId` * | integer |  | `1` | Sí |
| `nombre` * | string |  | `"Ana"` | Sí |
| `email` | string \| null | Correo opcional |  | No |
| `estado` | `Estado` |  |  | No |

### Estado

Enum: `"activo"`, `"baja"`
