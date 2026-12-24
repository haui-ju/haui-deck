# SOLUTIONS — haui-deck

Un solo lugar para los estándares de programación de Fer: se instalan en cualquier proyecto con Claude Code en vez de repetirlos en cada chat.

## Nombres

Toda skill se llama `deck-<categoría>-<nombre>` y la categoría es su suit: `deck-core-init`, `deck-front-rules`, `deck-front-endpoint-doc`, `deck-design-make-button`, `deck-meta-review-skill`.

## Cómo se entrega

| Pieza | Mecanismo |
| --- | --- |
| Reglas | Una skill por suit copia `assets/rules/*.md` a `.claude/rules/` del proyecto (con `paths:` para cargarse solo en los archivos que corresponden). No pisa reglas editadas a mano (manifiesto de hashes). |
| Componentes UI | Se copia el código al proyecto (estilo shadcn); sin paquete npm. |
| Hooks / plugins | Skills que escriben `settings.json` y recetas MCP. |
| Pruebas | `project/example/` instala el deck con `npx skills add ../../suit/<suit> -a claude-code`. |

## Suits

| Suit | Contenido |
| --- | --- |
| `core` | `deck-core-init`: config (`paths`), reglas de lectura y hooks (`DOMAIN.md` primero, refresco de índices). |
| `front` | Endpoints (`deck-front-endpoint-doc`, `deck-front-core-make`, `deck-front-endpoint-index`), `deck-front-domain-doc`, reglas de código y arquitectura, patrones de UI, diseño/UX, componentes, tokens `--st-*`, Tailwind + shadcn. TypeScript con React (a veces Next o Preact). |
| `back` | Hono, Express, NestJS, FastAPI, Django. |
| `infra` | Docker y AWS. |
| `ideate` | Definir una idea o tema antes de la solución (`docs/DEFINIR.md`). |
| `meta` | Herramientas del mantenedor (`deck-meta-review-skill`). |

## Decisiones tomadas (front, código)

Fuentes: pickprompt, see-it-grab, rupert.

| Tema | Decisión |
| --- | --- |
| Comentarios | Ninguno salvo `// TODO` y directivas; JSDoc en español, uno por archivo, solo en API pública, sin JSDoc sobre tipos |
| Ternarios | Prohibidos todos |
| Componentes | `FC<Props>` + `export default`, extienden `*HTMLAttributes` |
| Librerías propias | Clase con métodos estáticos (`Format.percent()`) en `lib/<nombre>/` |
| Layout | `src/{views,core,components,lib,store}`; monorepo = mismo orden en `apps/` + `packages/` |
| Vistas | Como rupert: `index.tsx` solo compone secciones; `blocks/hooks/utils` con ≥2 consumidores; `common/` con prueba de caja negra |
| `core` | Espejo del backend por recurso y versión (`core/users/v2/`), no por feature; las vistas consumen queries |
| Estado | zustand (`create` + `persist`), React Query para servidor, sin slices ni Context de negocio |
| Herramientas | oxlint + prettier + vitest + test de arquitectura |
| Git | Conventional Commits + gitmoji en español; Claude no toca git sin pedido |
| Endpoints | OpenAPI → `docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md` → `core/<recurso>/<versión>/<acción>.<método>/` (service, query, type, mapper) → traza `index.yml`/`pending.yml` + `endpoint-find` |
| `<recurso>` anidado | Último segmento estático antes del parámetro final; se ignora `company/{companyId}`; si choca con otro path, se pregunta (2026-12-23) |
| HTTP | `lib/api`: clase estática `Api` (`Api.get/post/put/patch/delete`, `Api.configure`); plantilla en `deck-front-core-make` (2026-12-23) |
| Estructura de core | Carpeta por endpoint; nombre semántico de acción; la traza sale del path literal del service, no del nombre |
| DOMAIN.md | En vistas y en recursos de core; un hook bloquea editar hasta leerlo |
| `/deck-core-init` | Config (`paths`) + reglas de lectura + hooks (domain-first, refresh-index) |
| Cumplimiento automático | `deck-front-tooling` copia `.oxlintrc.json`, `.prettierrc` y un test de arquitectura (vitest + `oxc-parser`); las plantillas viajan como `*.tmpl` para que ninguna herramienta del proyecto las recoja |
| Tipos de componente | Todo componente es una caja negra (contrato = props de entrada y lo que pinta o devuelve). 5 tipos por alcance: genérico, de app, común, de vista, de sección (2026-12-24) |
| Componentes de app | `components/app/<Nombre>/`: conocen la app (hooks, store, `core`), agrupan genéricos y se usan en ≥2 vistas; con 1 sola vista viven en `views/<feature>/components/`. El test de arquitectura lo comprueba (2026-12-23) |
| Nombres de archivo | El archivo se llama como su símbolo: `mapUsersList.ts`, `useUsersViewStore.ts`; solo `*.type.ts` y `*.keys.ts` llevan nombre de rol |
| Hooks | Comando protegido (`if [ -f … ]; then node …; fi`) y migración automática del formato anterior |
| Raíz del proyecto | Los scripts usan `CLAUDE_PROJECT_DIR`, o el ancestro con `.haui-deck` o `.git`; funcionan desde subcarpetas |
| Docs de endpoints | Solo OpenAPI 3.x; al regenerar se conserva `## Notas`; sin cambios de contenido no se reescribe |
| Mutaciones | Bloqueo con `useRef` contra doble envío; `QueryClient` con `retry: 1` |
| Variantes visuales | `base` + variantes (p. ej. `periodo`): tokens CSS **y** estilos de componente |
| Tokens CSS | Prefijo `--st-*` |

## Proceso

| Pieza | Cómo |
| --- | --- |
| Plan | `docs/ROADMAP.md` (única fuente: MVPs, características con IDs `F{mvp}.{n}` y criterio de salida) |
| Trabajo | Changes de OpenSpec que citan sus IDs y no agregan funciones fuera de la lista |
| Lo ya construido | Specs retroactivos en `openspec/specs/`, sin changes archivados |
| Prueba | Cada característica corre instalada en `project/example` antes de cerrar su MVP |

## Preguntas abiertas

- ¿`// TODO` se queda o los pendientes van solo a `docs/ROADMAP.md`?
- Plantillas del test de arquitectura y de `.oxlintrc.json` (copiables).
- Reglas de rupert de patrones de UI (Toast en mutaciones, Dialog, skeleton/empty/error, KPIs, búsqueda, copy) por traer.
- Rol final de `/deck-core-init` (hoy solo detecta `DESIGN.md`/`PRODUCT.md`).
