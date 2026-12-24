# haui-deck — características por MVP

Cada característica lleva un ID `F{mvp}.{n}`. Todo change de OpenSpec cita los IDs que implementa y no agrega funciones que no estén aquí. Estado: ✅ hecho · ⬜ pendiente. Las decisiones están en [SOLUTIONS.md](SOLUTIONS.md); el orden y los criterios de salida en [ROADMAP.md](ROADMAP.md).

## Principios que aplican a todos los MVPs

| Principio | Qué significa |
| --- | --- |
| Claude Code primero y único | Skills, reglas y hooks en `.claude/` |
| Una sola fuente | Los estándares viven en `suit/`; el proyecto recibe copias |
| No pisar al usuario | Una regla editada a mano nunca se sobrescribe sin `--force` |
| Lo determinista en scripts | Rutas, índices y config con Node sin dependencias; lo demás, prosa corta |
| Se prueba en `project/example` | Ninguna característica cierra sin correr instalada |

---

## MVP1 — Front: código y endpoints

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F1.1 | Regla `code-quality` | Comentarios, ternarios, un símbolo por archivo, cajas negras, TypeScript, idioma, higiene | ✅ |
| F1.2 | Regla `architecture` | Layout `src/{views,core,components,lib,store}`, capas, vistas, componentes `FC<Props>` | ✅ |
| F1.3 | Regla `state-and-data` | zustand + React Query, lectura al nivel más bajo, reset al desmontar | ✅ |
| F1.4 | Regla `commits` | Conventional Commits + gitmoji; Claude no toca git | ✅ |
| F1.5 | Regla `core` | Un endpoint = una carpeta `<recurso>/<versión>/<acción>.<método>/` | ✅ |
| F1.6 | `/deck-front-rules` | Copia las reglas a `.claude/rules/` sin pisar ediciones locales | ✅ |
| F1.7 | `/deck-core-init` | `.haui-deck/config.json` con `paths` (docs de endpoints, core) | ✅ |
| F1.8 | Reglas de lectura y hooks | `DOMAIN.md` primero, no abrir índices generados; hooks `domain-first` y `refresh-index` | ✅ |
| F1.9 | `/deck-front-endpoint-doc` | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` | ✅ |
| F1.10 | `/deck-front-core-make` | `.md` del endpoint → carpeta de core con service, query, type, mapper | ✅ |
| F1.11 | `/deck-front-endpoint-index` | Traza core ↔ docs ↔ vistas; `pending`, `uncovered`, `find` | ✅ |
| F1.12 | `/deck-front-domain-doc` | `DOMAIN.md` de una vista o recurso de core | ✅ |
| F1.13 | Test de arquitectura | Plantilla vitest copiable: sin comentarios, un símbolo por archivo, exports con consumidor, capas | ⬜ |
| F1.14 | Plantillas de lint y formato | `.oxlintrc.json` (no-ternary, no-console, max-depth, any) y prettier | ⬜ |
| F1.15 | Regla de `<recurso>` en paths anidados | Último segmento estático antes del parámetro final; sin `company/{id}` | ✅ |
| F1.16 | Plantilla de `lib/api` | Clase estática `Api` que usan los services del core | ✅ |
| F1.17 | Validación con backend real | El flujo completo corre sobre un OpenAPI real en `project/example` | ⬜ |

## MVP2 — Front: UI base

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F2.1 | Tokens CSS `--st-*` | Colores, radios, sombras, tipografía, espaciado y movimiento | ⬜ |
| F2.2 | Config de Tailwind | Tema enlazado a los tokens | ⬜ |
| F2.3 | Config de shadcn | `components.json` y utilidades (`cn`) | ⬜ |
| F2.4 | `/deck-add` | Copia un componente del deck (`base` o variante) al proyecto | ⬜ |
| F2.5 | Variante `base` | Componentes normales: Button, Input, Select, Card, Dialog, Toast, Tooltip | ⬜ |
| F2.6 | Variante `periodo` | Tokens + estilos de componente que cambian el look | ⬜ |
| F2.7 | Componente `Text` | Tipografía solo con `Text.*`, jerarquía de pesos y HTML semántico | ⬜ |
| F2.8 | Tabla y formularios | Patrones de tabla y de formulario con sus reglas | ⬜ |
| F2.9 | Patrones de datos en UI | Skeleton, vacío y error de queries; Toast en mutaciones; búsqueda; KPIs | ⬜ |

## MVP3 — Diseño y UX

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F3.1 | Reglas de sensación | Cómo debe sentirse y verse una app; que cada elemento se entienda con la mirada | ⬜ |
| F3.2 | Reglas de movimiento | Animaciones y transiciones fluidas, duraciones y curvas | ⬜ |
| F3.3 | View transitions | Cuándo y cómo usarlas entre rutas y estados | ⬜ |
| F3.4 | Accesibilidad WCAG | Contraste, foco, teclado, semántica | ⬜ |
| F3.5 | Accesibilidad cognitiva COGA | Claridad, previsibilidad, carga cognitiva | ⬜ |
| F3.6 | `/deck-design-audit` | Revisa una vista contra las reglas de diseño y lista fallos | ⬜ |

## MVP4 — Librerías y variantes de stack

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F4.1 | Catálogo de librerías | Qué librería para qué, con la decisión y el motivo | ⬜ |
| F4.2 | Plantilla `arrow` | Lectura de Arrow IPC tras una clase estática | ⬜ |
| F4.3 | Plantilla de web workers | `BaseWorker`, `useWorker`, `useSingletonWorker` | ⬜ |
| F4.4 | Plantilla `fflate` y `howler` | Compresión y audio tras clases propias | ⬜ |
| F4.5 | Plantilla de React Query | Provider y defaults del proyecto | ⬜ |
| F4.6 | `/deck-add-lib` | Copia una plantilla de librería al `lib/` del proyecto | ⬜ |
| F4.7 | Variante Next.js | Reglas y diferencias de rutas, server/client, datos | ⬜ |
| F4.8 | Variante Preact | Diferencias de zustand, compat y tamaño | ⬜ |

## MVP5 — Back, infra, hooks y plugins

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F5.1 | Reglas de back TypeScript | Hono, Express y NestJS: módulos controller/service, validación, errores | ⬜ |
| F5.2 | Reglas de back Python | FastAPI y Django: estructura, tipos, validación | ⬜ |
| F5.3 | OpenAPI como contrato | Cada back expone OpenAPI para `/deck-front-endpoint-doc` | ⬜ |
| F5.4 | Docker | Reglas y plantillas de Dockerfile y compose | ⬜ |
| F5.5 | AWS | Reglas y plantillas de despliegue | ⬜ |
| F5.6 | Hooks genéricos | Lint al editar, guard de bash | ⬜ |
| F5.7 | Recetas de plugins | miro, postgres y otros MCP que usas | ⬜ |

## MVP6 — Ideate

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F6.1 | `/deck-idea` | Entrevista y deja `docs/IDEA.md` | ⬜ |
| F6.2 | De idea a solución | `docs/IDEA.md` alimenta `docs/SOLUTIONS.md` | ⬜ |
| F6.3 | Pipeline de ideación | `project-init` y `theme-ideate` de `docs/DEFINIR.md` adaptados a Claude | ⬜ |
