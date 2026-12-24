## Contexto

`/v2/company/{companyId}/production-optimization/production-scenarios/{scenarioId}/plan-gantt` no dice cuál es el «recurso». Hoy lo elige Claude y pregunta si duda.

## Decisión 1: `<recurso>` en paths anidados

Ejemplo: `GET /v2/company/{companyId}/roles/{roleId}` → ¿`core/roles/v2/detail.get/` o `core/company/v2/roles/…`?

| Opción | Resultado | A favor | En contra |
| --- | --- | --- | --- |
| A. Último segmento estático antes del parámetro final | `roles/v2/detail.get/` | Corto; el recurso es lo que se consulta | Dos recursos con el mismo nombre bajo padres distintos chocan |
| B. Path estático completo | `company/roles/v2/detail.get/` | Espejo exacto del backend; sin choques | Carpetas profundas |
| C. A, y B solo si hay choque | `roles/v2/…`; `production-scenarios/v2/…` | Corto por defecto | Regla con excepción; mover carpetas al chocar |

**Decidido: A**, con el prefijo de tenant (`company/{companyId}`) ignorado por definición. Confirmado por el usuario el 2026-12-23.

## Decisión 2: instancia `api`

| Opción | A favor | En contra |
| --- | --- | --- |
| A. `lib/api` como clase estática (`Api.get`) | Coherente con «libs como clases estáticas» | `api.get(...)` en las plantillas y el índice cambia a `Api.get` |
| B. `lib/api` exporta `api` (axios/fetch) | El índice y las plantillas ya lo asumen | Rompe «libs como clases» |

**Decidido: A**. Confirmado por el usuario el 2026-12-23. El escáner del índice ya reconocía `Api.<método>(` (cualquier receptor `.get(`…); se añadió una prueba.

## Riesgos

- El backend real puede traer paths que ninguna regla cubre. Mitigación: la prueba F1.17 es justo para encontrarlos; los hallazgos se registran en `docs/SOLUTIONS.md`.
