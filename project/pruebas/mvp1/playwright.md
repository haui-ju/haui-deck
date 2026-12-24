# MVP1 — pruebas del deck

Registro de las pruebas de las skills y reglas del MVP1 (F1.1–F1.17). Se prueban en un proyecto limpio (`app/`: React + Vite, instalado con `npx skills add … -a claude-code`) contra un backend real (`backend/`: FastAPI, OpenAPI 3.1, puerto 8199). Las pruebas de navegador usan Playwright (`app/e2e/`).

> Nota (2026-12-24): este informe es de la fecha de las pruebas. Después, `deck-core-init` dejó de escribir `paths` y de instalar el hook `refresh-index`; ahora los instala `deck-front-endpoint-index` (`/deck-front-endpoint-index hook`) y la regla `endpoint-trace.md` la instala `deck-front-rules`. Las pruebas correspondientes se actualizaron y la batería sigue en verde.

Severidad: S1 bloquea el flujo · S2 el resultado es incorrecto · S3 molesta o falta pulido.

## Ronda 1 — flujo feliz, reglas y navegador

### Qué se probó

| Área | Prueba | Resultado inicial |
| --- | --- | --- |
| `deck-core-init` | Config y reglas de lectura/hooks sobre proyecto nuevo | ⚠️ R1-01 |
| `deck-front-rules` | 5 reglas instaladas, 0 omitidas | ✅ |
| `deck-front-endpoint-doc` | 6 endpoints del OpenAPI 3.1 de FastAPI (GET, POST, PUT, DELETE, path anidado) | ⚠️ R1-02, R1-03 |
| `deck-front-core-make` | Core de `users/v2` (5 endpoints) y `roles/v2` (anidado) siguiendo la skill | ⚠️ R1-07 |
| `deck-front-endpoint-index` | 6 endpoints, 0 pending, 0 uncovered | ✅ |
| `deck-front-tooling` | Instalación, oxlint, prettier, test de arquitectura | ❌ R1-04, R1-05, R1-06, R1-08 |
| Violaciones sembradas | ternario, `console`, `any`, `max-depth`, comentarios, JSDoc mal puesto, 2 símbolos, nombre de archivo, capas, lib interna, export sin consumidor | ✅ todas detectadas |
| Playwright (`app/e2e/users.spec.ts`) | 9 casos: 4 felices (F-01..04) y 5 de ruptura (R-01..05) | 6 ✅ · 3 ❌ |

### Hallazgos

| ID | Sev | Dónde | Hallazgo |
| --- | --- | --- | --- |
| R1-01 | S3 | `deck-core-init` | Con un proyecto nuevo (sin `src/core/`), `paths.core` queda `null` y todo lo que depende del índice falla hasta volver a correr init. |
| R1-02 | S3 | `deck-front-endpoint-doc` | OpenAPI 3.1 (FastAPI) usa `examples: [..]`; se ignora, y la columna «Ejemplo» y el JSON de ejemplo quedan vacíos o en `0`/`""`. |
| R1-03 | S3 | `deck-front-endpoint-doc` | No se documentan las respuestas de error (`404`, `422`); `deck-front-core-make` no sabe qué errores maneja el endpoint. |
| R1-04 | S1 | `deck-front-tooling` | `typescript` se resuelve hoy a la versión 7, que no expone la API de compilador (`ts.SyntaxKind`); el test de arquitectura ni arrancaba. |
| R1-05 | S2 | `deck-front-tooling` | `vitest run` detectaba como tests las plantillas dentro de `.claude/skills/…/assets/`; además una skill no debe contener `*.test.*`. |
| R1-06 | S3 | `deck-front-core-make` | La plantilla `lib/api` no cumple la propia configuración de prettier (línea de 105 caracteres). |
| R1-07 | S2 | reglas + plantillas de core | La regla «el archivo se llama como su símbolo» la incumplían las propias plantillas: `list.mapper.ts` exporta `mapUsersList` y `usersView.store.ts` exporta `useUsersViewStore`. |
| R1-08 | S3 | `deck-front-tooling` | El chequeo de dependencias faltantes no incluía `@types/node` ni el parser; `tsc` falla en los tests de arquitectura. |
| R1-09 | S2 | vista de ejemplo / estándar | Doble clic rápido en «Crear usuario» crea dos usuarios: `isPending` llega tarde al segundo clic. Falta una regla. |
| R1-10 | S3 | estándar (F4.5) | Con el `retry` por defecto de React Query el aviso de error tarda ~7 s en aparecer. Falta fijar el default del proyecto. |
| R1-11 | — | test | R-02: `getByText` ambiguo (strict mode). Falla del test, no de la app: el texto hostil se muestra como texto y no se inyecta ningún `<img>`. |
| R1-12 | — | test | Los casos que fallan a mitad dejan datos de prueba en el backend; hay que limpiar en `afterEach`. |

### Arreglos de la ronda 1

| ID | Arreglo |
| --- | --- |
| R1-01 | `paths.core` es `src/core` por defecto aunque la carpeta no exista; sigue detectando `packages/common/src/core` |
| R1-02, R1-03 | El generador usa `example`/`examples[0]` (3.0 y 3.1), elige la variante no nula de `anyOf` y agrega la sección «Otras respuestas» |
| R1-04 | El test de arquitectura usa `oxc-parser` (misma familia que oxlint) en vez del compilador de TypeScript |
| R1-05 | Las plantillas del tooling son `*.tmpl`; `apply-tooling` quita el sufijo al copiar |
| R1-06 | La plantilla `lib/api` pasa prettier |
| R1-07 | Mappers `map<Cosa>.ts` y stores `use<Nombre>Store.ts`: el archivo se llama como su símbolo (reglas y plantillas actualizadas) |
| R1-08 | `missing` incluye `oxc-parser` y `@types/node` |
| R1-09 | Regla en `state-and-data.md`: bloqueo con `useRef` para mutaciones; la vista de ejemplo lo aplica |
| R1-10 | Regla: `QueryClient` con `retry: 1` |
| R1-11, R1-12 | Test corregido (`li span`) y limpieza en `afterEach` |

Re-ejecución: Playwright 9/9 ✅ · `tsc`, `oxlint`, `prettier` y test de arquitectura (6) ✅.

## Ronda 2 — escenarios adversos

Se ejecutaron contra proyectos vacíos, sin pasar por `deck-core-init` o rompiendo lo que deja instalado.

| Escenario | Qué se hizo | Resultado inicial |
| --- | --- | --- |
| S1a | Empezar por `endpoint-index` sin init ni config | ❌ R2-09 |
| S1b | Empezar por `endpoint-doc` sin init | ✅ usa `docs/endpoints` |
| S1c | Empezar por `front-rules` y `tooling` sin init | ✅ funcionan solas (`missing` lista lo que falta instalar) |
| S2a | `config.json` con JSON inválido y correr el índice | ❌ R2-05 |
| S2b | `config.json` inválido y correr init | ✅ lo reescribe |
| S2c | `settings.json` con comentarios y correr `install-reading` | ⚠️ R2-04 (no lo pisa, mensaje críptico) |
| S2d | Borrar un hook que `settings.json` aún referencia | ❌ R2-06 |
| S2e | `paths.core` apunta a una carpeta que no existe | ❌ R2-07 |
| S3a | Correr las skills desde un subdirectorio | ❌ R2-01 |
| S3b | OpenAPI/Swagger 2.0 | ❌ R2-02 |
| S3c | URL inalcanzable / JSON inválido | ✅ mensaje claro |
| S3d | Regenerar un doc con una nota manual | ❌ R2-03 |
| S3e | Service con path no literal (`Api.get(URL)`) | ❌ R2-08 |
| S3f | Test de arquitectura sin código en `src/` | ❌ R2-10 |

### Hallazgos

| ID | Sev | Dónde | Hallazgo |
| --- | --- | --- | --- |
| R2-01 | S2 | todas las skills con script | Desde un subdirectorio crean `.claude/` y `.haui-deck/` dentro de él. |
| R2-02 | S2 | `deck-front-endpoint-doc` | Un spec Swagger 2.0 genera un doc sin Body, sin avisar. |
| R2-03 | S2 | `deck-front-endpoint-doc` | Regenerar un doc pisa en silencio las notas manuales y cambia siempre la fecha. |
| R2-04 | S3 | `deck-core-init` | `settings.json` inválido (comentarios) da un error de JSON sin decir qué archivo ni qué hacer. |
| R2-05 | S3 | índice | `config.json` inválido: trazado de JSON crudo. |
| R2-06 | S2 | hooks | Si falta el archivo del hook, `settings.json` lo sigue ejecutando y Node falla con traza en cada edición. |
| R2-07 | S2 | índice | `paths.core` inexistente: 0 endpoints y todos los docs «sin cobertura», sin aviso. |
| R2-08 | S2 | índice | Un service con path no literal no entra al índice y nadie lo sabe. |
| R2-09 | S3 | índice | Sin init el índice se niega aunque `src/core` exista. |
| R2-10 | S2 | `deck-front-tooling` | Sin código en `src/` el test de arquitectura pasa en verde (vacío). |
| R2-11 | S3 | `deck-front-core-make` | Si no hay config, la skill manda a correr init en vez de usar los valores por defecto. |

### Arreglos de la ronda 2

| ID | Arreglo |
| --- | --- |
| R2-01 | Todos los scripts resuelven la raíz del proyecto: `CLAUDE_PROJECT_DIR`, o el ancestro con `.haui-deck`, o con `.git`, o el directorio actual |
| R2-02 | El generador rechaza todo lo que no sea OpenAPI 3.x con un mensaje que dice qué versión encontró |
| R2-03 | Al regenerar se conserva lo que haya bajo `## Notas`; si solo cambió la fecha no se reescribe (`unchanged`) |
| R2-04 | `settings.json` inválido: el error nombra el archivo y no se modifica nada |
| R2-05 | `config.json` inválido: mensaje claro en el índice |
| R2-06 | Los comandos de hook se ejecutan solo si el archivo existe (`if [ -f … ]; then node …; fi`); el formato antiguo se migra solo |
| R2-07 | `paths.core` inexistente: error explícito |
| R2-08 | El índice informa `unrecognized` (`archivo:línea`) para `Api.<método>(…)` con path no literal |
| R2-09, R2-11 | Sin config, el índice y `deck-front-core-make` usan `src/core` y `docs/endpoints` |
| R2-10 | Nuevo test `source-found`: falla si `ARCH_SRC` no tiene código |

Cobertura: 15 escenarios automatizados en `tests/front-rules/scenarios.test.mjs`. `pnpm test` del repo: 42 pruebas ✅.

## Ronda 3 — regresión completa y casos nuevos

Se reinstalaron las suits en la app con `npx skills add`, se volvió a aplicar todo y se repitió la batería completa. Casos nuevos: reset real del store al desmontar (botón «Alternar vista»), monorepo con dos raíces, `ARCH_SRC` inexistente o vacío, `DOMAIN.md` real de la vista con su hook, plantillas de `templates.md` contra prettier, y migración de hooks sobre una app que ya tenía el formato antiguo.

### Hallazgos

| ID | Sev | Dónde | Hallazgo |
| --- | --- | --- | --- |
| R3-01 | S3 | `deck-front-tooling` | La plantilla `source-found.test.ts.tmpl` no cumplía prettier. |
| R3-02 | S2 | `deck-front-tooling` | En monorepo, los imports entre paquetes por nombre (`@repo/ui/Button`) no se resuelven y todo export del paquete compartido salía como «sin consumidor». |
| R3-03 | S2 | `deck-core-init` | La migración del comando antiguo de hooks no se guardaba cuando no había hooks nuevos que agregar (solo escribía `settings.json` si `added > 0`). Era un fallo del arreglo R2-06; la prueba automática no lo cubría. |
| R3-04 | S3 | `deck-front-tooling` | `prettier --check src` marca `DOMAIN.md` (y marcaría `docs/endpoints/`): documentos generados que no vienen alineados. |
| R3-05 | S3 | `deck-front-core-make` | La plantilla `lib/api/index.ts` era un `.ts` real dentro de la skill (mismo problema que R1-05). |

### Arreglos

| ID | Arreglo |
| --- | --- |
| R3-01 | Plantilla formateada con prettier |
| R3-02 | Los exports de un paquete que otro importa por nombre se consideran consumidos (se lee `name` del `package.json` de cada raíz); sigue detectando huérfanos dentro del paquete que nadie importa |
| R3-03 | `settingsHooksMigrated` y escritura de `settings.json` también al migrar; prueba nueva con los tres hooks antiguos |
| R3-04 | `.prettierignore` en el tooling: `DOMAIN.md`, `docs/endpoints`, `.claude`, `.haui-deck` |
| R3-05 | Plantilla `lib/api/index.ts.tmpl`; el test del repo ahora recorre toda `suit/` en busca de `.ts`/`.tsx`/`*.test.*` sin `.tmpl` |

### Resultado de la regresión

| Prueba | Resultado |
| --- | --- |
| Repo: `pnpm test` (init 10, rules 5, endpoint-doc 6, endpoint-index 6, escenarios 16) | ✅ 43 |
| Playwright: 4 felices + 5 de ruptura contra FastAPI | ✅ 9/9 |
| `tsc --noEmit`, `oxlint src`, `prettier --check src tests e2e` | ✅ sin errores |
| Test de arquitectura (6 reglas + `source-found`) | ✅ 7/7 |
| Violaciones sembradas (12 tipos) | ✅ todas detectadas |
| Índice: 6 endpoints, 0 pending, 0 uncovered, 0 unrecognized | ✅ |
| Docs regenerados: 6 `written` la primera vez, 6 `unchanged` la segunda | ✅ |
| Monorepo (dos raíces) | ✅ |
| `ARCH_SRC` inexistente / vacío | ✅ falla con mensaje |
| `DOMAIN.md` de la vista: el hook bloquea editar hasta leerlo, y lo permite después | ✅ |
| Código de `templates.md` (7 bloques) contra prettier | ✅ |
| OpenSpec: `openspec validate --all` | ✅ 8/8 |

## Estado por skill

| Skill | Cómo se probó | Estado |
| --- | --- | --- |
| `deck-core-init` | 10 pruebas de config, 7 escenarios adversos, hooks con entrada real por stdin | ✅ |
| `deck-front-rules` | 5 pruebas, instalación y actualización en la app | ✅ |
| `deck-front-tooling` | Instalación en la app, 12 violaciones sembradas, monorepo, vacío | ✅ |
| `deck-front-endpoint-doc` | 6 pruebas, 6 endpoints de FastAPI (3.1), Swagger 2.0 rechazado, notas conservadas | ✅ |
| `deck-front-endpoint-index` | 6 pruebas, traza hook → vista, `unrecognized`, sin config | ✅ |
| `deck-front-core-make` | Claude siguió sus pasos sobre 6 endpoints reales y todo compiló con `tsc --strict`, pasó lint, prettier y arquitectura | ✅ (ver límites) |
| `deck-front-domain-doc` | Claude escribió el `DOMAIN.md` de la vista con la plantilla; el hook lo exige | ✅ (ver límites) |
| `deck-meta-review-skill` | Revisión mecánica de las 8 skills: nombre, descripción, tamaño, huella | ✅ |

## Límites de estas pruebas

- `deck-front-core-make` y `deck-front-domain-doc` son skills de instrucciones: las ejecutó Claude siguiendo su `SKILL.md`, no se invocaron con `/slash` en una sesión nueva de Claude Code. Falta esa pasada.
- Los hooks se probaron enviándoles por stdin el JSON que manda Claude Code, no dentro de una sesión real.
- No cubierto: Windows, Next.js, Preact, backends NestJS/Hono/Express/Django, autenticación en `Api`.
- El test de arquitectura no comprueba que exista el JSDoc de la API pública (solo que no haya JSDoc en lugares prohibidos).
- El borrado de un `.md` de regla a mano hace que `deck-front-rules` lo vuelva a crear en la siguiente ejecución.

## Cómo repetirlo

```bash
cd project/pruebas/mvp1/backend && .venv/bin/uvicorn main:app --port 8199      # backend (venv: python -m venv .venv && pip install fastapi uvicorn)
cd project/pruebas/mvp1/app && pnpm install && npx playwright install chromium
pnpm lint && pnpm format:check && pnpm test:arch && pnpm e2e                   # app
pnpm test                                                                       # en la raíz del repo
```

## Pendiente para otros MVPs

| Tema | Dónde queda |
| --- | --- |
| Toast al crear o eliminar y confirmación antes de eliminar (preguntas abiertas del `DOMAIN.md`) | F2.9 |
| Plantilla de `QueryClient` con `retry: 1` | F4.5 |
| Pasada Playwright estandarizada que genere `PLAYWRIGHT-TESTS.md`, `UI-UX-TASKS.md` y `BACKEND-AND-OTHER-ROLES-TASKS.md` (basada en `rpx-playwright`) | F3.7 |
| Prueba de las skills de instrucciones en una sesión nueva de Claude Code | siguiente pasada |

## Cambios posteriores al cierre (2026-12-24)

Después de cerrar las 3 rondas se revisaron las reglas con Fer y se ajustó el deck. Cada ajuste pasó por un change de OpenSpec (archivados en `openspec/changes/archive/`) y se repitió la batería. Lo que cambió respecto a lo que describe este informe:

| Área | Cambio |
| --- | --- |
| Frontera core/front | `deck-core-init` solo escribe `design` y `product` y conserva las claves de otras suits; los hooks de endpoints, `paths` y la regla `endpoint-trace.md` pasaron a `front` (`/deck-front-endpoint-index hook`) |
| Estructura | Estructura de ejemplo anotada al inicio de `architecture.md`; regla de ámbito (ancestro común más bajo), componente recursivo, bloque como unidad mínima, `src/hooks/`; vistas planas o por dominio |
| Componentes | Contrato de caja negra y 5 tipos (genérico, de app, común, de vista, de sección) |
| Imports | 6 alias fijos por ámbito (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`); nunca `../` |
| Pruebas | Un `__test__/` por carpeta, obligatorio en mappers, libs y hooks con lógica |
| Tamaño de carpeta | Aviso a 10 elementos, fallo a 20 |
| Test de arquitectura | Nuevas pruebas: capas con `hooks`, tamaño de carpeta, bloques, ámbito de las piezas, estilo de imports, pruebas obligatorias, componentes de app en 2+ vistas |
| i18n (adelantado del MVP2) | Skill `/deck-front-i18n`, regla `i18n.md`, `lib/i18n` y `useT` con `t.rich`; idioma guardado con zustand; `detect` y `htmlLang` |

### Estado actual de la batería

| Prueba | Resultado |
| --- | --- |
| Repo: `pnpm test` (init, rules, endpoint-doc, endpoint-index, escenarios, i18n) | ✅ 69 |
| App de ejemplo: `tsc`, `oxlint`, `prettier` | ✅ sin errores |
| App de ejemplo: vitest (18 archivos, incluye tipos y render del hook) | ✅ 40 |
| Test de arquitectura (15 pruebas, incluye textos literales) | ✅ |
| Playwright (flujo de usuarios, rupturas, cambio de idioma, `<html lang>`, detección) | ✅ 18 |
| `deck-front-i18n check` e índice de endpoints | ✅ al día |

### Hallazgos de este tramo

| Hallazgo | Dónde | Resolución |
| --- | --- | --- |
| La nueva regla de ámbito encontró un hook y un store mal ubicados en la propia app de ejemplo | arquitectura | Movidos a su sección |
| `vitest run` recogía los specs de Playwright | tooling | `include` explícito en la configuración y nota en el `SKILL.md` |
| Con TypeScript 7 el alias necesita `./` en `paths` | tooling | Documentado y avisado por `apply-tooling` |
| Una selección con `other` acepta cualquier valor; la prueba de tipos lo suponía al revés | i18n | Prueba y regla corregidas |
| La región `ZZ` no se rechazaba (CLDR: «Unknown Region») | i18n | Tratada en la validación |
| `persist` de zustand falla sin `localStorage` | i18n | Respaldo en memoria |
| Una corrección a mano que perdía un `{valor}` pasaba sin aviso; el `index.ts` podía no existir o quedar viejo; idiomas huérfanos sin aviso | i18n | `invalid`, `indexes` y `orphans` en `status`; comando `index`; `check` más estricto |
| Las plantillas instaladas no pasaban `prettier --check` en un proyecto nuevo | i18n | Plantillas sincronizadas con la versión formateada |

### Pendiente

- Probar `deck-front-core-make`, `deck-front-domain-doc` y `deck-front-i18n` ejecutadas por Claude con `/slash` en una sesión nueva.
- Next.js y render en servidor para el i18n (MVP4); idiomas de derecha a izquierda.
- Texto literal en el JSX con i18n activo: resuelto con el test `i18n-literals` (instalado por `/deck-front-i18n`); no cubre props personalizadas (`label="…"`).
