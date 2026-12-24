# SOLUTIONS — haui-deck

Registro de decisiones del deck. **No repite el contenido de las reglas**: cada fila dice qué se decidió, cuándo y dónde está la fuente. Si una regla y este documento se contradicen, manda la regla. El plan está en [ROADMAP.md](ROADMAP.md); cómo instalar y qué skills hay, en [README.md](../README.md); cómo se trabaja en el repo, en [CLAUDE.md](../CLAUDE.md).

Propósito: un solo lugar para los estándares de programación de Fer, que se instalan en cualquier proyecto con Claude Code en vez de repetirlos en cada chat.

## Quién es dueño de qué

Cada concepto vive en un solo lugar.

| Concepto | Fuente única |
| --- | --- |
| Cómo se escribe el código frontend | `suit/front/deck-front-rules/assets/rules/*.md` |
| Qué hace cada skill y cómo se invoca | su `SKILL.md` (el catálogo ordenado está en el README) |
| Comportamiento verificable de cada skill | `openspec/specs/` |
| Plan, orden y estado | `docs/ROADMAP.md` |
| Convenciones del repo y de autoría de skills | `CLAUDE.md` |
| Por qué se decidió algo | este documento |

| Suit | Dueña de |
| --- | --- |
| `core` | Lo transversal a cualquier suit: `.haui-deck/config.json` (`design`, `product`), la regla de leer `DOMAIN.md` primero y su hook |
| `front` | Todo lo del frontend: reglas, tooling, y el flujo de endpoints (doc → core → traza → `DOMAIN.md`) con su hook y sus `paths` en el config |
| `meta` | Herramientas del mantenedor |
| `back`, `infra`, `ideate`, `design` | Por construir (ver ROADMAP) |

## Cómo se entrega

| Pieza | Mecanismo |
| --- | --- |
| Reglas | Una skill copia `assets/rules/*.md` a `.claude/rules/` del proyecto (con `paths:` para cargarse solo donde corresponde); manifiesto de hashes: no pisa lo editado |
| Código de plantilla | Archivos `*.tmpl` dentro de la skill; al copiar se quita el sufijo para que ninguna herramienta del proyecto los recoja |
| Componentes UI | Se copia el código al proyecto (estilo shadcn); sin paquete npm |
| Hooks | Cada suit instala los suyos; comando protegido con `if [ -f … ]` y migración del formato anterior |
| Pruebas | `pnpm test` en el repo; instalación real en `project/pruebas/` (informe del MVP1: [playwright.md](../project/pruebas/mvp1/playwright.md)) |

## Decisiones de código frontend

Fuentes de origen: pickprompt, see-it-grab, rupert.

| Tema | Regla | Decidido |
| --- | --- | --- |
| Comentarios y JSDoc | `code-quality.md` §1 | 2026-12-23 |
| Un símbolo por archivo; el archivo se llama como su símbolo | `code-quality.md` §2, `core.md` | 2026-12-23 |
| Simplicidad: sin ternarios, sin cadenas `if/else if` | `code-quality.md` §4 | 2026-12-23 |
| Librerías propias como clases estáticas | `code-quality.md` §5 | 2026-12-23 |
| Idioma | `code-quality.md` §7 | 2026-12-23 |
| Herramientas que hacen cumplir cada regla | `code-quality.md` §9, skill `deck-front-tooling` | 2026-12-23 |
| Layout, capas e imports | `architecture.md` | 2026-12-23 |
| Componentes: `FC<Props>`, tres formas | `architecture.md` § Componentes | 2026-12-23 |
| Contrato de caja negra y los 5 tipos de componente | `architecture.md` § Tipos de componente | 2026-12-24 |
| Componentes de app (`components/app`, ≥2 vistas) | `architecture.md` | 2026-12-23 |
| Ámbito de las piezas: ancestro común más bajo; componente recursivo; bloque como unidad mínima; `src/hooks/`; máx. 10 elementos por carpeta | `architecture.md` § Ámbito | 2026-12-24 |
| Vistas | `architecture.md` § `views/<feature>/` | 2026-12-23 |
| `core` espejo del backend, una carpeta por endpoint | `core.md` | 2026-12-23 |
| `<recurso>` en paths anidados | `core.md` | 2026-12-23 |
| `lib/api`: clase estática `Api` | `core.md`, plantilla en `deck-front-core-make` | 2026-12-23 |
| Estado: zustand + React Query | `state-and-data.md` | 2026-12-23 |
| Mutaciones: bloqueo contra doble envío; `retry: 1` | `state-and-data.md` | 2026-12-23 |
| Traza de endpoints | `endpoint-trace.md`, spec `endpoint-index` | 2026-12-23 |
| `DOMAIN.md` (vistas y recursos de core) | `reading.md` (suit core), skill `deck-front-domain-doc` | 2026-12-23 |
| Git: Conventional Commits + gitmoji; Claude no toca git | `commits.md` | 2026-12-23 |
| Docs de endpoints: OpenAPI 3.x, `## Notas` se conserva | spec `endpoint-doc` | 2026-12-23 |
| Raíz del proyecto en los scripts | specs `endpoint-index`, `deck-init` | 2026-12-23 |
| Frontera core/front: core es lo transversal; cada suit instala lo suyo | tabla «Quién es dueño de qué» | 2026-12-24 |

## Decisiones aún sin regla escrita

| Tema | Decisión |
| --- | --- |
| Variantes visuales | `base` + variantes (p. ej. `periodo`): tokens CSS **y** estilos de componente |
| Tokens CSS | Prefijo `--st-*` |

## Preguntas abiertas

- ¿`// TODO` se queda o los pendientes van solo a `docs/ROADMAP.md`?
- Reglas de rupert de patrones de UI (Toast en mutaciones, Dialog, skeleton/empty/error, KPIs, búsqueda, copy) por traer (F2.9).
