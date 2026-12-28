# SOLUTIONS — haui-deck

Registro de decisiones del deck. **No repite el contenido de las reglas**: cada fila dice qué se decidió, cuándo y dónde está la fuente. Si una regla y este documento se contradicen, manda la regla. El plan está en [ROADMAP.md](ROADMAP.md); cómo instalar y qué skills hay, en [README.md](../README.md); cómo se trabaja en el repo, en [CLAUDE.md](../CLAUDE.md).

Propósito: un solo lugar para los estándares de programación de Fer, que se instalan en cualquier proyecto con Claude Code en vez de repetirlos en cada chat.

## Quién es dueño de qué

Cada concepto vive en un solo lugar.

| Concepto | Fuente única |
| --- | --- |
| Organización común a cualquier proyecto TypeScript (ámbito, capas, `index`, tamaño de carpeta, pruebas, forma de un paquete) | `suit/core/deck-core-rules/assets/rules/architecture-base.md` |
| Cómo se escribe el código frontend | `suit/front/deck-front-rules/assets/rules/*.md` |
| Qué hace cada skill y cómo se invoca | su `SKILL.md` (el catálogo ordenado está en el README) |
| Comportamiento verificable de cada skill | `openspec/specs/` |
| Plan, orden y estado | `docs/ROADMAP.md` |
| Convenciones del repo y de autoría de skills | `CLAUDE.md` |
| Por qué se decidió algo | este documento |
| Librerías con código y sus dependencias | `project/libs/` (código real con pruebas y `package.json`; manifiesto `catalog/<nombre>.json`); las mueve `/deck-core-add` |
| Vista de lectura de todos los estándares con su código real | `docs/avances.md` (derivada: cada bloque es copia de un archivo y `pnpm test` verifica que no se desfase) |

| Suit | Dueña de |
| --- | --- |
| `core` | Lo transversal a cualquier suit: `.haui-deck/config.yaml` (`design`, `product`, `paths` aprobados por el usuario), la regla de leer `DOMAIN.md` primero y su hook |
| `front` | Todo lo del frontend: reglas, tooling, y el flujo de endpoints (doc → core → traza → `DOMAIN.md`) con su hook y sus rutas en `paths` |
| `meta` | Herramientas del mantenedor |
| `back`, `infra`, `ideate`, `design` | Por construir (ver ROADMAP) |

## Cómo se entrega

| Pieza | Mecanismo |
| --- | --- |
| Reglas | Una skill copia `assets/rules/*.md` a `.claude/rules/` del proyecto (con `paths:` para cargarse solo donde corresponde); manifiesto de hashes: no pisa lo editado |
| Script `apply-rules.mjs` duplicado | Una copia en `deck-core-rules` y otra en `deck-front-rules`, a propósito: cada skill se instala sola y no depende de la otra; `tests/core-rules` verifica que sean idénticas |
| Código de plantilla | Archivos `*.tmpl` dentro de las skills; al copiar se quita el sufijo para que ninguna herramienta del proyecto los recoja. Las librerías no: son código real en `project/libs` |
| Librerías con código | Mini repo `project/libs/` con manifiesto `catalog/<nombre>.json` (las versiones salen de su `package.json`); una skill (`/deck-core-add`) propone las dependencias, espera la aprobación, las instala y copia sin pisar ediciones; los archivos se traen de GitHub bajo demanda para no copiarlos a `.claude/skills/` de cada proyecto |
| Componentes UI | Se copia el código al proyecto (estilo shadcn); sin paquete npm |
| Hooks | Cada suit instala los suyos; comando protegido con `if [ -f … ]` y migración del formato anterior |
| Pruebas | `pnpm test` en el repo; instalación real en `project/usage/react` (informe del MVP1: [playwright-mvp1.md](playwright-mvp1.md)) |

## Decisiones de código frontend

Fuentes de origen: pickprompt, see-it-grab, rupert.

| Tema | Regla | Decidido |
| --- | --- | --- |
| Comentarios y JSDoc | `code-quality.md` §1 | 2026-12-23 |
| Un símbolo por archivo; el archivo se llama como su símbolo | `code-quality.md` §2, `core.md` | 2026-12-23 |
| Simplicidad: sin ternarios, sin cadenas `if/else if` | `code-quality.md` §4 | 2026-12-23 |
| Librerías propias como clases estáticas | `code-quality.md` §5 | 2026-12-23 |
| Idioma | `code-quality.md` §7 | 2026-12-23 |
| Herramientas que hacen cumplir cada regla | `code-quality.md` §10, skill `deck-front-tooling` | 2026-12-23 |
| Layout, capas e imports | `architecture.md` | 2026-12-23 |
| Componentes: `FC<Props>`, tres formas | `architecture.md` § Componentes | 2026-12-23 |
| Contrato de caja negra y los 5 tipos de componente | `architecture.md` § Tipos de componente | 2026-12-24 |
| Componentes de app (`components/app`, ≥2 vistas) | `architecture.md` | 2026-12-23 |
| Ámbito de las piezas: ancestro común más bajo | `architecture-base.md` | 2026-12-24 |
| Componente recursivo; bloque como unidad mínima; `src/hooks/` | `architecture.md` § Ámbito | 2026-12-24 |
| Tamaño de carpeta con aviso y fallo | `architecture-base.md` | 2026-12-24 |
| Estructura de ejemplo al inicio de `architecture.md` (anotada, un solo árbol) | `architecture.md` § Estructura de ejemplo | 2026-12-24 |
| Vistas: carpeta con `index.tsx`; planas por defecto, por dominio solo si 2+ vistas lo comparten; pueden tener vistas hijas, máximo 4 niveles bajo `views/` | `architecture.md` § `views/` | 2026-12-24 |
| `index` lleva código; barrel solo en `core/<recurso>/<versión>/` y colecciones de piezas independientes | `architecture.md` § Imports | 2026-12-24 |
| `// TODO: …` se queda (decisión de Fer) | `code-quality.md` §1 | 2026-12-24 |
| Esquemas Zod de formulario en `schema.ts` junto al componente | `code-quality.md` §6 | 2026-12-24 |
| i18n: skill `/deck-front-i18n`; valida el config antes de escribir; regenerado incremental con lock por clave (`.haui-deck/i18n.lock.json`); una corrección a mano se respeta y un cambio del principal sobre una corrección es un conflicto que se pregunta | skill `deck-front-i18n`, spec `front-i18n` | 2026-12-24 |
| i18n opcional (se activa con `src/i18n/config.ts`; `libs.i18n` ya no existe, ver F4.15): diccionario `.ts` `as const` por vista (las secciones lo comparten con claves `header.title`) y propio solo en componentes de app o comunes; test `i18n-scope`, `defaultLocale` como fuente, los demás generados por `/deck-front-i18n` solo para claves nuevas o cambiadas; `useT` importado de `@hooks`; principal en el bundle y el resto bajo demanda | `i18n.md` | 2026-12-24 |
| Imports: `./` dentro del componente, 6 alias fijos por ámbito (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`), nunca `../`, sin alias por vista | `architecture.md` § Imports | 2026-12-24 |
| Zod solo en entradas del usuario y del entorno; respuestas del backend propio solo tipadas | `code-quality.md` §6 | 2026-12-24 |
| Pruebas junto al código en un `__test__/` por carpeta; obligatorias en mappers, libs y hooks con lógica | `code-quality.md` §8 | 2026-12-24 |
| Validadores: un archivo por pieza + `index.ts` que reexporta (excepción a «libs como clases») | `code-quality.md` §5 | 2026-12-24 |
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
| Distribución del código pesado: catálogo + una skill que mueve, archivos desde GitHub (no dentro de cada skill) | spec `core-add`, [avances.md § 12](avances.md) | 2026-12-25 |
| Librerías genéricas como paquetes `@haui-ju/<lib>` (uno por librería, versión exacta, GitHub Packages, changesets) en vez de copiar código; lo adaptable se sigue copiando; `project/` = un workspace por tecnología + `usage/` con el deck usado | specs `core-add`, [avances.md § 12](avances.md) | 2026-12-25 |
| Config del deck en YAML (sin JSON ni compatibilidad) con lector mínimo sin dependencias, copiado en cada skill; rutas detectadas por `init` y aprobadas por el usuario antes de que cualquier skill escriba (flag general `paths.approved`) | specs `config-yaml`, `deck-init`, `core-add` | 2026-12-25 |
| Frontera core/front: core es lo transversal; cada suit instala lo suyo | tabla «Quién es dueño de qué» | 2026-12-24 |

## Decisiones aún sin regla escrita

| Tema | Decisión |
| --- | --- |
| Variantes visuales | `base` + variantes (p. ej. `periodo`): tokens CSS **y** estilos de componente |
| Tokens CSS | Prefijo `--st-*` |
| Estilos | Tailwind en el JSX; un solo CSS general en `src/styles/` (`globals.css` con tokens y base, `variants/<nombre>.css`); sin CSS por componente (2026-12-24) |

## Preguntas abiertas

- Reglas de rupert de patrones de UI (Toast en mutaciones, Dialog, skeleton/empty/error, KPIs, búsqueda, copy) por traer (F2.9).
