# front-rules Specification

## Purpose

Instalar las reglas estándar del frontend (F1.1–F1.6) en `.claude/rules/` de un proyecto sin pisar lo que el usuario editó.

## Requirements

### Requirement: Instalar las reglas del deck
El sistema SHALL copiar cada archivo de `assets/rules/*.md` de la skill `deck-front-rules` a `.claude/rules/` del proyecto y registrar su hash en `.claude/rules/.haui-deck.json`.

#### Scenario: Primera instalación
- **WHEN** se ejecuta `apply-rules.mjs` en un proyecto sin `.claude/rules/`
- **THEN** cada regla queda en `.claude/rules/<nombre>.md` con estado `created`

#### Scenario: Re-ejecución sin cambios
- **WHEN** se ejecuta de nuevo sin cambios en el deck ni en el proyecto
- **THEN** cada regla queda con estado `unchanged`

### Requirement: No pisar ediciones locales
El sistema MUST NOT sobrescribir una regla cuyo contenido difiere del hash registrado, salvo con `--force`.

#### Scenario: Regla editada a mano
- **WHEN** el usuario editó `.claude/rules/code-quality.md` y el deck trae una versión nueva
- **THEN** el estado es `skipped` y el archivo conserva la edición

#### Scenario: Archivo previo no instalado por el deck
- **WHEN** existe `.claude/rules/commits.md` que el deck nunca instaló y su contenido difiere
- **THEN** el estado es `skipped`

#### Scenario: Actualización de una regla intacta
- **WHEN** el deck cambia una regla que el usuario no editó
- **THEN** el estado es `updated` y el archivo recibe la versión nueva

### Requirement: Carga por ruta
Las reglas de arquitectura, estado y core SHALL declarar `paths:` en su frontmatter para cargarse solo al editar los archivos que corresponden; `code-quality` y `commits` SHALL cargarse siempre. En un Turborepo (`workspace` en `.haui-deck/config.yaml`) `apply-rules.mjs` SHALL reescribir esos `paths:` con el prefijo de cada app de `workspace.apps` y de `packages.core`.

#### Scenario: Regla de core
- **WHEN** se edita un archivo fuera de `core/`
- **THEN** `core.md` no se carga

#### Scenario: Globs de Turborepo
- **WHEN** `workspace.apps` tiene `web: apps/web` y `admin: apps/admin`, `packages.core` es `packages/core` y se ejecuta `apply-rules.mjs`
- **THEN** `.claude/rules/architecture.md` declara `apps/web/src/**/*.{ts,tsx}`, `apps/admin/src/**/*.{ts,tsx}` y `packages/core/src/**/*.{ts,tsx}`, y `core.md` solo `packages/core/src/**/*.{ts,tsx}`

### Requirement: Componentes de app
La regla de arquitectura SHALL definir `components/app/<Nombre>/` para componentes que conocen la app, se usan en 2 o más vistas, agrupan componentes genéricos y pueden tener hooks, store y acceso a `core`, y SHALL indicar que un componente usado por una sola vista vive en `views/<feature>/components/`.

#### Scenario: Componente de una sola vista
- **WHEN** un componente solo lo usa `views/orders`
- **THEN** la regla indica `views/orders/components/`

#### Scenario: Componente de dos vistas
- **WHEN** un componente que usa `core` y un store lo usan `views/orders` y `views/reports`
- **THEN** la regla indica `components/app/<Nombre>/`

### Requirement: Contrato de caja negra
La regla de arquitectura SHALL establecer que todo componente es una caja negra: el padre solo conoce sus props y lo que pinta o devuelve por callbacks, sin depender de los hooks, queries o store internos del componente.

#### Scenario: Componente con query interna
- **WHEN** un componente usa una query internamente
- **THEN** el padre solo le pasa las props de su contrato y no reproduce esa query

### Requirement: Glosario de tipos de componente
La regla SHALL definir cinco tipos —genérico, de app, común, de vista y de sección— con su ubicación, dónde se usan y qué pueden conocer, y SHALL indicar cuándo un componente sube o baja de tipo.

#### Scenario: Componente usado por dos secciones
- **WHEN** un componente de sección pasa a usarlo una segunda sección de la misma vista
- **THEN** la regla indica moverlo a `views/<feature>/components/common/`

#### Scenario: Componente usado por dos vistas que conoce la app
- **WHEN** un componente común pasa a usarlo una segunda vista y usa `core` o un store
- **THEN** la regla indica moverlo a `components/app/`

### Requirement: Regla de traza de endpoints
`deck-front-rules` SHALL instalar `endpoint-trace.md`, que indica usar `endpoint-find.mjs` para consultar la traza, no abrir completos `index.yml` ni `pending.yml`, y tratar el `.md` del endpoint como contrato.

#### Scenario: Instalación
- **WHEN** se ejecuta `apply-rules.mjs` en un proyecto nuevo
- **THEN** `.claude/rules/endpoint-trace.md` queda creado

### Requirement: Regla de ámbito
La regla de arquitectura SHALL establecer que todo componente, bloque, hook, lib o store vive en el ancestro común más bajo de quienes lo usan, con una escalera de ámbitos (proyecto, vista, componente, bloque) y ejemplos de su ubicación.

#### Scenario: Hook usado por una sola sección
- **WHEN** un hook de una vista solo lo usa una de sus secciones
- **THEN** la regla indica moverlo a `<sección>/hooks/`

#### Scenario: Hook usado por dos vistas
- **WHEN** un hook lo usan dos vistas
- **THEN** la regla indica `src/hooks/`

### Requirement: Anatomía de componente y bloque
La regla SHALL definir el componente como carpeta con `index.tsx` y, opcionalmente, `components/` recursivo, `blocks/`, `hooks/`, `lib/` y `store/`, y el bloque como unidad mínima (archivo o carpeta con `hooks/`, `lib/`, `store/`) que no contiene componentes ni bloques y pertenece a un solo componente.

#### Scenario: Bloque que necesitan dos componentes
- **WHEN** dos componentes hermanos necesitan el mismo bloque
- **THEN** la regla indica subirlo como componente

### Requirement: Estilo de imports
La regla de arquitectura SHALL establecer `./` para lo que vive dentro de la misma carpeta de componente y, al cruzar ámbitos, uno de 6 alias fijos por ámbito (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`), sin alias por vista, y prohibir `../`, con ejemplo de cada caso.

#### Scenario: Import entre ámbitos
- **WHEN** un componente importa `lib/api`
- **THEN** la regla indica `@lib/api` y no una ruta con `../`

### Requirement: Política de pruebas
`code-quality.md` SHALL fijar que los tests son obligatorios para mappers, libs y hooks con lógica y que los flujos de pantalla se cubren con Playwright; la ubicación de las pruebas (un `__test__/` por carpeta, no un archivo de test por archivo) SHALL estar en `architecture-base.md` y `code-quality.md` SHALL remitir a ella.

#### Scenario: Ruta de la prueba de un mapper
- **WHEN** existe `src/core/config/users/v1/list.get/input.mapper.ts`
- **THEN** su prueba está en `src/core/config/users/v1/list.get/__test__/input.mapper.test.ts`

### Requirement: Validación con Zod
`code-quality.md` SHALL limitar la validación con Zod a las entradas del usuario y del entorno (formularios, parámetros de URL, `localStorage`, variables de entorno) y a APIs de terceros, y establecer que las respuestas del backend propio se tipan desde el `.md` del endpoint sin validarse en ejecución.

#### Scenario: Respuesta del backend propio
- **WHEN** un service consume un endpoint del backend propio
- **THEN** la respuesta se tipa con `Output` y no se parsea con Zod

### Requirement: Estructura de ejemplo al inicio
`architecture.md` SHALL comenzar con una estructura de ejemplo anotada de un proyecto completo, con el motivo de cada carpeta o archivo clave, y SHALL ser el único árbol de ejemplo del documento.

#### Scenario: Primer contenido
- **WHEN** se abre `architecture.md`
- **THEN** la primera sección es «Estructura de ejemplo» con el árbol anotado

### Requirement: Vistas planas o por dominio
La regla SHALL establecer que las vistas son planas por defecto y se agrupan por dominio solo cuando 2 o más vistas pertenecen al mismo dominio.

#### Scenario: Una vista suelta
- **WHEN** un dominio tiene una sola vista
- **THEN** la vista vive en `views/<feature>/` sin carpeta de dominio

### Requirement: Esquemas de formulario
`code-quality.md` SHALL fijar que el esquema Zod de un formulario vive en `schema.ts` junto al componente, exporta `schema` y su tipo inferido.

#### Scenario: Formulario con esquema
- **WHEN** un componente tiene un formulario validado
- **THEN** su esquema está en `schema.ts` en la carpeta del componente

### Requirement: Libs de piezas independientes
`code-quality.md` SHALL establecer que una librería de piezas independientes (los validadores) tiene un archivo por pieza con su nombre y un `index.ts` que las reexporta, y que las demás libs propias son clases estáticas.

#### Scenario: Validadores
- **WHEN** existen `lib/validate/email.ts` y `lib/validate/phone.ts`
- **THEN** se importan con `import { email, phone } from '@lib/validate'` y el bundler descarta los no usados

### Requirement: Estilos en un CSS general
La estructura de ejemplo SHALL mostrar `src/styles/globals.css` (Tailwind, tokens y base) y `src/styles/variants/<nombre>.css` como único lugar de CSS general, sin un CSS por componente.

#### Scenario: Variante visual
- **WHEN** se agrega la variante `periodo`
- **THEN** vive en `src/styles/variants/periodo.css` y cambia los tokens

### Requirement: Regla de i18n opcional
`deck-front-rules` SHALL instalar `i18n.md`, que establece que aplica solo si existe `src/i18n/config.ts`, que entonces ningún texto de interfaz va literal en el JSX, que el diccionario vive por ámbito en `<ámbito>/i18n/<locale>.locale.ts` (los textos del componente raíz en `src/i18n-app/`) con el idioma por defecto como fuente, que `useT()` no recibe argumentos y que las claves llevan el prefijo de la carpeta dueña.

#### Scenario: Sin configuración
- **WHEN** no existe `src/i18n/config.ts`
- **THEN** la regla indica que el texto va directo en el JSX

#### Scenario: Con configuración
- **WHEN** existe `src/i18n/config.ts` con `locales: ['es', 'en']`
- **THEN** la regla exige `es.locale.ts` escrito por el usuario y `en.locale.ts` generado

### Requirement: Formas de valor del diccionario
La regla SHALL definir cuatro formas: texto, inserción de valores con `{nombre}` repetible, selección por valor exacto con `other`, y reglas numéricas con operadores `=`, `<`, `<=`, `>`, `>=` evaluadas de arriba hacia abajo con `{value}` y `other`.

#### Scenario: Regla numérica
- **WHEN** `items` define `=0`, `=1` y `>10`
- **THEN** `t('items', 0)` usa el texto de `=0` y `t('items', 12)` el de `>10`

### Requirement: Carga de idiomas
La regla SHALL establecer que el idioma principal se incluye en el bundle y los demás se cargan bajo demanda.

#### Scenario: Cambio de idioma
- **WHEN** el usuario cambia a `en`
- **THEN** `en.locale.ts` se carga en ese momento

### Requirement: Componente raíz con diccionario propio
`i18n.md` SHALL indicar que no hay un diccionario global compartido y que el componente raíz tiene el suyo en `src/i18n/`.

#### Scenario: Texto de App
- **WHEN** `App` tiene un texto de interfaz
- **THEN** vive en `src/i18n/es.locale.ts`

### Requirement: Carga de i18n sin parpadeo
`i18n.md` SHALL establecer que `createI18n` recibe los `loaders` de `generated.ts`, que `setLocale` carga el idioma nuevo antes de cambiar y que `main.tsx` espera `i18n.ready()` antes de pintar dentro del `I18nProvider`.

#### Scenario: Arranque
- **WHEN** se lee la regla
- **THEN** incluye el ejemplo de `main.tsx` con `i18n.ready()` y `I18nProvider`

### Requirement: Regla de t.rich
`i18n.md` SHALL describir `t.rich(clave, datos, renderers)` con su ejemplo: renderer por variable, uso en cada aparición, variable sin renderer como texto y retorno como nodo de React.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** incluye el ejemplo de `t.rich` con un renderer en negrita

### Requirement: Claves detect y htmlLang
`i18n.md` SHALL documentar las opciones `detect`, `htmlLang`, `resolve`, `persist` y `onError` de `createI18n`, su valor por defecto y su efecto.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** una tabla describe las opciones de `createI18n`

### Requirement: Regla de textos literales
`i18n.md` SHALL describir qué no puede ir literal en el JSX con una tabla de ejemplos que fallan y su forma correcta, y marcar el test `i18n-literals` como pendiente.

#### Scenario: Lectura
- **WHEN** se lee `i18n.md`
- **THEN** incluye la tabla de lo que se revisa

### Requirement: Estructura de ejemplo con i18n
La estructura de ejemplo de `architecture.md` SHALL mostrar `src/i18n/` (`config.ts`, `generated.ts`, `locale.map.ts`, `actions/`), `src/i18n-app/` y la carpeta `i18n/` de una vista, y SHALL incluir los alias `@i18n/*` e `@i18n-app/*`.

#### Scenario: Lectura del árbol
- **WHEN** se abre `architecture.md`
- **THEN** el árbol incluye `src/i18n/`, `src/i18n-app/` y los dos alias

### Requirement: Diccionario por vista
`i18n.md` SHALL establecer que la unidad de traducción es lo que viaja junto: el diccionario vive en la vista y es compartido por sus secciones con claves agrupadas por sección, y solo los componentes de app y comunes llevan el suyo; las secciones nunca tienen `i18n/` propio.

#### Scenario: Claves de una vista
- **WHEN** una vista tiene las secciones `Header` y `List`
- **THEN** sus claves son `header.title` y `list.empty` en `views/<feature>/i18n/`

### Requirement: Vistas anidadas
La regla SHALL definir una vista como una carpeta de `views/` con `index.tsx`, que una carpeta sin `index.tsx` solo agrupa (dominio), que una vista puede tener vistas hijas con su propio `index.tsx` y la misma estructura hasta 4 niveles bajo `views/`, que lo compartido por una vista y sus hijas vive en la padre y que cada vista cuenta como una a efectos de los componentes de app.

#### Scenario: Vista hija
- **WHEN** existe `views/products/detail/index.tsx`
- **THEN** `detail` es una vista hija de `products` con su propia estructura

#### Scenario: Nivel máximo
- **WHEN** una ruta tiene 5 niveles bajo `views/`
- **THEN** la regla la considera fuera del máximo

### Requirement: Instancia con estado y rol de mapa
`code-quality.md` SHALL admitir como excepción a «libs = clases estáticas» la instancia con estado que devuelve `createI18n`, y `*.map.ts` como nombre de rol de un mapa de presentación; `state-and-data.md` SHALL admitir el store vanilla dentro de una lib.

#### Scenario: Lectura
- **WHEN** se leen las reglas
- **THEN** la excepción y el rol `*.map.ts` están documentados

### Requirement: Estructura del core por servicio
`core.md` SHALL fijar `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/` con el alias de `services:` como primera carpeta, una carpeta por palabra del path sin versión ni parámetros, y los archivos fijos `input.type`, `input.mapper`, `output.type`, `output.mapper`, `dictionary`, `service`, `options`, `query` o `mutation` e `invalidate`; con `shared/keys.ts`, `queries.yml` e `index.ts` en cada carpeta con endpoints.

#### Scenario: Ruta de un GET de lista
- **WHEN** el servicio `config` expone `GET /v2/company/{companyId}/plants`
- **THEN** `core.md` indica la carpeta `core/config/company/v2/plants/list.get/`

#### Scenario: Dos backends, misma ruta
- **WHEN** `config` y `datamgt` exponen `/v1/users`
- **THEN** viven en `core/config/users/v1/` y `core/datamgt/users/v1/`

### Requirement: Acciones del core
`core.md` SHALL listar las acciones `list`, `single`, `detail`, `create`, `update`, `remove`, `exists` y las de formato (`file`, `arrow`, `parquet`, `gzip`, `ndjson`, `text`, `html`, `xml`), y SHALL ordenar detener y preguntar cuando dos endpoints den la misma carpeta.

#### Scenario: Objeto sin id
- **WHEN** un GET sin `{id}` final devuelve un objeto
- **THEN** la acción es `single`, no `detail`

### Requirement: Reintentos y fases de vista
`core.md` y `state-and-data.md` SHALL establecer que los reintentos viven en React Query (`@haui-ju/query`), solo en el navegador, y que el estado de una vista sale de `useQueryFeedback`.

#### Scenario: Axios
- **WHEN** se lee `core.md`
- **THEN** dice que axios no reintenta

### Requirement: Reglas en Turborepo
Las reglas SHALL instalarse en `.claude/rules/` de la raíz del monorepo con los globs bajo la carpeta de código de cada app (`<app>/src/**`; una app con `app/` en su raíz y sin `src/` se rechaza con el paso a seguir y no se escribe nada); al agregar una app y volver a ejecutar, SHALL actualizar los globs (`updated`) sin pisar una regla editada a mano (`skipped`); las reglas sin `paths:` SHALL copiarse sin cambios. Sin `packages.core` SHALL imprimir `{ missing, suggestion }` y no escribir nada.

#### Scenario: App nueva
- **WHEN** se agrega `docs: apps/docs` (con `src/`) a `workspace.apps` y se repite
- **THEN** `architecture.md` sale `updated` e incluye `apps/docs/src/**/*.{ts,tsx}`

#### Scenario: App sin src
- **WHEN** `apps/web` tiene `app/` en su raíz y no `src/`
- **THEN** el comando falla con un mensaje que explica mover `app/` a `src/app/` y ajustar los alias del `tsconfig`, y no existe `.claude/rules/`

#### Scenario: Regla editada
- **WHEN** el usuario editó `core.md` y se repite
- **THEN** `core.md` sale `skipped`

#### Scenario: Sin packages.core
- **WHEN** hay `workspace` y falta `packages.core`
- **THEN** el comando falla con `missing: "core"` y no existe `.claude/rules/`

### Requirement: rutas aprobadas y errores de escritura
`apply-rules.mjs` SHALL exigir las rutas aprobadas (`paths.approved`, o `packages.approved` en un Turborepo) con la guía fija `/deck-core-init` y `/deck-core-init approve`, y no escribir nada si faltan. Si una regla no se puede escribir, MUST seguir con las demás, dejar el manifiesto coherente con lo escrito y salir con 1 y un JSON `{ "ok": false, "errors", "written" }`.

#### Scenario: rutas sin aprobar
- **WHEN** `paths.approved` es `false`
- **THEN** sale 1 con un JSON de error y no existe `.claude/rules/`

#### Scenario: regla de solo lectura
- **WHEN** una regla existente no se puede sobrescribir
- **THEN** `written` marca esa regla como `error`, las demás como escritas y el manifiesto tiene el hash de lo que quedó en disco
