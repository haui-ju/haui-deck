> Fuente: http://localhost:8199/docs · Generado: 2026-12-24

# [GET] /v2/company/{company_id}/roles/{role_id}

## Detalle de rol

## Información general

| Campo | Valor |
| :--- | :--- |
| **Método** | `GET` |
| **Seguridad** | No |
| **Tags** | — |
| **Operation ID** | `get_role_v2_company__company_id__roles__role_id__get` |
| **Content-Type request** | — |
| **Content-Type response** | `application/json` |

---

## Parámetros de URL (Path)

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `company_id` * | integer |  |  | Sí |
| `role_id` * | integer |  |  | Sí |

## Respuesta

### [200] Successful Response

**Content-Type:** `application/json`
**Schema:** `Rol`

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `rolId` * | integer |  |  | Sí |
| `companyId` * | integer |  |  | Sí |
| `nombre` * | string |  |  | Sí |

#### Ejemplo de Respuesta JSON

```json
{
  "rolId": 0,
  "companyId": 0,
  "nombre": ""
}
```

## Otras respuestas

| Código | Descripción | Schema |
| :--- | :--- | :--- |
| `422` | Validation Error | `HTTPValidationError` |

## Esquemas

### Rol

| Campo | Tipo | Descripción | Ejemplo | Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `rolId` * | integer |  |  | Sí |
| `companyId` * | integer |  |  | Sí |
| `nombre` * | string |  |  | Sí |
