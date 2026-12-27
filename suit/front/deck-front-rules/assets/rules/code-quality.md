# Código limpio — reglas obligatorias

Aplican a todo el código TypeScript/React. Si una regla estorba, se avisa al usuario antes de saltársela; no se rompe en silencio.

## 1. Comentarios y documentación

- Prohibidos `//`, `/* */` y código comentado en lógica, JSX, tipos e imports.
- Permitido: `// TODO: <qué falta>` y directivas de herramientas (`// @ts-expect-error`, `// oxlint-disable…`, `// prettier-ignore`).
- El porqué de una decisión va en `docs/`, no en el código.
- JSDoc **en español**, uno por archivo, sobre el símbolo principal público (componentes de `components/`, hooks compartidos, clases de `lib/`, services de `core/`).
  - Nunca sobre `interface`, `type` ni sus miembros: las props se documentan con `@param` del componente.
  - Párrafo inicial de 1–2 frases; `@param` si el símbolo recibe entrada, formato `` `tipo`. qué hace ``; `@returns` si devuelve algo, formato `` `tipo`. qué devuelve ``; `@example` siempre, con un uso real.
  - Parámetro sin desestructurar: un `@param nombre`.
  - Parámetro desestructurado en la firma: un `@param <campo>` por campo, directo y sin prefijo del objeto (`@param maxRequests`), en el orden de la desestructuración; si la firma tiene un `...rest`, se dice en el `@param` del último campo.
  - Sin `@default`: se dicen los valores aceptados. Sin JSDoc que repita el nombre del símbolo.
- Sin `console.log/debug/info`. Se permiten `console.error` y `console.warn`.

## 2. Un símbolo principal por archivo

- Símbolo principal = componente, hook, función, clase o store. Tipos y constantes `MAYUSCULAS_CON_GUION_BAJO` no cuentan.
- El nombre del archivo es el del símbolo. Excepciones: el `index` de la carpeta de un componente o de una lib, y los archivos con nombre de rol que no exportan un símbolo principal (`*.type.ts`, `keys.ts`, `dictionary.ts`, `*.locale.ts`, `*.map.ts`, `schema.ts`, `columns.tsx`).
- Un export lo importa otro archivo; si solo se usa dentro del suyo, no se exporta.
- **`export default`** para el símbolo principal de cada archivo (componente, hook, función, clase, store, service, mapper, librería). Solo los archivos de tipos o de constantes de un mismo concepto (`*.type.ts`, `dictionary.ts`, `*.keys.ts`) exportan con nombre, porque suelen exportar varias cosas. Los `index.ts` reexportan con nombre (`export { default as useGetPlants } from './list.get/query'`) y solo lo que otros necesitan.

## 3. Cero duplicación

- Dos bloques iguales → una función; tres usos de un literal → una constante.
- Se extrae al segundo uso real, nunca por anticipado.

## 4. Simplicidad

- **Prohibidos todos los ternarios** (`a ? b : c`). En JSX se usa `&&` con un booleano junto al nodo; para valores, objeto de búsqueda, `??`, `||` o `if` con retorno temprano.
- Carga vs contenido del mismo bloque: retorno temprano con el skeleton, no `&&` cruzados.
- Retornos tempranos en vez de `else`; máximo 2 niveles de anidamiento.
- Sin cadenas `if / else if`: un `Record` que mapea clave → manejador o valor.
- Funciones pequeñas con una sola responsabilidad. Sin helpers ni wrappers que solo esconden una línea.
- Un valor que usa un solo archivo se queda en ese archivo (no `constants.ts` ni `utils.ts` para un único consumidor).
- Sin `await` en bucles cuando las operaciones son independientes.

## 5. Cajas negras y librerías

- Una utilidad recibe entradas y devuelve una salida; no lee DOM, almacenamiento, reloj ni variables globales salvo que ese sea su único propósito.
- **Una librería de piezas independientes** (los validadores: correo, teléfono…) es un archivo por pieza con su nombre (`email.ts` exporta `email`) y un `index.ts` que las reexporta, para importar solo lo que se usa.
- **Excepción: la instancia con estado** de un paquete (p. ej. `createI18n`, que devuelve una instancia por app o por petición porque un estado global se filtraría entre peticiones en el servidor). La instancia se crea en su propio archivo (`i18n/config.ts`) y la lógica pura de esa lib sigue siendo una clase estática.
- **Cada otra librería propia es una clase con métodos estáticos** (públicos y `private static` para ayudas), exportada desde su `index`: `Format.percent()`, `Toast.show()`. Una carpeta por librería en `lib/<nombre>/`, en el ámbito que le toca (`architecture.md`); nunca `utils/`, `helpers/` ni `misc/`.
- Una librería de terceros se esconde tras una función o clase propia con nombre por lo que hace: cambiarla toca un solo archivo.
- Antes de escribir infraestructura propia, buscar una librería mantenida y liviana; si se descarta, se justifica en `docs/`.

## 6. TypeScript

- `strict`; prohibido `any` (usar `unknown` y acotar). `import type` para lo que solo es tipo.
- `interface` para formas de objetos y props; `type` para uniones, alias y mapped types.
- Los esquemas Zod de un formulario viven en `schema.ts` junto al componente (como `columns.tsx` en una tabla): exporta `schema` y su tipo (`export type FormValues = z.infer<typeof schema>`).
- Validar con Zod las **entradas** que el tipado no garantiza: formularios, parámetros de URL, `localStorage` y variables de entorno. Las respuestas del backend propio se tipan desde el `.md` del endpoint y no se validan en ejecución; solo las de APIs de terceros.

## 7. Nombres e idioma

| Qué | Idioma |
| --- | --- |
| Código, archivos, carpetas, docs creados en el repo | Inglés (aunque el pedido venga en español: «rutas.md» → `routes.md`) |
| Texto que ve el usuario | Español |
| JSDoc | Español |

- Nombres que dicen qué es o qué hace; sin abreviaturas crípticas.

## 8. Pruebas

- Los tests viven **junto al código, en un `__test__/` por carpeta** (la del endpoint, la lib, el componente), no un `.test` al lado de cada archivo: `core/config/users/v1/list.get/__test__/input.mapper.test.ts`. Se importan con el alias del ámbito como el resto del código. `tests/architecture/` (raíz) es del tooling.
- **Obligatorias:** mappers, libs (clases estáticas) y hooks con lógica. Los flujos de pantalla se cubren con Playwright (`e2e/`).
- Prueban comportamiento observable, no detalles internos; sin esperas fijas cuando se puede esperar una condición.

## 9. Higiene

- Sin imports, variables, exports, props ni acciones de store sin uso. Borrar en vez de comentar.
- Sin archivos huérfanos (confirmar con búsqueda antes de borrar).

## 10. Qué comprueba cada herramienta

| Regla | Herramienta |
| --- | --- |
| `no-console`, `no-ternary`, `max-depth`, `any`, `import type`, ciclos | `oxlint` |
| Sin comentarios, un símbolo por archivo, exports con consumidor, capas, ámbito de las piezas, tamaño de carpeta, imports `./` y `@/`, pruebas de mappers y libs en `__test__/` | Test de arquitectura (`vitest`) |
| Formato | `prettier` |
| Carpetas por tema, cajas negras | Revisión a mano |
