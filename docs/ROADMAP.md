# haui-deck — roadmap

Única fuente del plan. Un MVP a la vez; cada uno cierra con su criterio de salida probado en `project/example` antes de empezar el siguiente. Cada característica lleva un ID `F{mvp}.{n}` y un estado (✅ hecho · ⬜ pendiente); todo change de OpenSpec cita los IDs que implementa y no agrega funciones que no estén aquí (primero se agregan aquí). Las decisiones están en [SOLUTIONS.md](SOLUTIONS.md).

## Principios que aplican a todos los MVPs

| Principio | Qué significa |
| --- | --- |
| Claude Code primero y único | Skills, reglas y hooks en `.claude/` |
| Una sola fuente | Los estándares viven en `suit/`; el proyecto recibe copias |
| No pisar al usuario | Una regla editada a mano nunca se sobrescribe sin `--force` |
| Lo determinista en scripts | Rutas, índices y config con Node sin dependencias; lo demás, prosa corta |
| Se prueba en `project/example` | Ninguna característica cierra sin correr instalada |

## Vista general

| MVP | Nombre | Objetivo en una frase | Depende de | Características |
| --- | --- | --- | --- | --- |
| 1 | Front: código y endpoints | Un proyecto nuevo recibe tus reglas de código y el flujo de endpoints con dos comandos | Nada | F1.1–F1.17 |
| 2 | Front: UI base | `/deck-add button` instala un componente con tokens `--st-*`, Tailwind y shadcn, en `base` o `periodo` | MVP1 | F2.1–F2.12 |
| 3 | Diseño y UX | Las reglas de sensación, movimiento y accesibilidad se aplican, se auditan y se prueban en navegador | MVP2 | F3.1–F3.7 |
| 4 | Librerías y variantes | Tus librerías reutilizables y las diferencias de Next y Preact, en un solo lugar | MVP2 | F4.1–F4.8 |
| 5 | Back, infra, hooks y plugins | Las mismas reglas para tus backends, Docker, AWS, hooks y MCP | MVP1 | F5.1–F5.7 |
| 6 | Ideate | Definir una idea antes de la solución | MVP1 | F6.1–F6.3 |

Orden recomendado: 1 → 2 → 3 → 4 → 5 → 6. El 5 y el 6 solo dependen del 1, así que pueden adelantarse si lo necesitas.

---

## MVP1 — Front: código y endpoints

**Estado:** cerrado el 2026-12-23. F1.1–F1.17 construidos y probados en 3 rondas (flujo feliz, escenarios adversos, regresión); 28 hallazgos corregidos (26 del deck, 2 de las propias pruebas). Después del cierre se ajustaron las reglas con Fer (frontera core/front, ámbito de las piezas, alias por ámbito, `__test__/` por carpeta, i18n); lo que cambió está en el informe. Informe: [docs/playwright-mvp1.md](playwright-mvp1.md).

**Qué se construye:** reglas de código y arquitectura, el flujo `OpenAPI → doc → core → traza → DOMAIN.md` y su configuración con hooks.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F1.1 | Regla `code-quality` | Comentarios, ternarios, un símbolo por archivo, cajas negras, TypeScript, idioma, higiene | ✅ |
| F1.2 | Regla `architecture` | Layout `src/{views,core,components,lib,store}` + `components/app` (componentes de app usados en ≥2 vistas), capas, vistas, componentes `FC<Props>` glosario de 5 tipos con contrato de caja negra y regla de ámbito (ancestro común más bajo, bloques, límite de 10) | ✅ |
| F1.3 | Regla `state-and-data` | zustand + React Query, lectura al nivel más bajo, reset al desmontar | ✅ |
| F1.4 | Regla `commits` | Conventional Commits + gitmoji; Claude no toca git | ✅ |
| F1.5 | Regla `core` | Un endpoint = una carpeta `<recurso>/<versión>/<acción>.<método>/` | ✅ |
| F1.6 | `/deck-front-rules` | Copia las reglas a `.claude/rules/` sin pisar ediciones locales | ✅ |
| F1.7 | `/deck-core-init` | `.haui-deck/config` (`design`, `product`); conserva las claves de otras suits (YAML desde F4.10; `paths` aprobados, F4.11) | ✅ |
| F1.8 | Reglas de lectura y hooks | `DOMAIN.md` primero con su hook (core); traza de endpoints (`endpoint-trace.md`) y hook `refresh-index` (front) | ✅ |
| F1.9 | `/deck-front-endpoint-doc` | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` | ✅ |
| F1.10 | `/deck-front-core-make` | `.md` del endpoint → carpeta de core con service, query, type, mapper | ✅ |
| F1.11 | `/deck-front-endpoint-index` | Traza core ↔ docs ↔ vistas; `pending`, `uncovered`, `find` | ✅ |
| F1.12 | `/deck-front-domain-doc` | `DOMAIN.md` de una vista o recurso de core | ✅ |
| F1.13 | Test de arquitectura | `deck-front-tooling`: vitest + `oxc-parser`; sin comentarios, un símbolo por archivo, exports con consumidor, capas (incluye `components/app` con ≥2 vistas), ámbito de hooks/lib/store/común, vistas anidadas (máx. 4 niveles), reglas de bloque, tamaño de carpeta (aviso a 10, fallo a 20), imports `./` y `@/`, pruebas obligatorias de mappers y libs (en `__test__/` por carpeta), falla si no hay código | ✅ |
| F1.14 | Plantillas de lint y formato | `.oxlintrc.json` (no-ternary, no-console, max-depth, any, ciclos) y `.prettierrc` | ✅ |
| F1.15 | Regla de `<recurso>` en paths anidados | Último segmento estático antes del parámetro final; sin `company/{id}` | ✅ |
| F1.16 | Plantilla de `lib/api` | Clase estática `Api` que usan los services del core | ✅ |
| F1.17 | Validación con backend real | Flujo completo sobre FastAPI (OpenAPI 3.1) con app React y Playwright; ver [playwright-mvp1.md](playwright-mvp1.md) | ✅ |

**Criterio de salida (cumplido):** en un proyecto limpio (`project/usage/react-app`), con un backend real (FastAPI): `/deck-core-init` → `/deck-front-rules` → `/deck-front-endpoint-doc` → `/deck-front-core-make` → el índice no tiene `pending` para esos endpoints → `lint` y el test de arquitectura en verde. `pnpm test` del repo en verde.

**Changes (archivados):** `f1-cumplimiento-lint-y-arquitectura` (F1.13, F1.14), `f1-flujo-endpoints-backend-real` (F1.15–F1.17).

## MVP2 — Front: UI base

**Estado:** sin empezar en tokens, Tailwind, shadcn y componentes (F2.1–F2.9). Adelantado el i18n opcional (F2.10–F2.12): regla, librería, hook y skill, probados en `project/usage/react-app` (hoy `project/usage/react`, rediseñado en F4.15).

**Qué se construye:** tokens `--st-*` (basados en los de rupert, renombrados), Tailwind, shadcn, `/deck-add`, variante `base` y variante `periodo` (tokens + estilos de componente), y los patrones de UI de rupert.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F2.1 | Tokens CSS `--st-*` | Colores, radios, sombras, tipografía, espaciado y movimiento | ⬜ |
| F2.2 | Config de Tailwind | `src/styles/globals.css` con Tailwind y los tokens; variantes en `src/styles/variants/` | ⬜ |
| F2.3 | Config de shadcn | `components.json` y utilidades (`cn`) | ⬜ |
| F2.4 | `/deck-add` | Copia un componente del deck (`base` o variante) al proyecto | ⬜ |
| F2.5 | Variante `base` | Componentes normales: Button, Input, Select, Card, Dialog, Toast, Tooltip | ⬜ |
| F2.6 | Variante `periodo` | Tokens + estilos de componente que cambian el look | ⬜ |
| F2.7 | Componente `Text` | Tipografía solo con `Text.*`, jerarquía de pesos y HTML semántico | ⬜ |
| F2.8 | Tabla y formularios | Patrones de tabla y de formulario con sus reglas | ⬜ |
| F2.9 | Patrones de datos en UI | Skeleton, vacío y error de queries; Toast en mutaciones; bloqueo de doble envío; búsqueda; KPIs | ⬜ |
| F2.10 | Regla de i18n opcional | `i18n.md`: config `libs.i18n { locales, main }` (reemplazado por `src/i18n/config.ts` en F4.15), un diccionario `.ts` `as const` por vista (y por componente reutilizable) con texto, inserción, selección por valor y reglas numéricas; `useT` tipado | ✅ |
| F2.11 | `/deck-front-i18n` | Valida el config y aborta con un idioma inexistente, repetido o `main` fuera de `locales`, y genera los demás idiomas a partir del principal: traduce solo las claves nuevas o cambiadas (hash por clave), valida que se conserven los `{valores}` y las reglas (también en lo corregido a mano) y respeta las correcciones a mano. Hoy el config es `src/i18n/config.ts` (F4.15, antes `libs.i18n`), el `index.ts` por ámbito pasó a `generated.ts` (F4.15) y `init` a `/deck-front-i18n-init` (F4.27, revertido en F4.33: vuelve como argumento `init`). El test `i18n-literals` (viaja con la librería) prohíbe texto literal en el JSX | ✅ |
| F2.12 | Plantilla de `lib/i18n` y `useT` | Clase `I18n` (con `I18n.define`) y el hook `useT` con tipado de claves, variables y selección; carga del principal en el bundle y de los demás bajo demanda; la mueve `/deck-core-add i18n` | ✅ |

**Criterio de salida:** `/deck-add button` copia Button con sus tokens a un proyecto limpio; cambiar a `periodo` cambia el look sin tocar el código del componente de la vista; el test de arquitectura sigue en verde.

## MVP3 — Diseño y UX

**Qué se construye:** reglas de sensación (cada elemento se entiende con la mirada), movimiento, view transitions, WCAG y COGA, y una auditoría.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F3.1 | Reglas de sensación | Cómo debe sentirse y verse una app; que cada elemento se entienda con la mirada | ⬜ |
| F3.2 | Reglas de movimiento | Animaciones y transiciones fluidas, duraciones y curvas | ⬜ |
| F3.3 | View transitions | Cuándo y cómo usarlas entre rutas y estados | ⬜ |
| F3.4 | Accesibilidad WCAG | Contraste, foco, teclado, semántica | ⬜ |
| F3.5 | Accesibilidad cognitiva COGA | Claridad, previsibilidad, carga cognitiva | ⬜ |
| F3.6 | `/deck-design-audit` | Revisa una vista contra las reglas de diseño y lista fallos | ⬜ |
| F3.7 | `/deck-front-playwright` | Pasada E2E sobre una vista (basada en `rpx-playwright` de rupert): flujos felices + intento de romperla (8 áreas) + auditoría UI/UX contra las reglas. Genera `PLAYWRIGHT-TESTS.md`, `UI-UX-TASKS.md` y `BACKEND-AND-OTHER-ROLES-TASKS.md` (solo lo abierto), un registro de lo cerrado en `playwright/tasks/` y evidencia fuera de git; reutiliza specs y re-verifica solo lo que falló | ⬜ |

**Criterio de salida:** `/deck-design-audit` sobre una vista de `project/example` detecta incumplimientos conocidos y no da falsos positivos sobre una vista que cumple; `/deck-front-playwright` sobre esa vista genera los tres reportes y vuelve a probar solo lo que falló.

## MVP4 — Librerías y variantes de stack

**Qué se construye:** catálogo con la decisión de cada librería, plantillas de `arrow`, workers, `fflate`, `howler` y React Query, y las variantes Next y Preact.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F4.1 | Catálogo de librerías | Qué librería para qué, con la decisión y el motivo | ⬜ |
| F4.2 | Plantilla `arrow` | Lectura de Arrow IPC tras una clase estática | ✅ |
| F4.3 | Plantilla de web workers | `BaseWorker`, `useWorker`, `useSingletonWorker` | ⬜ |
| F4.4 | Plantilla `fflate` y `howler` | Compresión y audio tras clases propias | ⬜ |
| F4.5 | Plantilla de React Query | Provider y defaults del proyecto (`retry: 1`) | ⬜ |
| F4.6 | `/deck-core-add` y catálogo de librerías | Una skill mueve una librería del catálogo al proyecto: propone las dependencias que faltan, espera la aprobación, instala y copia sin pisar ediciones; los archivos se traen de GitHub bajo demanda. Hechas `api`, `query` e `i18n` (manifiestos en `project/libs/catalog/`); faltan las demás librerías (F4.3–F4.5, F4.9) | ✅ |
| F4.7 | Variante Next.js | Reglas y diferencias de rutas, server/client, datos | ⬜ |
| F4.8 | Variante Preact | Diferencias de zustand, compat y tamaño | ⬜ |
| F4.9 | Validadores reutilizables | `lib/validate`: un archivo por validador (correo, teléfono…) con Zod y un `index.ts` que los reexporta; se importa solo lo que se usa | ⬜ |
| F4.10 | Config en YAML | Toda la config del deck es `.haui-deck/config.yaml` (sin JSON ni compatibilidad); un lector YAML mínimo, sin dependencias, compartido por las skills | ✅ |
| F4.11 | Rutas aprobadas | `/deck-core-init` detecta `paths` (`src`, `core`, `lib`, `hooks`, `components`, `views`, `store`, `endpointDocs`) y los deja con `paths.approved: false`; `/deck-core-add` y las demás skills que escriben se niegan hasta que se apruebe (a mano o con `/deck-core-init approve`) | ✅ |
| F4.12 | Mini repo `project/libs` | Las librerías del catálogo son archivos reales (sin `.tmpl`) en un repo con `package.json`, tipos (tsc nativo), lint, formato y vitest: lo que `/deck-core-add` copia ya está probado; las versiones salen de su `package.json` | ✅ |
| F4.13 | `project/usage/` | La app de la validación del MVP1 pasa de `project/pruebas/` a `project/usage/react` (el backend de la prueba se retiró), versionada; `project/example` queda como espacio de pruebas que git ignora | ✅ |
| F4.14 | Paquetes por librería (piloto `arrow`) | `project/libs` pasa a workspace pnpm con un paquete por librería (`@haui-ju/<lib>`, versión exacta, publicado en GitHub Packages con changesets); `/deck-core-add` instala el paquete en vez de copiar; el modo copia queda para lo adaptable. Piloto `arrow` hecho (probado instalando el `.tgz`; sin publicar aún) y luego retirado del workspace; migradas `api`, `query` e `i18n` (F4.15, F4.29) | ✅ |
| F4.15 | Paquete `@haui-ju/i18n` (React, Vite y Next) | Un solo paquete en `project/libs` con entradas `.`, `/react`, `/next` y `/next/client`; el diseño está en `docs/usage/i18n.usage.md`. `createI18n({ locales, defaultLocale, loaders, resolve, persist })`: el backend manda (`resolve` lee, `persist.save` guarda, `persist.storage` es la caché local: cookie, `localStorage` o `sessionStorage`, nada por defecto); si el backend tarda, falla o devuelve un idioma que no existe, se usa `defaultLocale`; `setLocale` (elección del usuario, guarda) y `applyLocale` (viene del backend, no guarda); un `save` que falla no rompe la app ni cambia el idioma; una variable que falta se pinta vacía. `useT()` sin argumentos con claves tipadas y prefijadas por carpeta (`products.header.title`), `useLocale()`, `getT()` y `loadI18n()` para server components de Next. `/deck-front-i18n` genera `src/i18n/generated.ts` (cargadores y tipos) y la plantilla `src/i18n/config.ts`, leyendo `locales` y `defaultLocale` de ese archivo (sin `libs.i18n` en `config.yaml`: i18n se activa cuando existe `src/i18n/config.ts`). Los textos del componente raíz van en `src/i18n-app/`; la presentación de los idiomas, en `src/i18n/locale.map.ts`. Actualiza `i18n.md`, `architecture.md` (alias `@i18n/*` y `@i18n-app/*`), `code-quality.md` (instancia con estado y nombre de rol `*.map.ts`), `state-and-data.md` (store vanilla de una lib), la skill, sus specs y una app mínima en `usage/nextjs` que lo valida (cookie, `router.refresh()`, server action y backend simulado). Quedan fuera las rutas con el idioma en la URL (`/es/productos`), fechas y números (`Intl`) y RTL | ✅ |
| F4.16 | Paquete `@haui-ju/api` | Cliente axios por servicio en `project/libs/packages/api`: `configApi`-style factory, interceptores (auth, request id, normalización a `ApiError`, rate limiter, logger), `ApiError` con `retryAfter`, `isRetryable`, `PaginationParams`; sin reintentos de axios por defecto (viven en React Query). Diseño en `docs/usage/core.usage.md` §4 | ✅ |
| F4.17 | Paquete `@haui-ju/query` | `createQueryClient`, `retryPolicy`, `retryDelay` (`.`); `QueryProvider`, `useLockedMutation`, `useQueryFeedback` (`/react`); `getQueryClient` (`/next`). Reintentos solo en el navegador (máx. 5, solo errores reintentables), `retry: false` en el servidor. Diseño en `core.usage.md` §5 | ✅ |
| F4.18 | Reglas del core | `core.md`, `architecture.md` y `state-and-data.md`: `core/<servicio>/<raíz>/<versión>/<acción>.<método>/`, archivos fijos por endpoint, input/output, `index.ts` por carpeta, `queries.yml`, fases de vista | ✅ |
| F4.19 | Skills de endpoint | `/deck-front-endpoint-init` (registra `services:`), `/deck-front-endpoint-core` (reemplaza `core-make`; `plan-folder.mjs` decide carpeta, acción y hook, y detecta choques) y `/deck-front-endpoint-doc` con el spec desde `services:` | ✅ |
| F4.20 | Documento de uso del core | `docs/usage/core.usage.md` y `endpoint.usage.md` como diseño de referencia del core y las skills de endpoint | ✅ |
| F4.21 | Skill de diccionario de vista | `/deck-front-view-dictionary`: `views/<vista>/dictionary.tsx` sobre los enums del core, campos traducibles con prefijo `i18n` | ✅ |
| F4.22 | Documento de componentes de fase | `docs/usage/components.usage.md`: archivos por fase (`loading`, `retrying`, `error`, `empty`) junto a `index.tsx` | ✅ |
| F4.23 | Contrato nuevo de `endpoint-doc` | `## Output`/`## Input` con tablas aplanadas (`data[].campo`), fecha con hora, columna de reglas (enum con nombres de `x-enum-varnames`, límites, patrón, default, formato), nulos, mensaje del backend por error con el body expandido, versión y servicio en la cabecera, comentario de `summary` y `description` (`docs/usage/endpoint.usage.md` §1). Queda fuera leer el spec en YAML | ✅ |
| F4.24 | `queries.yml` como traza | `endpoint-index` escribe un `queries.yml` en la carpeta padre de cada carpeta de endpoint del core (`endpoint`, `service`, `core`, `invalidates` desde los `invalidate.ts` importados, `usedBy` desde hooks, options e invalidate) y es lo único que escribe (sin `index.yml` ni `pending.yml`); `endpoint-find` los lee y calcula `--pending` y `--uncovered` al vuelo | ✅ |
| F4.25 | Backend de pruebas y e2e de `usage` | `usage/nextjs` tiene una API real (`/api/config/…`, escenarios con `/api/control`: errores 4xx/5xx, `Retry-After`, timeout, `flaky`, sesión) y un botón que prueba la mutación; `project/usage/e2e` (Playwright) corre 56 casos sobre `usage/react` y `usage/nextjs`: estados, conteo exacto de reintentos, cancelación, red, sesión, precarga y mutación bloqueada | ✅ |
| F4.26 | Hook en `endpoint-init` | El instalador del hook `refresh-index` (`install-hook.mjs` + `assets/hooks/refresh-index.mjs`) pasa de `endpoint-index` a `endpoint-init` (`/deck-front-endpoint-init hook`); avisa si `endpoint-index` no está instalada; `endpoint-index` solo escribe y consulta la traza | ✅ |
| F4.27 | `i18n` en dos skills (reemplazado por F4.33) | `deck-front-i18n-init` crea las plantillas (`config.ts`, `locale.map.ts`, locale base, action de Next) y `deck-front-i18n` solo hace `sync` y `generate` | ✅ |
| F4.28 | Backend NestJS de `usage` y prueba de las skills de endpoint | `project/usage/nestjs` (NestJS con Swagger y Scalar, spec en `/openapi.json`, puerto 5197) y el core `catalogo` de `usage/react` generado con `endpoint-init` → `endpoint-doc` → `endpoint-core` → `endpoint-index`; 4 casos Playwright; corrige `endpoint-init` (alias sin acentos y el primer argumento ya no se pierde) | ✅ |
| F4.29 | `project/react` pasa a `project/libs` | Un solo workspace de paquetes `@haui-ju/*` (`api`, `query`, `i18n`) por capacidad y no por framework; se borra el `libs` vacío; un solo workflow `publish-libs`; las apps de `usage` enlazan `../../libs/packages/*` | ✅ |
| F4.30 | Reglas comunes (`deck-core-rules`) | Skill nueva de la suit `core` que instala `architecture-base.md`, común a cualquier proyecto TypeScript; `architecture.md` de front conserva solo lo del frontend | ✅ |
| F4.31 | `api` y `query` según la arquitectura | Los paquetes `api` y `query` pasan de archivos sueltos en `src/` a `lib/<nombre>/index.ts`, `hooks/`, `components/`, `interceptors/`, entradas `react/` y `next/` como carpetas y un `__test__/` por carpeta | ✅ |
| F4.32 | `i18n`: traducciones sin verificar | `/deck-front-i18n` no da por al día una traducción que no puede verificar: si falta `.haui-deck/i18n.lock.json` o la entrada de una clave que ya existe en un idioma generado, `status` la lista en `unverified` y `check` sale con 1 (igual que con `pending`); la skill pregunta si adopta lo existente (crea el lock sin traducir) o lo retraduce, nunca retraduce sola; el lock se versiona y se escribe estable (claves en el orden del diccionario, una por línea) para que git fusione sin conflicto; la fuente es siempre `defaultLocale` de `config.ts`. Actualiza `i18n.md`, `i18n.usage.md`, la skill, su spec y la copia en `usage/react`. Queda fuera el hook de aviso al editar el idioma por defecto | ✅ |
| F4.33 | `i18n` en una sola skill con argumentos | `/deck-front-i18n [init \| sync]` (decisión de Fer, 2026-12-27; revierte F4.27): `init` crea las plantillas (`config.ts`, `locale.map.ts`, locale base, action de Next) y `sync`, el modo por defecto, valida, traduce lo pendiente y resuelve estados. `generate` deja de ser argumento (`sync` ya regenera `generated.ts`) y queda como comando interno del script. Desaparece `deck-front-i18n-init` del source, del README y de las copias instaladas. Queda fuera mover los argumentos de otras skills | ✅ |
| F4.34 | `i18n`: `sync` sin preguntas | `/deck-front-i18n` deja los demás idiomas iguales al `defaultLocale` sin preguntar: retraduce `pending`, `conflicts`, `edited` (alguien tocó a mano un idioma generado), `unverified` e `invalid`: el idioma por defecto siempre gana. `check` falla mientras haya algo de eso. `status` agrega `retranslate` (clave → valor por defecto y valor anterior) y la skill cierra con una línea por cada valor pisado. Un idioma nuevo en `locales` crea sus archivos y uno quitado los borra (`tidy`); al cambiar `defaultLocale` el nuevo queda como diccionario propio y el anterior se regenera desde él; un `defaultLocale` fuera de `locales` detiene todo. Fuera: `adopt` como paso de la skill (queda como comando del script; toma la traducción actual como al día) y un modo que conserve las correcciones | ✅ |
| F4.35 | `useT('ámbito')` | `@haui-ju/i18n`: `useT(ámbito)` y `getT(config, ámbito)` devuelven un `t` con las claves relativas al ámbito (`useT('billing.invoices')` → `t('header.title')`), tipadas desde `Register`: el ámbito se autocompleta y las claves son solo las de ese ámbito; `useT()` sin argumento sigue igual. El `t` con ámbito antepone el prefijo y delega en el traductor de siempre, sin copiar diccionarios. Actualiza `i18n.md`, `i18n.usage.md`, un changeset y una vista de `usage/react` y de `usage/nextjs`. Fuera: alias cortos de ámbito, hook generado por ámbito y el test `i18n-scope` | ✅ |
| F4.36 | `useT()` es el ámbito raíz | `useT()`, `useT(null)` y `useT(undefined)` (y `getT(config)`) son el ámbito raíz (`src/i18n-app/`, claves sin prefijo: `t('nav.logout')`); `''` sigue válido como sinónimo. Cambia el tipado: `useT()` ya no acepta claves completas de otros ámbitos (en ejecución el traductor no cambia); para otro ámbito, `useT('ámbito')`. Actualiza `i18n.md`, `i18n.usage.md`, el changeset de F4.35 y `usage`. Fuera: un modo de clave completa | ✅ |
| F4.37 | `i18n`: lock por ámbito | El lock deja de ser un solo `.haui-deck/i18n.lock.json` y pasa a `.haui-deck/i18n/`: un `<nombre>.lock.json` por ámbito (nombre = últimas dos carpetas, `-2` si choca) y un `index.json` que relaciona cada carpeta i18n con su lock (caché reconstruible: cada lock lleva su `scope`; `tidy` lo rehace y borra los locks de ámbitos que ya no existen). Dentro, un hash corto (8 hex) por clave e idioma = hash(texto del idioma por defecto + traducción actual): si no coincide o falta, la clave se retraduce; ya no hay `edited`, `conflicts` ni `unverified`, solo `pending` y `retranslate`. `tidy` migra el lock global viejo (conserva lo que está al día, descarta el resto y lo borra). Actualiza `i18n.md`, `i18n.usage.md`, la skill, su spec, los tests y las copias en `usage`. Fuera: hash por archivo y detección por git | ✅ |
| F4.38 | `persist` sin formas mezcladas y `createI18n` documentado | `@haui-ju/i18n`: el tipo `Persist` pasa a variantes excluyentes (`{ storage: 'cookie', maxAge: 60 }`, `type` o `name` fuera de `storage` ya no compilan; `maxAge` solo con `cookie`); `createI18n` documenta cada opción con un `@param` por campo. No hay una opción aparte para el nombre del storage: es `persist.storage.name` (una sola fuente). Actualiza `i18n.md`, `i18n.usage.md`, el changeset y un test de tipos. Fuera: quitar las formas cortas de `persist` (`'cookie'`, función suelta) | ✅
| F4.39 | Endpoints en una sola skill | `/deck-front-endpoint init \| doc \| core \| index` reemplaza a `endpoint-init`, `endpoint-doc`, `endpoint-core` y `endpoint-index` (decisión de Fer, 2026-12-28; `SKILL.md` solo reparte y cada subcomando tiene su `references/`; una sola copia de `haui-config.mjs`; el hook y la regla `endpoint-trace.md` apuntan a `.claude/skills/deck-front-endpoint/scripts/`) | ✅ |
| F4.40 | React Query 5.109 y `query()` | `@tanstack/react-query` 5.109.0 exacta en `@haui-ju/query` y `usage`; la precarga del servidor usa `queryClient.query(options).catch(noop)` (`prefetchQuery`, `fetchQuery` y `ensureQueryData` están deprecados); la regla `state-and-data.md` y la plantilla `options` lo fijan | ✅ |
| F4.41 | `i18n`: respaldo y tiempos de espera | Si `resolve` vence o falla, el idioma sale de la cookie/storage, luego `Accept-Language` y por último `defaultLocale` (en Next y en React); el timeout y la falla llegan a `onError`; la carga del diccionario tiene su propio timeout (`loadTimeout`) con `defaultLocale` de respaldo | ✅ |
| F4.42 | `i18n`: unidades y valores por defecto visibles | Todo tiempo en milisegundos (`maxAge` deja de ir en segundos); `@default` en cada campo de `Config`/`NextConfig` y una sola constante de cada valor; `init` escribe `resolveTimeout` y `loadTimeout` explícitos en `config.ts` | ✅ |
| F4.43 | `i18n`: un archivo por idioma | `sync` genera `i18n/bundles/<idioma>.bundle.ts` que junta todos los ámbitos de ese idioma; `generated.ts` solo tiene una entrada por idioma y cambiar de idioma es una sola petición | ✅ |
| F4.44 | Config sin `core` duplicado | `/deck-front-endpoint init` deja de escribir `core:` en la raíz de `config.yaml` (la carpeta del core es `paths.core`); los `config.yaml` de `usage` se migran | ✅ |
| F4.45 | e2e de `i18n` | `project/usage/e2e/tests/i18n.spec.ts` (con `playwright.i18n.config.ts`, sin ventana, contra los servidores ya levantados de `usage/react` y `usage/nextjs`): cambio de idioma con un solo bundle, persistencia, carga lenta que no bloquea ni pisa la elección del usuario, y en Next el backend que vence, Accept-Language, cookie, su vigencia en ms y cookie inválida | ✅ |
| F4.46 | `i18n`: robustez | Una cookie malformada ya no deja la app sin pintar; un cambio de idioma que se queda atrás no guarda ni pisa al último (los `save` se encadenan y gana el último); el idioma de `resolve` o del storage se normaliza (`pt-BR` → `pt`); `Accept-Language` ignora `q=0` y tolera espacios | ✅ |
| F4.47 | `i18n`: seguridad | La cookie del idioma lleva `Secure` en https; la plantilla `saveLocale` de Next valida el idioma en el servidor (una server action es un endpoint público) y `i18n.md` avisa de no pasar `t()` a HTML sin escapar | ✅ |
| F4.48 | `i18n`: rendimiento | Las plantillas `{valor}` y las reglas numéricas se compilan una vez (`t()` unas 6 veces más rápido en el relleno) y `useT` comparte un traductor por diccionario y ámbito (identidad estable entre componentes) | ✅ |
| F4.49 | `i18n`: `dir` y claves faltantes | `htmlLang` también fija `dir` (`rtl` para ar, he, fa, ur…) y `useLocale`/`loadI18n` lo entregan; una clave que falta avisa con `console.warn` una vez por clave en desarrollo y llama a `onMissingKey(key, locale)` si existe (también en producción) | ✅ |
| F4.50 | `i18n`: idioma en la URL (Next) | `routing: { url: lang }` opcional: `/es/…`, `/en/…` con `proxy.ts` (`createI18nProxy`), páginas estáticas por idioma, `LocaleLink`, `localePath`, `alternates` (`hreflang`, `x-default`) y `<html lang dir>`; el modo cookie de hoy sigue igual. Ejemplo en `project/usage/nextjs-url` | ✅ |
| F4.51 | `i18n`: `resolve` cancelable y textos seguros | `resolve({ signal })` recibe un `AbortSignal` que se cancela al vencer `resolveTimeout` (sigue aceptando `resolve()` sin argumentos); un `{nombre}` que no sea parámetro propio (`{constructor}`, `{__proto__}`) queda vacío; el generador escapa `\r` en las traducciones | ✅ |
| F4.52 | Config de Turborepo | `/deck-core-init` detecta Turborepo (`turbo.json`): escribe `workspace` (`tool: turborepo`, `apps` detectadas con Next o React+Vite) y `packages` (`approved`, `core: packages/core`) en lugar de `paths`; `docs.endpoints` reemplaza a `paths.endpointDocs` (también en apps normales, con migración); `haui-config.mjs` resuelve la app (`--app` o directorio actual) y, si falta una ruta, la skill pregunta y la guarda con `ensure-haui-deck.mjs set` | ✅ |
| F4.53 | Skills en Turborepo | Las skills (salvo i18n, que es F4.54) usan la app resuelta y `packages`: `/deck-front-endpoint core` escribe en `packages.core` y las vistas importan `@repo/core/…`; reglas con globs de `apps/*`; hooks por app; `/deck-core-add` instala en la app; `domain-doc`, `view-dictionary` y `tooling` por app; una ruta que falta se pregunta y se guarda con `set` | ✅ |
| F4.54 | i18n en Turborepo y modo URL en `init` | `/deck-front-i18n` trabaja sobre la app resuelta (`--app` o directorio actual); en apps Next, `init` pregunta cookie o URL y genera `routing`, `proxy.ts` e instrucciones de `app/[lang]`; `sync` mantiene iguales los idiomas de `config.ts` y `proxy.ts` | ✅ |
| F4.55 | Backend de i18n en NestJS | `GET /v1/me`, `PATCH /v1/me/locale` (valida el idioma), `POST /v1/control` (escenarios `ok`, `slow`, `fail`, `bad-locale`, `region`) por sesión (`x-session`), `/v1/slow` y `/v1/fail`; Swagger al día | ✅ |
| F4.56 | `usage/turbo` | Monorepo de create-turbo con `apps/web` (Next, idioma por cookie, 5194) y `apps/docs` (Next, idioma en la URL, 5193) usando `@haui-ju/i18n`; config del deck en la raíz | ✅ |
| F4.57 | Las cuatro apps contra el backend y su e2e | `react`, `nextjs`, `nextjs-url` y `turbo` leen y guardan el idioma en `/v1/me`; Playwright sin ventana con el mismo guion en las cuatro (backend lento, roto, idioma inválido, región, cookie corrupta, doble cambio) | ✅ |
| F4.58 | Arquitectura de Turborepo | Sección de `architecture.md` para monorepos (qué va en `apps/*` y qué en `packages/*`); la define Fer | ⬜ |
| F4.59 | Skills: robustez tras la campaña | `resolveRoot` nunca sale del proyecto; apps sin `src/` (create-turbo) y `proxy.ts` donde Next lo lee; `plan` lista e instala los peers; token de GitHub Packages detectado también en `.npmrc`; `init` avisa cambios de modo o idiomas y respalda un config corrupto; `set paths.*` en Turborepo da error; rutas a mano validadas; el generador escribe `module =>` | ✅ |
| F4.60 | `usage` y e2e tras la campaña | CORS del backend con `x-request-id` y `authorization`; specs de Next en `es-ES`, textos nuevos y sin carreras; la spec adversarial queda como regresión con los casos aún rotos como pendientes | ✅ |
| F4.61 | `i18n`: robustez tras la campaña | Escribir la cookie nunca rompe; una sola carga por idioma en vuelo; el idioma inicial que falla o no carga cae al por defecto y `ready()` nunca cuelga; la elección del usuario gana a `applyLate` y a `ready()`; `loadTimeout` también al cambiar; `saveTimeout`; `onError` que lanza no rompe; `t()` nunca lanza; config validada al crear (timeouts, `maxAge`, `locales`, un cargador por idioma); `setLocale` normaliza; `matchLocale` elige la coincidencia más exacta; `__proto__` no altera el diccionario; proxy sin falsos archivos ni `.well-known`; `Link` respeta `#` y `?` | ✅ |
| F4.62 | `i18n`: el backend es la fuente de la verdad | Con `resolve`, cada carga pregunta al backend (máx. `resolveTimeout`, 500 ms por defecto); si no responde se pinta con la cookie y el cliente reintenta (1 s y 3 s) y aplica; también al volver a la pestaña (como mucho una vez por minuto) y entre pestañas (`BroadcastChannel`); guardado pendiente (`locale-pending`, reintentos, `pending` y `retrySave()` en `useLocale` y en la instancia); cookie con `sameSite` (iframes); estándar `src/i18n/actions/{resolveLocale,saveLocale}.ts` (server actions en Next) en la skill, la regla y las apps de `usage` según su modo | ✅ |
| F4.63 | `i18n`: `dev`, cookie de 7 días y `src/` obligatorio | `createI18n`/`NextConfig` con `dev: boolean` (falso por defecto): en desarrollo la cookie con `sameSite: 'none'` se escribe `Lax` sin `Secure` y hay avisos de claves faltantes en consola (reemplaza la detección por `NODE_ENV`); `maxAge` por defecto 7 días; las skills exigen `src/` y explican cómo mover una app que no lo tiene | ✅ |
| F4.65 | `i18n`: plurales, `!=`, `localePath` en Next y selector accesible | Categorías de plural (`zero`, `one`, `two`, `few`, `many`) con `Intl.PluralRules` cuando el valor es un número (las reglas numéricas mandan primero); regla `!=`; `sync`/`apply` piden y validan las categorías de cada idioma; `localePath` exportado en `@haui-ju/i18n/next` y patrones documentados de `redirect` y `generateStaticParams`; `locale.map.ts` con `lang` y `dir` y selector con `<label>`; `dev` en la plantilla de `init` | ✅ |
| F4.66 | `i18n`: arreglos de la campaña final (librería) | Cambio de idioma optimista y carga tardía que se aplica; pendiente por la cola de guardado y avisado a otras pestañas; Next con contador de peticiones, guardados en orden, normalización y revisión de la cookie al hidratar; `t.rich` seguro; `ready()` en paralelo; proxy sin distinguir mayúsculas y sin prefijar rutas de metadatos; `localePath` con `''`, `.` y `..`; `dispose()`; validaciones en tiempo de ejecución; plurales en traducciones; timeouts en consola solo con `dev`; peers con rango de la versión mayor | ✅ |
| F4.67 | Skills y apps: arreglos de la campaña final | Ejemplo del selector que compila; `locale.map.ts` sincronizado con los idiomas; plantilla `saveLocale` sin parámetro sin usar; regla de `src/` en todas las skills; códigos de salida; `init` detecta `cacheComponents` en modo cookie y propone desactivarlo con aprobación; nombres nativos de idioma en las apps; pruebas inestables revisadas | ✅ |
| F4.68 | Apps de ejemplo a escala | `react` (TanStack Router), `nextjs-url` y `turbo/apps/web` con 10 vistas de 20 a 30 textos y 5 idiomas cada una (es, en, pt, ja, ar · es, en, fr, de, ru · es, en, it, ko, he), traducidas con la skill | ⬜ |
| F4.69 | i18n: ráfaga de cambios de idioma en modo URL | En Next con el idioma en la URL, varios cambios muy rápidos dejaban la página en un idioma anterior; `NextI18nProvider` navega de una en una y coalesce (`NextI18nProvider/lib/latestNavigation`): la última elección gana con una sola navegación final, sin recargas | ✅ |
| F4.70 | i18n: arquitectura de carpetas | Las carpetas internas de `@haui-ju/i18n` siguen la regla de ámbito (ancestro común más bajo): lo que solo usa Next (`NextI18nProvider`, `preferredLocale`) baja a su pieza, `createPersist` sube a `lib/`, los tipos compartidos van a `types/` y `lib/` (30 carpetas) se agrupa en `locale`, `translation`, `sync` y `validation`; sin cambios en la API pública ni en el comportamiento | ✅ |
| F4.71 | i18n: ráfaga de cambios de idioma en modo cookie | En Next con el idioma en cookie, varios cambios muy rápidos dejaban la página en el idioma anterior (1 de cada 20); el provider refresca de uno en uno y coalesce con `LatestNavigation` (espera 0: el primero sale enseguida; si un refresco termina sin cambiar el idioma mostrado se repite hasta 2 veces): la última elección gana | ✅ |
| F4.72 | `@haui-ju/web/broadcast-channel`: paquete nuevo | Paquete `@haui-ju/web` con su primera subruta `broadcast-channel` (clase `Broadcast` y `useSharedState` en `/react`) según `docs/usage/web/broadcast-channel.usage.md` | ✅ |
| F4.73 | Skill `deck-front-web` y guía de dependencias | `/deck-front-web init broadcast-channel` crea `src/web/broadcast-channel/{channels.type,config}.ts` y carga la config (`src/main.tsx` en Vite, `src/instrumentation-client.ts` en Next); si falta `@haui-ju/web` se detiene con la guía fija (`/deck-core-add web`); manifiesto `catalog/web.json`; reglas `web.md` y `architecture.md` (`src/web/`, `src/providers/`, `broadcast-state/`); regla de autoría: una skill que depende de otra pieza guía con los pasos exactos y sus textos fijos los imprime el script | ✅ |
| F4.74 | i18n 3.0.0: sincronía entre pestañas por `@haui-ju/web` | Opción `broadcast` en `createI18n` y en el `I18nProvider` de Next (tipo estructural, sin depender de `@haui-ju/web`): avisa el idioma a las otras pestañas y una pestaña nueva se lo pregunta con `ask`; se quita el `BroadcastChannel` interno (sin `broadcast` cada pestaña va por su cuenta). `/deck-front-i18n init` crea siempre `src/providers/I18nAppProvider.tsx` y `add-broadcast-channel` conecta la sincronía guiando por los pasos que falten | ✅ |
| F4.75 | Apps de uso con `@haui-ju/web` | `react`, `nextjs`, `nextjs-url` y `turbo` (`web` y `docs`) adoptan `@haui-ju/web` como un usuario, con los scripts de las skills: `I18nAppProvider`, `/deck-front-web init broadcast-channel`, `/deck-front-i18n add-broadcast-channel` y un carrito compartido (`sharedState`) en `react`, `nextjs`, `nextjs-url` y `turbo/apps/web`; e2e `broadcast.spec.ts` (carrito, hidratación en Next, idioma por broadcast, modo URL, vuelta a la pestaña) y las pruebas de pestañas de i18n al contrato nuevo | ✅ |
| F4.76 | Endurecer deck-front-i18n | Fase de ruptura: `apply` solo en ámbitos reales, lectura de diccionarios sin ejecutar código, `add-broadcast-channel` y `modeOf` ignoran comentarios, `tidy` respalda antes de borrar, guías con `--app`, `apply` atómico con errores JSON, identificadores y alias seguros en `generated.ts`, notas según el estado real | ✅ |
| F4.77 | Endurecer skills core y deck-front-web | Fase de ruptura: `workspace.apps` dentro del repo, guías con `--app`, notas del catálogo según el estado, lock de `--no-install`, validación de argumentos, aprobación de rutas en tooling y rules, errores JSON | ✅ |
| F4.78 | Endurecer endpoint, view-dictionary e init-services | Fase de ruptura: sin escritura fuera de su carpeta (`..` en paths, service, out y view), sin inyección en el TS generado, comentarios del config conservados, errores JSON | ✅ |
| F4.79 | Endurecer @haui-ju/web | Fase de ruptura: timeouts inválidos, rechazos async a `onSubscribeError`, `answer` por registro, nombres no string, copia con `includeSelf`, `subscribe` sin función, `onSubscribeError` restaurable; `sharedState` converge con escrituras simultáneas (orden lógico) y descarta valores de otra forma | ✅ |
| F4.80 | i18n Next: ráfaga alternada y CORS del preview | Fase de ruptura: en modo cookie una ráfaga `en/es/en/es/en` termina siempre en el último en todas las pestañas; el backend de pruebas admite el origen del `vite preview` (5291) | ✅ |
| F4.81 | @haui-ju/web: reloj híbrido y mensajes hostiles | Ronda 2: reloj lógico híbrido (hora + contador) que no se adelanta en ráfagas, relojes fuera de rango rechazados y el reloj solo avanza con mensajes aceptados; `validate` exige `true` y aplica a `set` local; `answer` quitado no responde; copia por suscriptor con `includeSelf`; errores claros de `subscribe` y `config`; `ask` con timeout inválido rechaza | ✅ |
| F4.82 | i18n: `wanted` con caducidad y mensajes de idioma versionados | Ronda 2: `wanted` caduca si el refresh no llega; los mensajes de idioma entre pestañas llevan versión y gana el último | ✅ |
| F4.83 | Skills: escrituras que no siguen enlaces simbólicos | Ronda 2: `workspace.apps`, tooling, view-dictionary y make-endpoint-doc comprueban la ruta real antes de escribir; rutas de unidad de Windows y `unlessSkill` con `.`/`..` rechazados | ✅ |
| F4.84 | deck-front-i18n: lector y escrituras robustos | Ronda 2: escrituras sin seguir enlaces simbólicos, `maskCode` con plantillas anidadas, `locales` leídos del `createI18n`, claves de `Object.prototype`, prefijos de ámbito repetidos, `modeOf` de primer nivel, tope de profundidad, `satisfies` y CRLF conservado | ✅ |
| F4.85 | @haui-ju/web: reloj del sistema y reset con validate | Ronda 3: reloj físico `Date.now()` y cota relativa a la mayor versión aceptada (saltos y suspensión), reset aplica el `initial` local sin validar, `tab` con tope de 64, id de pestaña perezoso (sin `crypto.randomUUID()` al prerenderizar) | ✅ |
| F4.86 | i18n: reloj del sistema, contador acotado y id perezoso | Ronda 3: `LocaleClock` con `Date.now()` y cota relativa, guarda de desbordamiento del contador, `tab` validado, id perezoso (modo URL compila con `cacheComponents`), `wanted` no caduca con un `save` en vuelo | ✅ |
| F4.87 | deck-front-i18n: guía del recorrido real | Ronda 3 (recorrido de usuario nuevo): `--write-next-config` también quita `partialPrefetching`, alias de Vite en `tsconfig.app.json` y `vite.config.ts`, guías y errores con `--app`, plantillas que cumplen los tests de arquitectura | ✅ |
| F4.88 | Tooling y reglas: tests de arquitectura y guías del recorrido real | Ronda 3: tests de arquitectura conocen los alias del deck y exceptúan archivos generados y de convención de Next, plantillas compilan con `noUncheckedIndexedAccess`, aviso de tooling en Turborepo y de `.oxlintrc.json` existente, texto de aprobación, notas del catálogo con `--app`, README y doc de broadcast al día | ✅ |
| F4.89 | i18n: ráfaga en cookie sin repintado intermedio | `LatestNavigation` espera 100 ms de calma para elecciones pegadas a la anterior y para la persecución al confirmarse un refresco: una ráfaga no pinta un idioma leído de la cookie a medias (`en`, `es`, `en`); regresión de la prueba adversarial "5 cambios en ráfaga" | ✅ |
| F4.64 | Publicar `@haui-ju/i18n` 2.0.0 | Versión mayor por los cambios incompatibles desde la 1.0.0 publicada; publicada en GitHub Packages y subida a `main` | ✅ |

**Criterio de salida:** `/deck-core-add api` instala sus dependencias con aprobación y deja la librería lista tras su clase estática en un proyecto limpio, con su prueba.

## MVP5 — Back, infra, hooks y plugins

**Qué se construye:** reglas para Hono, Express, NestJS, FastAPI y Django; OpenAPI como contrato; Docker y AWS; hooks genéricos y recetas de MCP.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F5.1 | Reglas de back TypeScript | Hono, Express y NestJS: módulos controller/service, validación, errores | ⬜ |
| F5.2 | Reglas de back Python | FastAPI y Django: estructura, tipos, validación | ⬜ |
| F5.3 | OpenAPI como contrato | Cada back expone OpenAPI para `/deck-front-endpoint-doc` | ⬜ |
| F5.4 | Docker | Reglas y plantillas de Dockerfile y compose | ⬜ |
| F5.5 | AWS | Reglas y plantillas de despliegue | ⬜ |
| F5.6 | Hooks genéricos | Lint al editar, guard de bash | ⬜ |
| F5.7 | Recetas de plugins | miro, postgres y otros MCP que usas | ⬜ |

**Criterio de salida:** un backend de ejemplo con las reglas instaladas expone OpenAPI que `/deck-front-endpoint-doc` consume sin cambios.

## MVP6 — Ideate

**Qué se construye:** `/deck-idea` y su paso a `docs/SOLUTIONS.md`; luego el pipeline de `docs/historico/DEFINIR.md` adaptado a Claude.

| ID | Característica | Qué hace | Estado |
| --- | --- | --- | --- |
| F6.1 | `/deck-idea` | Entrevista y deja `docs/IDEA.md` | ⬜ |
| F6.2 | De idea a solución | `docs/IDEA.md` alimenta `docs/SOLUTIONS.md` | ⬜ |
| F6.3 | Pipeline de ideación | `project-init` y `theme-ideate` de `docs/historico/DEFINIR.md` adaptados a Claude | ⬜ |

**Criterio de salida:** una idea cruda termina en `docs/IDEA.md` y de ahí en un `docs/SOLUTIONS.md` utilizable.

---

## Backlog (sin MVP asignado)

- [ ] Post-install automático si el CLI de skills lo soporta algún día (hoy: `/deck-core-init` manual)
- [ ] Wrapper de Impeccable
- [ ] Skill que genere o actualice `DESIGN.md` desde el código
- [ ] CLI propia (`deck add …`)
- [ ] Paquetes npm `@haui-deck/*`
- [ ] Variantes visuales adicionales y más frameworks de back
- [ ] Skills de rupert que aún no se estandarizaron
