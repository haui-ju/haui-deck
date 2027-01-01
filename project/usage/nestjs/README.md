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

## Backend de i18n (`/v1/me`)

Lo usan las apps de `project/usage` para probar `resolve` y `save` del idioma. El estado vive en memoria por sesión: la cabecera `x-session` la identifica (sin ella, `anon`). No hay autenticación: es un backend de pruebas.

| Endpoint | Qué hace |
| --- | --- |
| `GET /v1/me` | `{ name, locale }`; `locale` es `null` hasta que se guarda uno. Depende del escenario |
| `PATCH /v1/me/locale` | `{ locale }` → guarda y devuelve `{ locale }`; 400 si no es `es`, `en`, `it`, `ja` o `pt` |
| `POST /v1/control` | `{ scenario, ms? }` fija el escenario de `GET /v1/me` de la sesión |
| `GET /v1/control` | Escenario, `ms`, idioma y conteo de llamadas (`calls.me`, `calls.locale`) de la sesión |
| `GET /v1/slow?ms=` | Responde tras `ms` (10000 por defecto); deja de esperar si el cliente corta |
| `GET /v1/fail?status=` | Responde con ese estado 400-599 (500 por defecto) |

| Escenario | `GET /v1/me` |
| --- | --- |
| `ok` | Devuelve el idioma guardado |
| `slow` | Espera `ms` (10000 por defecto) y responde; se corta si el cliente aborta |
| `fail` | 500 |
| `bad-locale` | `locale: 'xx'` |
| `region` | `locale: 'pt-BR'` |

CORS permite `http://localhost:5194`, `5193`, `5196`, `5198` y `5199` con las cabeceras `content-type`, `x-session`, `x-request-id` y `authorization`. Las apps de `usage` usan la sesión `usr_1` si no hay cookie `sid` (el mismo usuario en dos navegadores simula dos dispositivos); las pruebas fijan su propia sesión. Humo: `pnpm build && pnpm smoke` (levanta `dist/main.js`, usa `PORT` si se define) verifica cada endpoint y escenario, el 400 y el corte de `slow`.
