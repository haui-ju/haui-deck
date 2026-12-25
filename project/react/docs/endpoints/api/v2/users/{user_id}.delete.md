> Fuente: http://localhost:8199/docs · Generado: 2026-12-24

# [DELETE] /v2/users/{user_id}

## Elimina usuario

## Información general

| Campo | Valor |
| :--- | :--- |
| **Método** | `DELETE` |
| **Seguridad** | No |
| **Tags** | — |
| **Operation ID** | `delete_user_v2_users__user_id__delete` |
| **Content-Type request** | — |
| **Content-Type response** | `—` |

---

## Parámetros de URL (Path)

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` * | integer |  |  | Sí |

## Respuesta

### [204] Successful Response

## Otras respuestas

| Código | Descripción | Schema |
| :--- | :--- | :--- |
| `422` | Validation Error | `HTTPValidationError` |
