# endpoint: el contrato y las skills de endpoint

Cómo se genera lo que el [core](core.usage.md) consume: el contrato de cada endpoint (`docs/endpoints/`) y la skill `/deck-front-endpoint`, con un subcomando por paso (`init`, `doc`, `core`, `index`). Las decisiones están en la tabla "Para decidir" de [`core.usage.md`](core.usage.md), sección 12.

## 1. El contrato

`docs/endpoints/config/v2/company/{companyId}/plants/plants.get.md` (la ruta sigue `docs/endpoints/<servicio>/<versión>/<path sin versión>/<último>.<método>.md`). Se genera desde el spec OpenAPI; no se inventan campos que no estén aquí. Tiene que dejar claro **qué endpoint es, qué enviamos (output), qué recibimos (input) y qué errores da** (con su mensaje):

````md
> Fuente: https://test-api-config.rupertx.ai/openapi.json · Generado: 2026-12-26 14:32:05

# [GET] /v2/company/{companyId}/plants

| Campo | Valor |
| :--- | :--- |
| **Servicio** | config |
| **Versión** | v2 |
| **Método y path** | `GET /v2/company/{companyId}/plants` |
| **Seguridad** | Bearer |
| **Operation ID** | listPlants |

Lista las plantas de una empresa.

## Output (lo que enviamos)

### Query
(sin parámetros)

### Path

| Campo | Tipo | Req | Valores / reglas | Descripción | Ejemplo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `companyId` | integer | Sí | mín. 1 | Id de la empresa | `1` |

### Body
(un GET no tiene body)

## Input (lo que recibimos)

### [200] OK

**Content-Type:** `application/json`

| Campo | Tipo | Nulo | Valores / reglas | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `success` | boolean | No |  | Si la operación salió bien |
| `message` | string | No |  | Mensaje del backend |
| `statusCode` | integer | No |  | Código HTTP |
| `data[].plantaId` | integer | No |  | Id de la planta |
| `data[].nombre` | string | No |  | Nombre |
| `data[].ubicacion` | string | No |  | Ubicación |
| `data[].estado` | integer | No | enum: `1` (active), `2` (inactive), `3` (maintenance) | Estado |

```json
{ "success": true, "message": "ok", "statusCode": 200, "data": [{ "plantaId": 1, "nombre": "Planta Norte", "ubicacion": "Lima", "estado": 1 }] }
```

## Errores

| Código | Cuándo | Mensaje del backend | Body |
| :--- | :--- | :--- | :--- |
| 401 | Token ausente o vencido | `Unauthorized` | `ErrorResponse` |
| 403 | Sin acceso a la empresa | `Forbidden resource` | `ErrorResponse` |
| 404 | La empresa no existe | `Company not found` | `ErrorResponse` |

### ErrorResponse

| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `statusCode` | integer | Código HTTP |
| `message` | string | Mensaje legible |
| `error` | string | Nombre del error |

````

Todo el contrato sale del spec. Si el backend quiere dejar un comentario, lo escribe en el OpenAPI (`summary`, `description`) y aparece en el párrafo bajo el título.

| Parte | De dónde sale en el spec |
| --- | --- |
| Fuente y fecha de generación (hasta el segundo) | la URL o archivo del spec y el reloj al generar |
| Servicio, versión, método y path | el argumento `--service` y el path (`/v2/…`) |
| Comentarios (el párrafo bajo el título) | `summary` y `description` de la operación |
| Tipo, requerido, descripción, ejemplo | `schema.type`, `required`, `description`, `example` |
| Valores / reglas | `enum` (y `x-enum-varnames` para los nombres), `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `default`, `format`, `nullable` |
| Input 200 | `responses.2xx` (también 201 y 204) |
| Errores: código y cuándo | cada `responses.4xx/5xx` y su `description` |
| Errores: mensaje | `example` del schema del error, o del `content`, o los `examples` con nombre |
| Body del error | el `$ref` del schema (se expande abajo) |

Lo importante para el core: el **enum** del contrato se convierte en `dictionary.ts` (`active`, `inactive`, `maintenance` y su valor del backend) y los **errores** con body conocido en un tipo `ApiError<ErrorResponse>` para que la vista lea `error.body.message`. Si el enum es numérico, los nombres salen de `x-enum-varnames` (o de la descripción, como arriba); si el contrato no los trae, la skill los pregunta, no los inventa.

La **Content-Type** de la respuesta decide la acción de un GET que devuelve un archivo (`file`, `arrow`, `gzip`; ver [core.usage.md](core.usage.md), sección 2).

**Los mismos nombres en el contrato y en el core, siempre**: `input` es lo que entra del backend al front y `output` es lo que enviamos del front al backend.

| En el contrato (`docs/endpoints/`) | En el core | Archivo |
| --- | --- | --- |
| `## Output` (Query, Path, Body) | `XOutput` → `XOutputMapped` | `output.type.ts` · `output.mapper.ts` |
| `## Input` (`[200]`) | `XInput` → `XInputMapped` | `input.type.ts` · `input.mapper.ts` |

Los errores (`## Errores`) también los envía el backend, pero no pasan por un mapper: llegan como `ApiError`.

### Qué cambió en el generador

El generador (`make-endpoint-doc.mjs`) ya produce el contrato de arriba (F4.23). La tabla compara con lo que hacía antes; lo único que sigue pendiente es leer el spec en YAML:

| Parte | Hoy | Debe quedar |
| --- | --- | --- |
| Fecha de generación | `2026-12-26` | `2026-12-26 14:32:05` (fecha, hora, minuto y segundo) |
| Método, path, seguridad, tags, operation id, content-type | Ya está | Igual |
| Parámetros de path, query y body con tipo, descripción, ejemplo y requerido | Ya está | Igual |
| Enum con sus valores | Ya está | Igual |
| Encabezados de las dos partes | `Parámetros de URL`, `Parámetros de consulta`, `Cuerpo` y `Respuesta` sueltos | `## Output` (Query, Path, Body) e `## Input` (respuestas 2xx) |
| Input 2xx con tabla y ejemplo | Ya está | Igual |
| Errores: código, descripción y schema | Ya está | Igual |
| Mensaje del backend por error | No sale | Leer `example` / `examples` del error |
| Reglas (`minimum`, `maxLength`, `pattern`, `default`, `format`) | No salen | Columna «Valores / reglas» |
| Versión | Solo en la ruta | Campo propio en la cabecera |
| Párrafo de comentarios (`summary` + `description`) | Solo el título | Párrafo completo bajo el título |
| Regeneración sin cambios | No reescribe si solo cambió la fecha | Ignorar toda la línea `> Fuente … Generado …` (con la hora cambiaría siempre) |

## 2. La skill de endpoint

### Los subcomandos

Una sola skill, `/deck-front-endpoint <subcomando>`; sin subcomando, o con uno desconocido, muestra `[init | doc | core | index]` y no adivina.

| Paso | Subcomando | Argumentos | Qué hace |
| --- | --- | --- | --- |
| 1 | `init` | `[hook] \| [enlace…] \| [alias enlace]…` | Registra los servicios (`services:` en `config.yaml`) con alias y spec OpenAPI; `hook` instala el que refresca `queries.yml` |
| 2 | `doc` | `<servicio> <path> [path …] [--url <spec>]` | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` (el contrato) |
| 3 | `core` | `<servicio> <ruta> [método] \| <ruta del doc .md>` | Doc de un endpoint → `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/` |
| — | `index` | `[find <texto> \| pending \| uncovered \| check]` | Traza core ↔ docs ↔ vistas (`queries.yml`); no genera código |

El código vive en `suit/front/deck-front-endpoint/` (`SKILL.md` solo reparte; cada subcomando tiene su `references/<subcomando>.md`). El catálogo completo de skills del deck (core, front y meta) está en el [README](../../README.md#catálogo-en-el-orden-en-que-se-usan-y-se-leen).

### El orden

```bash
/deck-front-endpoint init                              # 1. registra los servicios en config.yaml
/deck-front-endpoint doc  config /v2/company/{companyId}/plants          # 2. genera el contrato (.md)
/deck-front-endpoint core config /v2/company/{companyId}/plants          # 3. genera la carpeta de core/ desde ese contrato
```

### `/deck-front-endpoint init`: cómo funciona

Se ejecuta sin argumentos (o con los enlaces). Pide los enlaces, busca el spec de cada uno, les pone un alias y pregunta antes de guardar.

**1. Entrada.** Acepta cualquier cantidad de argumentos y detecta qué le diste:

```bash
/deck-front-endpoint init                                                  # sin argumentos: pregunta qué enlaces agregar
/deck-front-endpoint init https://api.agne.com/docs                        # un enlace: propone el alias
/deck-front-endpoint init https://api.agne.com/docs https://api.acme.com/billing/docs   # varios enlaces
/deck-front-endpoint init agne https://api.agne.com/docs                   # alias + enlace: usa tu alias
/deck-front-endpoint init agne https://api.agne.com/docs config https://test.acme.com/config/docs   # varios pares
/deck-front-endpoint init '{ "agne": "https://api.agne.com/docs" }'        # JSON
```

| Lo que pasas | Qué hace la skill |
| --- | --- |
| Nada | Pregunta «¿Qué enlaces deseas agregar?» y espera que pegues enlaces (uno por línea) o un JSON |
| Un texto que empieza con `http` o es una ruta de archivo | Es un enlace: le propone el alias |
| Un texto sin `http` seguido de un enlace | Es un alias: usa ese |
| Un JSON `{ alias: enlace }` | Los alias ya vienen dados |
| Mezcla (unos con alias y otros sin) | Respeta los que traen alias y propone el resto |

Un alias que tú das se respeta, pero igual aparece en la tabla de confirmación (paso 4) por si quieres cambiarlo.

**2. Búsqueda del spec.** Por cada enlace la skill encuentra el OpenAPI JSON (la página de Swagger UI o Scalar, o el spec directo) con la misma búsqueda que ya hace `endpoint-doc`, y comprueba que sea OpenAPI 3.x.

**3. Alias.** Si el enlace no trae alias, la skill lo propone:

| Enlace | Alias propuesto | De dónde sale |
| --- | --- | --- |
| `https://api.agne.com/docs` | `agne` | el host sin `api.`, `www.` ni la extensión |
| `https://test-grouper.acme.com/config/docs` | `config` | el último segmento del path antes de `docs` |
| `https://api.acme.com/billing/openapi.json` | `billing` | el último segmento del path antes del archivo |

Si no sale nada claro usa el `info.title` del spec. Un alias repetido recibe un sufijo y se avisa. El alias es también la carpeta (`docs/endpoints/agne/`).

**4. Confirmación.** Antes de escribir muestra todo junto y pregunta:

```text
Encontré 3 servicios. ¿Los alias son correctos?

| Alias  | Spec                                            | Título         |
| agne   | https://api.agne.com/openapi.json               | Agne API       |
| config | https://test-grouper.acme.com/config/openapi.json | Grouper Config |
| billing| https://api.acme.com/billing/openapi.json       | Billing        |

Responde "sí" para guardarlos, o dime qué alias cambiar.
```

Si dice sí, se guardan tal cual. Si cambia alguno, se muestra la tabla otra vez.

**5. Resultado.** Escribe `services:` en `.haui-deck/config.yaml` (la skill es la dueña; `/deck-core-init` no lo toca):

```yaml
services:
  agne:
    spec: https://api.agne.com/openapi.json
  config:
    spec: https://test-grouper.acme.com/config/openapi.json
  billing:
    spec: https://api.acme.com/billing/openapi.json
```

Se guarda la URL **del spec** que encontró, no la de la página, para que `endpoint-doc` no tenga que buscarla otra vez.

El core es `paths.core` (lo escribe `/deck-core-init`; `init` solo lo lee y elimina el `core:` de raíz de un config antiguo). En un monorepo (`pnpm-workspace.yaml`) defines `paths.core` a mano (`packages/common/src/core`) antes de `init`. Las rutas de los `queries.yml` son desde la raíz del repo.

| Caso | Qué hace |
| --- | --- |
| Un enlace no responde o no es OpenAPI 3.x | Lo lista con el motivo, no lo guarda y sigue con los demás |
| El alias ya existe en `services:` | Pregunta si lo sobrescribe |
| La URL lleva una clave o token | Avisa y no la guarda en el YAML (se versiona) |
| 10 enlaces | Una sola tabla de confirmación para los 10 |

`endpoint-doc` busca el spec del servicio en `services:`; si se le pasa una URL, esa manda. `/deck-front-endpoint index` sigue aparte: lo corre el hook al editar `core/`.

### `/deck-front-endpoint doc`: cómo se le pasa el endpoint

Con el servicio registrado, solo el alias y los paths, tal como están en el spec (con la versión):

```bash
/deck-front-endpoint doc config /v2/users/list                        # un endpoint, todos sus verbos
/deck-front-endpoint doc config /v2/users/list /v2/users/{id}         # varios paths
/deck-front-endpoint doc config /v2/users/{id} --method get,put       # solo algunos verbos
```

| Caso | Qué hace |
| --- | --- |
| El alias está en `services:` | Usa su `spec` |
| El alias no está | Avisa y sugiere `/deck-front-endpoint init` |
| El path no coincide letra por letra con el spec | Lo lista como no encontrado y no inventa nada |

La salida va a `docs/endpoints/config/v2/users/list/list.get.md`.

**También acepta un enlace directo**, sin registrar nada: para un backend de otra persona, un puerto local, un túnel (ngrok) o un archivo.

```bash
/deck-front-endpoint doc https://api.otra-empresa.com/docs  externo  /v2/orders/list
/deck-front-endpoint doc http://localhost:3000/docs         local    /v2/users/list
/deck-front-endpoint doc https://a1b2.ngrok-free.app/docs   demo     /v2/users/list
/deck-front-endpoint doc ./openapi.json                     local    /v2/users/list
```

| Si pasas | Qué pasa |
| --- | --- |
| Enlace + nombre de servicio + paths | Genera el contrato en `docs/endpoints/<nombre>/…` usando ese enlace; no toca `config.yaml` |
| Enlace sin nombre de servicio | Pregunta el nombre (se necesita para la carpeta; no lo adivina) |
| Página de Swagger UI, Scalar o el spec directo | Encuentra el spec solo; con ngrok envía la cabecera que salta su aviso |
| Un enlace que no responde o no es OpenAPI 3.x | Lo dice con el motivo y no escribe nada |

Un enlace temporal (ngrok, `localhost`) sirve para generar, pero no se guarda en `services:`: si algún día quieres dejarlo fijo, lo registras con `/deck-front-endpoint init`. En la cabecera del contrato queda `Fuente: <enlace>`, así se sabe de dónde salió.

### De dónde sale el contrato

El `.md` es el único contrato que lee `/deck-front-endpoint core`; da igual qué documentación tenga el backend. `/deck-front-endpoint doc` lo genera desde el **spec OpenAPI**, no desde la página que lo muestra (Swagger UI, Scalar, Redoc y demás solo son visores del mismo spec).

```bash
/deck-front-endpoint doc https://api.acme.com/docs users /v2/users/list          # página de Swagger UI
/deck-front-endpoint doc https://api.acme.com/openapi.json users /v2/users/list  # el spec directo
/deck-front-endpoint doc ./openapi.json users /v2/users/list                     # archivo local
```

| Fuente | Hoy | Propuesta |
| --- | --- | --- |
| Spec OpenAPI 3.x en JSON (URL o archivo) | Sí | Sí |
| Página de Swagger UI (Nest, FastAPI, Hono, Express, Django) | Sí: prueba `-json`, `/openapi.json` y `/docs-json` | Sí |
| Página de Scalar o Redoc (usan OpenAPI) | Solo con la URL directa del spec; la página no se detecta | Agregar las rutas habituales del spec (`/openapi.json`, `/openapi.yaml`, `/api-json`) |
| Spec en YAML | No (solo JSON) | Sí: un lector YAML mínimo, como el de `config.yaml` |
| Swagger 2.0 | Rechazado con un aviso | Conversión a 3.x, o seguir rechazando |
| Sin spec (solo un Postman, un `.md` a mano) | No | Fuera de alcance: se escribe el `.md` con el mismo formato a mano |

### `/deck-front-endpoint core`: cómo decide la carpeta y los nombres

Lee el contrato (`.md`) y crea la carpeta del endpoint en `core/`. La regla de carpetas, acciones y nombres está en [core.usage.md](core.usage.md), sección 2; esto es lo que hace la skill con ella:

```text
1. Busca el endpoint (servicio + método + path) en los queries.yml
   ├─ ya existe → reusa su carpeta y conserva sus nombres
   └─ no existe → deriva la carpeta del path (una carpeta por palabra, acción por método)
2. ¿La carpeta ya la usa OTRO endpoint, o no hay acción clara?
   ├─ no → genera los archivos
   └─ sí → se detiene, muestra el choque, propone un nombre y pregunta
3. Genera: dictionary, input/output (tipos y mappers), service, options + query (o mutation), invalidate
4. Corre endpoint-index (queries.yml)
```

```text
Choque en core/config/company/v2/plants/metrics/list.get/
  GET …/plants/{plantId}/metrics   ← el que quieres generar (lleva {plantId})
  GET …/plants/metrics             ← ya existe

Propuesta: list-by-plant.get/    ¿Sí, o prefieres otro nombre?
```

- Nunca sobrescribe una carpeta de otro endpoint.
- El nombre propuesto sale del param que se quitó (`plantId` → `plant`, `diamond_id` → `diamond`): `list-by-plant`, `detail-by-diamond`. Un borrado masivo propone `remove-many`; uno por lote `update-many`.
- Los nombres de hook, service y tipos son mecánicos (`use` + acción + último segmento) y no se preguntan: renombrar un identificador no mueve carpetas.
- Un GET que devuelve un archivo genera `mutation.ts` (la descarga es bajo demanda) si es `file`, y una query normal si es `arrow` o `gzip` (son datos); el service pone el `responseType` (`blob` o `arraybuffer`).
