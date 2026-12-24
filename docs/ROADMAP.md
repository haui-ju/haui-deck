# haui-deck — roadmap

Un MVP a la vez; cada uno cierra con su criterio de salida probado en `project/example` antes de empezar el siguiente. Las características (`F{mvp}.{n}`) están en [FEATURES.md](FEATURES.md); las decisiones, en [SOLUTIONS.md](SOLUTIONS.md). Cada MVP se trabaja con changes de OpenSpec que citan sus IDs.

## Vista general

| MVP | Nombre | Objetivo en una frase | Depende de | Características |
| --- | --- | --- | --- | --- |
| 1 | Front: código y endpoints | Un proyecto nuevo recibe tus reglas de código y el flujo de endpoints con dos comandos | Nada | F1.1–F1.17 |
| 2 | Front: UI base | `/deck-add button` instala un componente con tokens `--st-*`, Tailwind y shadcn, en `base` o `periodo` | MVP1 | F2.1–F2.9 |
| 3 | Diseño y UX | Las reglas de sensación, movimiento y accesibilidad se aplican y se auditan | MVP2 | F3.1–F3.6 |
| 4 | Librerías y variantes | Tus librerías reutilizables y las diferencias de Next y Preact, en un solo lugar | MVP2 | F4.1–F4.8 |
| 5 | Back, infra, hooks y plugins | Las mismas reglas para tus backends, Docker, AWS, hooks y MCP | MVP1 | F5.1–F5.7 |
| 6 | Ideate | Definir una idea antes de la solución | MVP1 | F6.1–F6.3 |

Orden recomendado: 1 → 2 → 3 → 4 → 5 → 6. El 5 y el 6 solo dependen del 1, así que pueden adelantarse si lo necesitas.

---

## MVP1 — Front: código y endpoints

**Estado:** en curso. F1.1–F1.12, F1.15 y F1.16 construidos y probados con un spec de ejemplo; faltan F1.13, F1.14 y F1.17.

**Qué se construye:** reglas de código y arquitectura, el flujo `OpenAPI → doc → core → traza → DOMAIN.md` y su configuración con hooks.

| Bloque | Resultado |
| --- | --- |
| Reglas | `code-quality`, `architecture`, `state-and-data`, `commits`, `core` (F1.1–F1.6) |
| Init y lectura | Config con `paths`, reglas de lectura y hooks (F1.7, F1.8) |
| Endpoints | Doc, core, traza y `DOMAIN.md` (F1.9–F1.12) |
| Cumplimiento | Test de arquitectura y plantillas de lint y formato (F1.13, F1.14) |
| Decisiones cerradas | Regla de `<recurso>` anidado y plantilla de `lib/api` (F1.15, F1.16) |
| Prueba real | Flujo completo con un OpenAPI real (F1.17) |

**Criterio de salida:** en `project/example`, con un backend real: `/deck-core-init` → `/deck-front-rules` → `/deck-front-endpoint-doc` → `/deck-front-core-make` → el índice no tiene `pending` para esos endpoints → `lint` y el test de arquitectura en verde. `pnpm test` del repo en verde.

**Changes:** `f1-cumplimiento-lint-y-arquitectura` (F1.13, F1.14), `f1-flujo-endpoints-backend-real` (F1.15–F1.17).

## MVP2 — Front: UI base

**Qué se construye:** tokens `--st-*` (basados en los de rupert, renombrados), Tailwind, shadcn, `/deck-add`, variante `base` y variante `periodo` (tokens + estilos de componente), y los patrones de UI de rupert.

**Criterio de salida:** `/deck-add button` copia Button con sus tokens a un proyecto limpio; cambiar a `periodo` cambia el look sin tocar el código del componente de la vista; el test de arquitectura sigue en verde.

## MVP3 — Diseño y UX

**Qué se construye:** reglas de sensación (cada elemento se entiende con la mirada), movimiento, view transitions, WCAG y COGA, y una auditoría.

**Criterio de salida:** `/deck-design-audit` sobre una vista de `project/example` detecta incumplimientos conocidos y no da falsos positivos sobre una vista que cumple.

## MVP4 — Librerías y variantes de stack

**Qué se construye:** catálogo con la decisión de cada librería, plantillas de `arrow`, workers, `fflate`, `howler` y React Query, y las variantes Next y Preact.

**Criterio de salida:** `/deck-add-lib arrow` deja la librería lista tras su clase estática en `project/example`, con su prueba.

## MVP5 — Back, infra, hooks y plugins

**Qué se construye:** reglas para Hono, Express, NestJS, FastAPI y Django; OpenAPI como contrato; Docker y AWS; hooks genéricos y recetas de MCP.

**Criterio de salida:** un backend de ejemplo con las reglas instaladas expone OpenAPI que `/deck-front-endpoint-doc` consume sin cambios.

## MVP6 — Ideate

**Qué se construye:** `/deck-idea` y su paso a `docs/SOLUTIONS.md`; luego el pipeline de `docs/DEFINIR.md` adaptado a Claude.

**Criterio de salida:** una idea cruda termina en `docs/IDEA.md` y de ahí en un `docs/SOLUTIONS.md` utilizable.

---

Después del MVP6: variantes visuales adicionales, más frameworks de back y las skills de `rupert` que aún no se estandarizaron.
