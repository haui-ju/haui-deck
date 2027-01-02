# web/broadcast-channel: sincronizar pestañas del navegador

Diseño de `@haui-ju/web/broadcast-channel`, el primer envoltorio de `@haui-ju/web` (el paquete donde vive tu forma de usar las APIs del navegador). Está implementado en `@haui-ju/web` 1.0.0 (sin publicar aún); este documento es su referencia. Soporta **React (Vite)** y **Next**; la sección 8 recorre los casos y problemas de cada uno. Lo decidido y lo pendiente está en la tabla de la sección 11.

Cada API del navegador tiene su documento en `docs/usage/web/<api>.usage.md`; este es el de `BroadcastChannel`.

## 1. Convención

- **Un paquete** `@haui-ju/web`, **una subruta por API**, con el nombre estándar de la API en kebab-case.
- **Dentro de cada subruta**, una clase estática con nombre corto que no tapa el global del navegador. Un hook en `/react` solo cuando React necesita un puente (leer un valor que cambia); para escuchar basta un `useEffect`.
- **Sin dependencias.** React es dependencia opcional (_peer_), solo para `/react`. TypeScript 5.5 o posterior también es peer opcional: con él, `data => data.type === 'login'` estrecha el tipo en `waitFor` (sección 4).
- **Solo navegadores modernos.** Sin `window` (servidor) o sin la API, no hace nada y no lanza (sección 8.1).

| API del navegador                          | Subruta                          | Clase       | Hook             |
| ------------------------------------------ | -------------------------------- | ----------- | ---------------- |
| `BroadcastChannel`                         | `@haui-ju/web/broadcast-channel` | `Broadcast` | `useSharedState` |
| `navigator.locks` (futuro)                 | `@haui-ju/web/web-locks`         | `Locks`     | por definir      |
| `localStorage` / `sessionStorage` (futuro) | `@haui-ju/web/web-storage`       | `Storage`   | por definir      |

Cada subruta se empaqueta aparte: una app que solo importa `broadcast-channel` no baja nada más.

## 2. Carpetas de la librería

Sigue la jerarquía de `architecture-base.md`, no "todo es carpeta con `index.ts`":

- **Ámbito:** cada pieza vive en el ancestro común más bajo de quienes la usan. Un solo consumidor: dentro de él.
- **El `index` lleva el código.** La subruta `broadcast-channel/` es la pieza de la clase `Broadcast`: su `index.ts` **es** la clase (y reexporta los tipos públicos), sin una carpeta `lib/broadcast/` intermedia que solo usaría la entrada. Igual `react/index.ts` **es** el hook `useSharedState`; si algún día hay un segundo hook, `react/` pasa a colección (un archivo por hook y el `index` los reexporta).
- **Archivo o carpeta:** una pieza sin partes propias es un archivo; pasa a carpeta con `index.ts` cuando tiene partes propias (una lib, sus pruebas, una pieza hija).
- **Ayuda de un solo uso:** se queda en el archivo que la usa (por ejemplo, el id de la pestaña vive dentro de `envelope`).
- **Tipos** en `*.type.ts` junto a su pieza; **pruebas** en el `__test__/` de su carpeta.

```
project/libs/packages/web/
  package.json                       @haui-ju/web; exports: ./broadcast-channel y ./broadcast-channel/react; react como peer opcional
  tsdown.config.ts                   una entrada por subruta y por /react
  src/
    broadcast-channel/               sin index en la raíz de src: solo se importan las subrutas
      index.ts                       la clase Broadcast; reexporta los tipos públicos
      broadcast-channel.type.ts      Scope, SharedState, BroadcastConfig (Channels y Namespaces se declaran en index.ts: así el declare module del proyecto los completa en el .d.ts publicado)
      __test__/Broadcast.test.ts
      react/
        index.ts                     el hook useSharedState: useSyncExternalStore(subscribe, get, () => initial)
        __test__/useSharedState.test.tsx
      lib/                           lo que usa la clase
        scope/                       createScope(namespace); lo usa Broadcast (root e in)
          index.ts
          lib/channelName.ts         nombre real <namespace>:<canal>; solo lo usa scope
          sharedState/               pieza hija: solo la crea scope
            index.ts
            __test__/
          __test__/
        channelPool/                 un BroadcastChannel por nombre; lo usan Broadcast (unsubscribeAll, dispose) y scope
          index.ts
          __test__/
        envelope/                    sobre interno { kind, id, from, data }; lo usan channelPool y scope
          index.ts
          __test__/
        config/                      timeouts y onSubscribeError; lo usan Broadcast, channelPool y scope
          index.ts
          __test__/
        isBrowser.ts                 hay window y BroadcastChannel; lo usan channelPool, scope y sharedState; sin partes propias
```

Si una segunda subruta (por ejemplo `web-locks`) necesita algo de aquí (como `isBrowser`), sube a `src/lib/` del paquete. Si una pieza gana o pierde consumidores durante la implementación, sube o baja según la regla de ámbito.

## 3. Archivos del proyecto

Cada proyecto tiene una carpeta `src/web/` con una carpeta por subruta de `@haui-ju/web` que use (cada una agrupa sus archivos, como `src/i18n/`). La skill los crea; los dos archivos existen siempre. `src/web/` y `src/providers/` son carpetas de primer nivel nuevas: llevan su alias (`@web/*` y `@providers/*`, en `tsconfig.json`, el bundler y vitest) y se agregan a `architecture.md` con sus capas. Se importan siempre por alias, nunca con `../`.

| Carpeta          | Para qué                                                                                            | Puede importar de        |
| ---------------- | --------------------------------------------------------------------------------------------------- | ------------------------ |
| `src/web/`       | configuración del proyecto para cada subruta de `@haui-ju/web`                                      | paquetes y `lib`         |
| `src/providers/` | providers de cliente que envuelven la app (hoy `I18nAppProvider`; mañana otros, como el de queries) | paquetes, `i18n` y `web` |

```
src/web/
  broadcast-channel/
    channels.type.ts    canales y namespaces (tipos)
    config.ts           Broadcast.config (timeouts y onSubscribeError)
```

### `channels.type.ts`: canales y namespaces

Igual que las claves de i18n, los canales se declaran en el proyecto y todo queda tipado. La librería exporta las interfaces vacías `Channels` y `Namespaces`; el proyecto las completa aquí.

```ts
import type { AuthChannels } from "@repo/core";

declare module "@haui-ju/web/broadcast-channel" {
  interface Channels {
    session:
      | { type: "login"; redirectUrl: string }
      | { type: "logout"; redirect: boolean };
  }
  interface Namespaces {
    shop: {
      cart: { items: number };
      stock: { sku: string; left: number };
      filters: { q: string; sort: string };
    };
    auth: AuthChannels;
  }
}

export {};
```

- **`Channels`** son los canales globales: se usan con `Broadcast.subscribe`, `Broadcast.send`, etc.
- **`Namespaces`** agrupan canales: `Broadcast.in('shop').send('cart', …)`. La agrupación es una convención (la vista de shop usa los canales de `shop`); la librería no restringe quién usa qué.
- **En un monorepo**, lo que comparten varias apps (como `AuthChannels`) vive en `@repo/core`, así todas coinciden en la forma del mensaje.
- **`export {}` es obligatorio.** Hace que el archivo sea un módulo. Sin él, TypeScript toma el `declare module` como global y **reemplaza** los tipos de la librería en vez de completarlos (`Broadcast` deja de existir para TypeScript). Un `import` (como el de `@repo/core`) también lo cumple, pero el `export {}` se deja siempre.
- **`.type.ts` y no `.d.ts`**: es el estándar del proyecto y `skipLibCheck` no revisa los `.d.ts`.
- Sin declarar nada, los canales aceptan cualquier nombre y cualquier dato clonable (útil para probar).

Enviar datos con la forma equivocada, a un canal o a un namespace que no existe, no compila:

```ts
Broadcast.in("shop").send("cart", { items: "tres" });
Broadcast.in("shop").send("carrito", { items: 3 });
Broadcast.in("tienda").send("cart", { items: 3 });
```

### `config.ts`: opciones

```ts
import { Broadcast } from "@haui-ju/web/broadcast-channel";

Broadcast.config({
  timeouts: { ask: 300, countTabs: 100, waitFor: 30_000 },
  onSubscribeError: (error, channel) => console.error(error, channel),
});
```

- **`timeouts`** (en milisegundos, como todo el estándar: `30_000` son 30 s) es el tiempo de espera global de `ask`, `countTabs` y `waitFor`. Cada llamada puede pasar su propio `timeout`, que tiene prioridad. Orden: **la llamada → `config` → el valor por defecto de la librería** (300, 100 y 30 000 ms). El archivo generado trae los valores por defecto escritos.
  - Un tiempo válido es un número de **0 a 2 147 483 647** ms; `0` es inmediato. `NaN`, `Infinity`, negativos, mayores que el máximo o que no son número **lanzan** un error que nombra la opción (`timeouts.ask` en `config`, `ask.timeout` en la llamada); antes vencían al instante sin avisar. En `ask`, `waitFor` y `countTabs` el error llega como **promesa rechazada**, no como excepción síncrona (así un `await` dentro de `try` lo atrapa). `config(null)`, `config(5)` o `timeouts: 'x'` también lanzan un error claro que nombra la opción, en vez de un `TypeError` o de ignorarse.
  - En `config`, `undefined` **restaura el valor por defecto** de esa opción (`config({ timeouts: { ask: undefined } })`) y una opción ausente se **conserva**. Si algo es inválido no cambia nada. En la llamada, `timeout: undefined` usa el de `config`.
- **Sin reintentos.** `BroadcastChannel` no usa red: un `ask` sin respuesta significa que no hay otra pestaña o que ninguna respondió a tiempo, no un error pasajero. Para esperar más se sube el `timeout`.
- **`onSubscribeError`** recibe lo que falla al escuchar: un mensaje que el navegador no pudo leer (`messageerror`), un mensaje ajeno sin nuestro sobre, una función de `subscribe` que lanzó (las demás siguen recibiendo el mensaje) o un valor de `sharedState` rechazado (sección 4). Si la función es `async` y su promesa se rechaza, también llega aquí (lo mismo con `answer`, el `predicate` de `waitFor` y el `subscribe` de un `sharedState`), en vez de quedar como `unhandledRejection`. Sin `config`, esos errores van a `console.error`; `config({ onSubscribeError: undefined })` vuelve a ese comportamiento. Si `onSubscribeError` misma lanza, o es `async` y su promesa se rechaza, el fallo va a `console.error` (nunca queda como `unhandledRejection`).

Se carga una vez, antes de cualquier `subscribe` o `send`, en un archivo que solo corre en el navegador:

| Proyecto     | Dónde                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| React (Vite) | Primera línea de `src/main.tsx`: `import '@web/broadcast-channel/config';`                                                     |
| Next         | `src/instrumentation-client.ts` (Next lo ejecuta en el navegador antes de hidratar): `import '@web/broadcast-channel/config';` |

## 4. API

Todos los métodos existen igual en `Broadcast` (canales globales) y en `Broadcast.in('<namespace>')` (canales del namespace).

### Suscribirse y enviar

```ts
import { Broadcast } from "@haui-ju/web/broadcast-channel";

const unsubscribe = Broadcast.subscribe("session", {
  login: (data) => router.push(data.redirectUrl),
  logout: (data) => auth.clear({ redirect: data.redirect }),
});

Broadcast.send("session", { type: "logout", redirect: true });

unsubscribe();
```

- **`subscribe(canal, función)`** escucha y devuelve `unsubscribe`, la función que deja de escuchar. Si los mensajes del canal tienen `type`, acepta un objeto con una función por tipo, cada una con el mensaje ya tipado; los tipos sin función se ignoran.
- **`send(canal, datos)`** lo reciben las **demás** pestañas del mismo origen, no la que envía (así funciona la API del navegador). Con `{ includeSelf: true }` también llega a los `subscribe` de esta pestaña, y así el logout se maneja en un solo lugar:

```ts
Broadcast.subscribe("session", { logout: () => auth.clear() });
Broadcast.send(
  "session",
  { type: "logout", redirect: true },
  { includeSelf: true },
);
```

- Todos los `subscribe` de un canal comparten un solo `BroadcastChannel`, que se abre con el primer uso y se cierra solo cuando ya nadie escucha.
- Si los datos no se pueden clonar (una función, un elemento del DOM), `send` lanza un error que nombra el canal.
- Con `includeSelf` cada `subscribe` de esta pestaña recibe **su propia copia** (`structuredClone`), igual que las demás pestañas: mutar lo recibido no toca el objeto enviado ni lo que reciben los otros suscriptores. Un `send` con `includeSelf` **dentro del propio `subscribe` del canal** se llama a sí mismo sin fin: es un error de uso, la librería no lo corta.
- `subscribe` exige una función o un objeto con una función por `type`; con `undefined`, `null`, un arreglo u otro valor **lanza al suscribir**; un objeto de handlers con un valor que no es función (`{ login: 5 }`) también lanza al suscribir, nombrando el `type` (no en cada mensaje).
- El nombre del canal (y el del namespace en `in`) debe ser un `string` sin `:` y no vacío; cualquier otra cosa lanza un error que lo dice, en todos los métodos.

### Preguntar y responder

Una pestaña que se abre después no recibe los mensajes anteriores. Con `ask` pregunta y otra pestaña responde con `answer`:

```ts
Broadcast.in("shop").answer("filters", () => currentFilters());

const filters = await Broadcast.in("shop").ask("filters");
```

- `ask` devuelve la primera respuesta, o `undefined` si no hay otras pestañas o nadie responde antes del `timeout` (300 ms por defecto). Acepta `signal` para cancelar. Si el `answer` lanza (o su promesa se rechaza) no contesta: el error va a `onSubscribeError` y el `ask` **espera el `timeout` completo** antes de devolver `undefined`.
- Si el `answer` se quita (`unsubscribe`) o lo reemplaza otro mientras su función `async` todavía está pendiente, **no publica su respuesta**.
- `answer` registra una función por canal (puede ser `async`) y devuelve cómo quitarla. Si se registra otra en el mismo canal, **la última reemplaza a la anterior** (así la recarga en caliente no la duplica ni lanza). Cada registro es independiente aunque se use la misma función: la `unsubscribe` de un registro ya reemplazado **no quita** el nuevo.

### Esperar un mensaje

```ts
window.open("/login");

const login = await Broadcast.waitFor(
  "session",
  (data) => data.type === "login",
  { timeout: 120_000 },
);

if (login) router.push(login.redirectUrl);
```

`waitFor` escucha hasta que pase lo primero de tres cosas, y entonces deja de escuchar solo: llega un mensaje que cumple la condición (lo devuelve), vence el `timeout` (devuelve `undefined`; 30 000 ms por defecto, o el del `config` o la llamada) o se cancela con `signal` (devuelve `undefined`). Lo que llegue después no lo recibe: para seguir esperando se llama otra vez, y para escuchar siempre está `subscribe`. Nunca queda una espera colgada.

|                  | `subscribe`                  | `ask`                                         | `waitFor`                                  |
| ---------------- | ---------------------------- | --------------------------------------------- | ------------------------------------------ |
| Qué hace         | escucha todos los mensajes   | pregunta y espera la respuesta de un `answer` | espera un mensaje que cumpla una condición |
| Cuántas veces    | hasta `unsubscribe()`        | una                                           | una                                        |
| Tiempo de espera | no tiene                     | 300 ms                                        | 30 000 ms                                  |
| Caso típico      | reaccionar siempre al logout | los filtros actuales al abrir una pestaña     | esperar el login de otra pestaña           |

La pestaña de login solo hace `Broadcast.send('session', { type: 'login', redirectUrl })`.

La condición `data => data.type === 'login'` estrecha el tipo de `login` solo con **TypeScript 5.5 o posterior** (infiere el predicado de tipo). Con una versión anterior hay que escribir el predicado a mano: `(data): data is LoginMessage => …`.

### Cuántas pestañas hay

```ts
const tabs = await Broadcast.in("shop").countTabs("cart");
```

Cuenta las pestañas con ese canal abierto, incluida la actual; espera respuestas hasta el `timeout` (100 ms por defecto). Los iframes del mismo origen cuentan como pestañas.

### Estado compartido

Los métodos anteriores **envían mensajes**: pasan y se van. `sharedState` **tiene un valor**, que vive en cada pestaña y se mantiene igual en todas.

```ts
export const cartState = Broadcast.in("shop").sharedState("cart", { items: 0 });

cartState.get();
cartState.set({ items: 3 });
cartState.set((cart) => ({ items: cart.items + 1 }));
cartState.reset();
const unsubscribe = cartState.subscribe((cart) => {
  document.title = `Tienda (${cart.items})`;
});
cartState.initial;
```

Por dentro son los mismos métodos, ya armados: `subscribe` (actualiza el valor cuando otra pestaña lo cambia), `answer` (responde a las pestañas nuevas), `ask` (al primer uso en el navegador pregunta el valor actual, para no arrancar en el inicial) y `send` (en cada `set`). Sin `sharedState`, cada valor compartido serían unas 25 líneas escritas a mano.

**Canal propio.** Un `sharedState` viaja por su propio canal interno, `<namespace>:<canal>:state` (el global, `root:<canal>:state`). `Broadcast.in('shop').sharedState('cart', …)` usa `shop:cart:state`, y `send`, `answer`, `ask` y `subscribe` sobre `'cart'` usan `shop:cart`: nunca se mezclan. Un `subscribe('cart')` normal **no** recibe los cambios del estado; para observarlo se usa `cartState.subscribe`. El tipo del valor es el que se declaró para `cart` en `Namespaces` o `Channels`.

- **`get`** lee el valor actual. **`set`** acepta un valor o una función del valor anterior, y avisa a las demás pestañas. **`subscribe`** avisa de cada cambio (de esta pestaña o de otra) y devuelve `unsubscribe`. **`initial`** es el valor inicial (lo usa la hidratación, sección 8.3).
- **`reset()`** vuelve el valor al inicial en esta pestaña y en todas las demás.
- **Converge siempre.** Cada valor viaja con una **versión**: un **reloj lógico híbrido** `{ hora, contador, pestaña }`: la hora es `Date.now()` (el reloj del sistema, que comparten todas las pestañas de la máquina) en milisegundos enteros; cada pestaña la mantiene creciente con `max(hora vista, Date.now())`, el contador desempata escrituras del mismo milisegundo y la pestaña es el último desempate. Una pestaña aplica un valor recibido **solo si su versión es mayor** que la del actual (se compara en ese orden); cada `set` o `reset` local toma una versión por encima de todo lo que la pestaña ha aceptado. Una ráfaga de escrituras en el mismo milisegundo solo sube el contador: no adelanta la hora, así un `reset` de otra pestaña que no tiene el estado no pierde contra ella. Las respuestas de `ask` llevan la versión del valor, y el `reset` de un namespace o global viaja en su mensaje de control con su propia versión (con la misma hora el reinicio gana a la escritura, sin importar el contador; una escritura hecha después de ver un reinicio siempre le gana). Así, tras cualquier ráfaga de escrituras simultáneas y en **cualquier orden de llegada**, todas las pestañas quedan con el mismo valor (el de mayor versión). `get` devuelve la misma referencia mientras el valor no cambie.
- **Los relojes están acotados.** Lo recibido se ignora y se avisa a `onSubscribeError` si su hora no es un entero entre 0 y `max(Date.now(), mayor hora ya aceptada) + 60 s`, si su contador no es un entero seguro no negativo o si su pestaña (`tab`) pasa de **64 caracteres**; lo mismo vale para las respuestas de `ask` y para el mensaje de control de `reset` (la pestaña es quien lo envió). La cota es **relativa a lo ya aceptado**: si el reloj del sistema salta hacia atrás (por ejemplo 10 min), las pestañas abiertas siguen aceptándose entre sí; una pestaña abierta después del salto no acepta lo escrito antes hasta que el reloj lo alcance. Un mensaje forjado con un reloj enorme (`1e308`, `2 ** 53`) no congela ni divide el estado. Solo lo **aceptado** adelanta la cota, y lo hace a lo sumo 60 s por mensaje aceptado; un mensaje rechazado (por reloj, forma o `validate`) no la toca.
- **Valores de otra forma se descartan.** Lo recibido (mensajes y respuestas de `ask`) se ignora y se avisa a `onSubscribeError` si no trae versión o si su forma difiere de la del valor inicial: `typeof`, `null` y arreglo contra objeto (un `data: null` o un texto donde se espera `{ items }` ya no rompe a quien lee `cart.items`). Con un valor inicial `null` o `undefined` no se revisa la forma.
- **`validate`** (opcional) reemplaza esa revisión por la tuya y se aplica a cada valor recibido **y a cada `set` local**. Debe devolver exactamente `true` para aceptar: `false`, lanzar, devolver una promesa (`async`) o cualquier otro valor (aunque sea truthy) lo rechaza. Un valor recibido rechazado se ignora y se avisa; un `set` rechazado **lanza** un error que nombra el canal y no cambia el valor ni envía nada:

```ts
export const cartState = Broadcast.in("shop").sharedState(
  "cart",
  { items: [] as CartItem[] },
  {
    validate: (value): value is { items: CartItem[] } =>
      typeof value === "object" &&
      value !== null &&
      Array.isArray((value as { items?: unknown }).items),
  },
);
```

- **`set` también se valida.** Con la revisión por defecto (o con `validate`), `cart.set(valorDeOtraForma)` lanza; con `set(fn)` se valida el resultado de `fn`. `reset` no se valida: vuelve al valor inicial aunque `validate` no lo cumpla. Un reinicio viaja como una escritura **versionada como reinicio** y **cada pestaña lo aplica con su propio valor inicial** (no usa ni valida el valor enviado), así un `validate` que rechaza el inicial no hace divergir a las pestañas; igual en los reinicios de namespace y global.
- **Un script del mismo origen sí puede enviar un valor bien formado** (con versión y de la forma correcta). La revisión de forma y `validate` frenan datos rotos, no datos maliciosos: los datos críticos se validan con `validate` (o al usarlos) antes de actuar. `validate` es del primer `sharedState('cart', …)` del canal; el segundo se ignora igual que su valor inicial.
- **Uno por canal:** llamar dos veces a `sharedState('cart', …)` devuelve el mismo estado y **ignora el segundo valor inicial**. Regla: cada `sharedState` se crea en **un solo archivo** y se importa desde ahí.
- **Vuelve a preguntar** cuando la página sale de la caché atrás/adelante (`pageshow`) o se descongela una pestaña dormida (`resume`), porque en ese tiempo se perdió mensajes. Así un estado se recupera al despertar (sección 8.8).
- **Un mensaje por `set`.** La librería no agrupa: un `set` dentro de un `onChange` que se dispara en cada tecla envía un mensaje por tecla. Para eso se usa un debounce (una librería futura del estándar), no `set` directo.
- **No guarda nada:** si se cierran todas las pestañas, vuelve al inicial.

### Dónde vive un `sharedState`

Se guarda en `broadcast-state/`, no en `store/`: es un estado simple, no un store de zustand. Sigue la misma escalera de ámbito que un store, con la **vista como nivel mínimo** (nunca dentro de un componente o una sección):

| Quién lo usa                        | Dónde                                                           |
| ----------------------------------- | --------------------------------------------------------------- |
| Una vista (aunque solo una sección) | `views/<feature>/broadcast-state/cartState.ts`                  |
| 2 o más vistas                      | `src/broadcast-state/cartState.ts` (alias `@broadcast-state/*`) |
| 2 o más apps de un monorepo         | `packages/common/src/broadcast-state/cartState.ts`              |

Sin convención de namespace por vista: el namespace se elige libre (sección 3).

### Reiniciar estados

`reset` es **solo para estados compartidos**, no para mensajes:

```ts
cartState.reset();
Broadcast.in("shop").reset();
Broadcast.reset();
```

- `cartState.reset()` reinicia ese estado en todas las pestañas.
- `Broadcast.in('shop').reset()` reinicia todos los `sharedState` de ese namespace.
- `Broadcast.reset()` reinicia todos los `sharedState`.
- Los dos últimos viajan como **un solo mensaje de control**, y cada pestaña reinicia los estados que tiene: un estado que solo existe en otra pestaña también se reinicia.
- Ejemplo típico, el logout:

```ts
await signOut();
Broadcast.in("shop").reset();
Broadcast.send(
  "session",
  { type: "logout", redirect: true },
  { includeSelf: true },
);
```

### Dejar de escuchar

| Alcance                            | Cómo                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------- |
| Un solo lugar                      | `unsubscribe()`, la función que devuelve `subscribe`; quita solo esa suscripción              |
| Un canal en **esta pestaña**       | `Broadcast.in('shop').unsubscribeAll('cart')` (global: `Broadcast.unsubscribeAll('session')`) |
| Un canal en **todas las pestañas** | `Broadcast.in('shop').unsubscribeAllTabs('cart')`                                             |

- `unsubscribeAll` quita todas las suscripciones de usuario de ese canal en esta pestaña. `unsubscribeAllTabs` hace lo mismo en todas: manda un mensaje de control y cada pestaña ejecuta su propio `unsubscribeAll`.
- Ambos actúan **en ese momento**: un componente que se suscribe después se suscribe con normalidad, como se espera.
- **Nunca quitan la sincronía interna de un `sharedState`**: es un estado, sigue sincronizando.
- El canal se cierra solo cuando nadie lo escucha.

### Limpiar todo

```ts
Broadcast.dispose();
```

Cierra todos los canales, quita todas las suscripciones y olvida todos los estados, **solo en esta pestaña y sin avisar a nadie**. Es para pruebas y recarga en caliente, no para el código de la app. Los errores al escuchar van a `onSubscribeError` (sección 3).

## 5. Nombres internos

El usuario nunca ve estos nombres; están aquí para entender qué pasa en el navegador.

| Código                                        | Canal real          |
| --------------------------------------------- | ------------------- |
| `Broadcast.send('session', …)`                | `root:session`      |
| `Broadcast.in('shop').send('cart', …)`        | `shop:cart`         |
| `Broadcast.in('shop').sharedState('cart', …)` | `shop:cart:state`   |
| `Broadcast.sharedState('player', …)`          | `root:player:state` |

- `root` es el namespace interno de los canales globales y está reservado: declarar un namespace `root` no compila.
- El `sharedState` usa su propio canal con el sufijo `:state`, así que no se mezcla con los mensajes del mismo nombre (`shop:cart`).
- Ni el namespace ni el canal pueden llevar `:` (lanza un error), porque `a:b` + `c` chocaría con `a` + `b:c`.
- `::control` es el canal interno de `reset` (de namespace o global) y `unsubscribeAllTabs`; ningún `<ns>:<canal>` puede chocar con él porque los nombres no pueden ser vacíos ni llevar `:`.
- Un `sharedState` responde a un `ask` solo si su valor ya cambió desde el inicial (por un `set`, un mensaje o una respuesta): así una pestaña recién abierta no responde con el inicial y deja a otra en 0.
- El prefijo evita chocar con otras librerías que usen `new BroadcastChannel('cart')` a mano.

## 6. React

### Leer un estado compartido

```tsx
import type { FC } from "react";
import { useSharedState } from "@haui-ju/web/broadcast-channel/react";
import { cartState } from "@broadcast-state/cartState";

/**
 * Botón con el número de items del carrito, igual en todas las pestañas.
 */
const CartBadge: FC = () => {
  const cart = useSharedState(cartState);
  return (
    <button
      onClick={() => cartState.set((cart) => ({ items: cart.items + 1 }))}
    >
      {cart.items}
    </button>
  );
};

export default CartBadge;
```

`cartState` (el `sharedState` de la sección 4) vive en el `broadcast-state/` de su ámbito (sección 4): el del proyecto si lo usan 2 o más vistas, el de la vista si no.

- `useSharedState(estado)` **solo lee**: devuelve el valor y vuelve a pintar cuando cambia. Para escribir se usa `cartState.set`, igual que fuera de React.
- Por dentro es `useSyncExternalStore(estado.subscribe, estado.get, () => estado.initial)`, la API oficial de React para estados externos: evita pintados a medias en el renderizado concurrente y usa `initial` al hidratar (sección 8.3).
- Varios componentes con el mismo `cartState` siempre coinciden, porque leen el mismo estado.

### Ejemplo completo: un carrito compartido

**1. El canal**, en `src/web/broadcast-channel/channels.type.ts`:

```ts
declare module "@haui-ju/web/broadcast-channel" {
  interface Namespaces {
    shop: {
      cart: { lines: { sku: string; qty: number }[] };
    };
  }
}

export {};
```

**2. El estado**, en `src/broadcast-state/cartState.ts` (lo usan 2 o más vistas: tienda, carrito y checkout). Se crea una sola vez y se importa donde haga falta:

```ts
import { Broadcast } from "@haui-ju/web/broadcast-channel";

/** Carrito del usuario, igual en todas las pestañas abiertas; vuelve a vacío al cerrarlas todas. */
export const cartState = Broadcast.in("shop").sharedState("cart", {
  lines: [],
});
```

El archivo exporta solo `cartState` (un símbolo principal por archivo): los componentes escriben con `cartState.set(...)`. Una acción con lógica propia va en su propio archivo (`addToCart.ts`), nunca junto al estado.

**3. Leer**: el contador del header. Se vuelve a pintar solo cuando el carrito cambia, en esta pestaña o en otra:

```tsx
import type { FC } from "react";
import { useSharedState } from "@haui-ju/web/broadcast-channel/react";
import { cartState } from "@broadcast-state/cartState";

/**
 * Cantidad total de productos del carrito.
 */
const CartCount: FC = () => {
  const cart = useSharedState(cartState);
  const total = cart.lines.reduce((sum, line) => sum + line.qty, 0);
  return <span aria-label="Productos en el carrito">{total}</span>;
};

export default CartCount;
```

**4. Escribir**: agregar productos (quitar es `cartState.set((cart) => ({ lines: cart.lines.filter((line) => line.sku !== sku) }))`). `set` con función parte siempre del valor actual, aunque lo haya cambiado otra pestaña un momento antes:

```tsx
import type { FC } from "react";
import { cartState } from "@broadcast-state/cartState";

interface Props {
  sku: string;
}

/**
 * Botón "Agregar" de una tarjeta de producto.
 *
 * @param sku - `string`. Producto que suma al carrito.
 */
const AddToCart: FC<Props> = ({ sku }) => (
  <button
    onClick={() =>
      cartState.set((cart) => {
        const found = cart.lines.some((line) => line.sku === sku);
        if (!found) return { lines: [...cart.lines, { sku, qty: 1 }] };
        return {
          lines: cart.lines.map((line) =>
            line.sku === sku ? { ...line, qty: line.qty + 1 } : line,
          ),
        };
      })
    }
  >
    Agregar
  </button>
);

export default AddToCart;
```

**5. Después de un server action**: el action corre en el servidor y no llega a las pestañas (sección 8.2); el carrito se vacía en el cliente cuando el action termina bien:

```tsx
const onCheckout = async () => {
  await checkout(cartState.get().lines);
  cartState.set({ lines: [] });
};
```

**6. Fuera de React**: `subscribe` sirve para lo que no es un componente, como el título de la pestaña:

```ts
const unsubscribe = cartState.subscribe((cart) => {
  document.title = `Tienda (${cart.lines.length})`;
});
```

**Qué pasa en el navegador**, con tres pestañas:

| Momento              | Pestaña A                | Pestaña B                | Pestaña C                                                                   |
| -------------------- | ------------------------ | ------------------------ | --------------------------------------------------------------------------- |
| A agrega un producto | `set`: pinta 1 y envía   | recibe y pinta 1         | (aún no existe)                                                             |
| B agrega otro        | recibe y pinta 2         | `set`: pinta 2 y envía   | (aún no existe)                                                             |
| Se abre C            | responde con su `answer` | responde con su `answer` | pinta 0 (el inicial), pregunta con `ask` y pinta 2 con la primera respuesta |
| Se cierran A, B y C  |                          |                          | el carrito se pierde: la próxima pestaña arranca en 0                       |

En Next, C pinta primero el 0 del HTML del servidor y, al hidratar, el 2 (sección 8.3). En Vite, si la respuesta llega antes del primer render, C pinta 2 directamente.

### Otros usos

| Estado                                                                      | Dónde vive                                                               | Para qué                                                                             |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `Broadcast.in('products').sharedState('filters', { q: '', sort: 'price' })` | `views/products/broadcast-state/filtersState.ts` (solo lo usa esa vista) | Los filtros siguen iguales si el usuario abre la vista en otra pestaña               |
| `Broadcast.sharedState('player', { muted: false })`                         | `src/broadcast-state/playerState.ts`                                     | Silenciar el reproductor en una pestaña lo silencia en todas                         |
| `Broadcast.in('docs').sharedState('reader', { fontSize: 16 })`              | `views/docs/broadcast-state/readerState.ts`                              | Cambiar el tamaño de letra en una pestaña lo cambia en todas las de la documentación |

### Cuándo no usar `sharedState`

- **Para recordar datos entre visitas:** no guarda nada. Para eso está `web-storage` (futuro) o el backend.
- **Para datos grandes o que no se pueden clonar:** cada `set` copia el valor completo a cada pestaña, y las funciones, las clases con métodos y los elementos del DOM no se pueden clonar (`set` lanza, como `send`). Se comparten ids y datos pequeños.
- **Para escribir en cada tecla:** `set` dentro de un `onChange` envía un mensaje por tecla y la librería no los agrupa. Se usa un debounce (una librería futura del estándar) o se hace `set` al terminar de escribir.
- **Para estado de una sola pestaña:** si nada tiene que verse igual en otra pestaña, es un store de zustand normal (`state-and-data.md`).
- **Cuando dos pestañas no pueden escribir a la vez:** gana el último `set` (sección 9).

### Escuchar en un componente

No hay hook: `subscribe` devuelve `unsubscribe`, justo lo que un `useEffect` espera.

```tsx
useEffect(
  () =>
    Broadcast.in("shop").subscribe("stock", (data) => markSoldOut(data.sku)),
  [],
);
```

### Enviar desde un componente

No hace falta un hook: se llama donde ocurre la acción.

```tsx
import type { FC } from "react";
import { cartState } from "@broadcast-state/cartState";

/**
 * Botón que suma un item al carrito.
 */
const AddToCart: FC = () => {
  const add = () => cartState.set((cart) => ({ items: cart.items + 1 }));
  return <button onClick={add}>Agregar</button>;
};

export default AddToCart;
```

## 7. Con i18n

i18n no depende de `@haui-ju/web`: recibe la sincronía como opción (`broadcast`). Sin ella, cada pestaña va por su cuenta. Solo aplica en **modo cookie**: en modo URL cada pestaña sigue su URL y no hay sincronía entre pestañas.

`/deck-front-i18n init` crea siempre el provider de la app en `src/providers/I18nAppProvider.tsx` (React y Next), sin broadcast. `/deck-front-i18n add-broadcast-channel` conecta broadcast: valida en orden el paquete (`/deck-core-add web`), la skill (`npx skills add haui-ju/haui-deck/suit/front --skill deck-front-web -a claude-code -y`) y el config (`/deck-front-web init broadcast-channel`), y da el comando exacto de lo que falte. En modo URL imprime un texto fijo: no hace ningún cambio.

### React (Vite)

`src/providers/I18nAppProvider.tsx` (de `init`; broadcast no lo toca):

```tsx
import type { FC, ReactNode } from "react";
import { I18nProvider } from "@haui-ju/i18n/react";
import { i18n } from "@i18n/config";

interface Props {
  children: ReactNode;
}

/**
 * Provider de i18n de la app: conecta la instancia de src/i18n/config.ts con los useT y useLocale.
 *
 * @param children - `ReactNode`. La app.
 */
const I18nAppProvider: FC<Props> = ({ children }) => (
  <I18nProvider i18n={i18n}>{children}</I18nProvider>
);

export default I18nAppProvider;
```

`add-broadcast-channel` solo agrega el import y la opción en `src/i18n/config.ts`:

```ts
import { Broadcast } from "@haui-ju/web/broadcast-channel";

export const i18n = createI18n({
  locales: ["es", "en"] as const,
  defaultLocale: "es",
  loaders,
  resolve: resolveLocale,
  persist: { storage: "cookie", save: saveLocale },
  broadcast: Broadcast,
});
```

La línea `import '@web/broadcast-channel/config';` al inicio de `src/main.tsx` la pone `/deck-front-web init broadcast-channel`.

### Next

El layout es un componente de servidor, y Next no deja pasar una clase o función a un componente de cliente ("Functions cannot be passed directly to Client Components"). Por eso `broadcast` se pasa en el provider de la app.

`src/providers/I18nAppProvider.tsx` de `init`, sin broadcast. No lleva `'use client'`: solo pasa props serializables a `I18nProvider`, que ya es de cliente.

```tsx
import type { ComponentProps, FC } from "react";
import { I18nProvider } from "@haui-ju/i18n/next/client";

type Props = ComponentProps<typeof I18nProvider>;

/**
 * Provider de i18n de la app: el layout le pasa lo que devuelve loadI18n.
 *
 * @param props - `Props`. Lo que devuelve `loadI18n`, tal cual.
 */
const I18nAppProvider: FC<Props> = (props) => <I18nProvider {...props} />;

export default I18nAppProvider;
```

Después de `add-broadcast-channel`, que agrega `'use client'`, el import de `Broadcast`, el `Omit` y la prop:

```tsx
"use client";

import type { ComponentProps, FC } from "react";
import { Broadcast } from "@haui-ju/web/broadcast-channel";
import { I18nProvider } from "@haui-ju/i18n/next/client";

type Props = Omit<ComponentProps<typeof I18nProvider>, "broadcast">;

/**
 * Provider de i18n de la app, con la sincronía entre pestañas de @haui-ju/web.
 *
 * @param props - `Props`. Lo que devuelve `loadI18n`, tal cual.
 */
const I18nAppProvider: FC<Props> = (props) => (
  <I18nProvider {...props} broadcast={Broadcast} />
);

export default I18nAppProvider;
```

El layout siempre importa `import I18nAppProvider from '@providers/I18nAppProvider';` y usa `<I18nAppProvider {...i18n}>`.

### Qué hace i18n con `broadcast`

- Avisa a las demás pestañas cuando cambia el idioma o termina un guardado pendiente.
- Al abrir una pestaña, pregunta a las otras el idioma actual con `ask` (arregla el caso de la pestaña que aún no escuchaba cuando otra cambió el idioma).
- i18n ya no tiene canal interno (3.0.0): sin `broadcast`, no hay sincronía entre pestañas.

## 8. Casos y problemas en Next y React

### 8.1 El servidor

Node tiene `BroadcastChannel` como global y funciona entre hilos del mismo proceso, así que "si no existe la API, no hace nada" no protege al servidor de Next. Sin una regla, un `send` en el servidor llegaría a otras peticiones, y un `sharedState` (que se crea una vez por proceso) mezclaría el valor de un usuario con el de otro.

**Regla:** sin `window`, la librería no hace nada y cada método devuelve al instante algo predecible.

| Método                                         | En el servidor                                            |
| ---------------------------------------------- | --------------------------------------------------------- |
| `subscribe`, `answer`                          | No registran nada; devuelven una función que no hace nada |
| `send`, `unsubscribeAll`, `unsubscribeAllTabs` | No hacen nada                                             |
| `reset`, `dispose`, `sharedState().set`        | No hacen nada                                             |
| `ask`, `waitFor`                               | `undefined` al instante (no esperan el `timeout`)         |
| `countTabs`                                    | `0`                                                       |
| `sharedState().get`                            | El valor inicial                                          |

Importar la librería en un componente de servidor no rompe nada (no tiene efectos al importarse), pero ahí no sirve: se usa en componentes de cliente.

### 8.2 Server actions

Un `send` dentro de un server action no llega a ninguna pestaña, porque corre en el servidor (y por 8.1, no hace nada). Se envía en el cliente, después del action:

```tsx
const onBuy = async () => {
  await buy(cartId);
  cartState.set({ items: 0 });
};
```

### 8.3 SSR e hidratación

- **El servidor pinta el valor inicial** de cada `sharedState`, porque ahí no hay pestañas.
- **Mientras hidrata, `useSharedState` usa `initial`, no `get`.** Si usara `get` y la pestaña ya hubiera recibido `{ items: 3 }` de otra (por `ask`), el navegador tendría 3 y el HTML 0: error de hidratación, y además intermitente (solo cuando otra pestaña responde a tiempo). Por eso el hook fija el tercer argumento de `useSyncExternalStore` y nadie lo escribe a mano.
- **Justo después de hidratar** React vuelve a pintar con el valor real: puede verse un salto del inicial al real (de 0 a 3). Con SSR no se puede evitar.
- **En navegaciones del cliente** (cambiar de ruta sin recargar) no hay hidratación: el componente pinta directo el valor actual. Como `sharedState` pregunta al primer uso y vive en el módulo, entre rutas el valor ya está listo.
- `ask` y `countTabs` son asíncronos: nunca se usan para decidir qué pintar durante el render.

### 8.4 Navegación y ciclo de vida en Next

- Al cambiar de ruta, los componentes se desmontan y sus `subscribe` se quitan con la limpieza del `useEffect`; el canal se cierra solo si nadie más lo usa.
- Los `sharedState` viven en el módulo y sobreviven a las navegaciones del cliente; una recarga completa vuelve al inicial y pregunta otra vez.
- `src/web/broadcast-channel/config.ts` se carga (`@web/broadcast-channel/config`) en `instrumentation-client.ts`, que solo corre en el navegador (Next 15.3 o posterior; el peer de i18n ya exige Next 16).

### 8.5 React sin SSR (Vite)

No hay servidor ni hidratación: el primer render ya usa `get`. Si otra pestaña responde el `ask` después del primer render, el componente vuelve a pintar con el valor real.

### 8.6 Modo estricto de React (desarrollo)

React monta, desmonta y vuelve a montar cada efecto. El `useEffect` de `subscribe` abre, cierra y vuelve a abrir el canal en milisegundos; el pool de canales lo aguanta sin perder mensajes, y una prueba lo cubre. `useSyncExternalStore` también se suscribe dos veces sin efectos raros.

### 8.7 Recarga en caliente (Vite y Next en desarrollo)

Al guardar un archivo, su módulo se vuelve a ejecutar:

- `sharedState('cart', …)` devuelve el mismo estado: no se crea uno segundo.
- `answer` reemplaza al anterior: no se duplica ni lanza.
- Un `subscribe` escrito fuera de un componente se duplica en cada recarga: va dentro de un `useEffect` o guardando su `unsubscribe`. Para empezar limpio, `Broadcast.dispose()` quita todo en esa pestaña.

### 8.8 Caché atrás/adelante y pestañas dormidas o congeladas

Una página restaurada desde la caché atrás/adelante, o una pestaña que Chrome congeló para ahorrar memoria, se perdió los mensajes de mientras tanto. Regla: lo que se puede, se puede; lo demás no se complica.

- **`sharedState`:** se recupera al despertar, porque vuelve a preguntar en `pageshow` (restaurada) y `resume` (descongelada).
- **`send` normal:** lo que llegó mientras dormía se perdió. Es lo esperado.
- **`unsubscribeAllTabs`:** si la pestaña dormía, no se entera y conserva sus suscripciones; se comporta como una pestaña abierta después.
- **Sin historial:** la librería no guarda un registro de mensajes para repetirlos. Si un canal necesita el último valor, es un `sharedState`.

### 8.9 Iframes

- Un iframe del **mismo origen** recibe los mensajes igual que una pestaña y cuenta en `countTabs`.
- Un iframe de **otro sitio** puede tener sus canales separados de los de la pestaña principal, pero eso **depende del particionado de almacenamiento del navegador**, no de la librería: en Playwright Chromium se observó que el canal se comparte. No se debe confiar en ese aislamiento; los datos críticos se validan (sección 8.10).

### 8.10 Mensajes ajenos y seguridad

Cualquier script del mismo origen puede abrir `root:cart` y enviar lo que quiera (otra librería, otra app del mismo dominio o un XSS). Los tipos solo existen al compilar.

- La librería descarta los mensajes que no traen su sobre interno y avisa a `onSubscribeError`.
- Los datos críticos (como `session`) se validan en el `subscribe` antes de actuar.
- Los relojes acotados (hasta 60 s por delante de lo ya aceptado, `tab` de hasta 64 caracteres) limitan el daño de un `sharedState` forjado, pero no lo impiden: **resets forjados sostenidos** desde un script del mismo origen pueden pisar escrituras legítimas (riesgo aceptado; valida los datos críticos), y una versión forjada hasta 60 s por delante puede ganar a las pestañas que no la vieron hasta la siguiente escritura del usuario.
- El identificador de pestaña se crea en el primer uso real en el navegador, nunca al evaluar el módulo ni al renderizar en el servidor (un valor aleatorio ahí rompería `next build` con `cacheComponents`).

### 8.11 Monorepo con varias apps en el mismo dominio

Apps en puertos distintos son orígenes distintos y no se mezclan. Bajo el mismo dominio (varias zonas de Next detrás de un proxy), comparten origen:

- Los canales globales (`root`) llegan a todas: sirve justo para `session` (cerrar sesión en `web` la cierra en `docs`).
- Lo propio de cada app va en un namespace con su nombre (`Broadcast.in('web')`).

### 8.12 Pruebas del proyecto (Vitest)

Con `jsdom` hay `window` y también el `BroadcastChannel` de Node, y los archivos de prueba corren en hilos del mismo proceso: una prueba podría recibir mensajes de otro archivo.

```ts
afterEach(() => {
  Broadcast.dispose();
});
```

`dispose` limpia solo esta pestaña y no avisa a nadie. Las pruebas de la propia librería aíslan cada caso con un namespace único.

### 8.13 Despliegues

Si entre dos despliegues cambia la forma de los datos de un canal (por ejemplo `{ items }` pasa a `{ lines }`), una pestaña con el código viejo y otra con el nuevo pueden recibir datos que no entienden.

- La librería **no detecta versiones, no hace handshake y nunca recarga la página**: una recarga forzada haría perder lo que el usuario está haciendo (por ejemplo, un post que está escribiendo).
- Un error lanzado dentro de una función de `subscribe` va a `onSubscribeError` y las demás suscripciones siguen funcionando. El usuario recarga (F5) cuando quiera.
- **Práctica recomendada:** al cambiar la forma, se renombra el canal (por ejemplo `cart` → `cartLines`), así las pestañas viejas y nuevas no se mezclan. TypeScript obliga a actualizar todos los usos.

## 9. Lo que no hace

- **No persiste nada.** Si no hay otra pestaña abierta, el mensaje se pierde y `sharedState` vuelve al inicial. Para recordar datos entre visitas está `web-storage` (futuro).
- **No funciona en el servidor ni en server actions** (sección 8.1): se envía en el cliente.
- **No detecta versiones entre despliegues ni recarga la página.** Si cambia la forma de los datos de un canal, las pestañas viejas y nuevas pueden no entenderse; se renombra el canal (sección 8.13).
- **No guarda historial de mensajes.** Una pestaña dormida pierde los `send` normales; solo un `sharedState` se recupera al despertar, y una pestaña que no recibió `unsubscribeAllTabs` conserva sus suscripciones (sección 8.8).
- **No agrupa mensajes.** Un `set` o `send` por tecla envía un mensaje por tecla; se usa un debounce.
- **No fusiona escrituras simultáneas.** Si dos pestañas hacen `set` casi al mismo tiempo, todas convergen al mismo valor (gana la versión mayor, sección 4), pero la otra escritura se pierde: un incremento puede perderse. Evitarlo necesita Web Locks (`web-locks`, futuro).
- **No elige una pestaña líder.** También es trabajo de `web-locks`.
- **No cruza orígenes ni navegadores.** La sincronía entre dispositivos la da el backend (en i18n, `resolve`).
- **No persiste el estado todavía.** A futuro, una opción de `config` (por ejemplo `persistState`) la conectará con la librería de `localStorage`, `sessionStorage` y cookies; no está en esta versión.
- **No da soporte a navegadores viejos** sin `BroadcastChannel` (Safari anterior a 15.4): ahí no hace nada.

## 10. Nombres de la API

| Nombre                    | Qué hace                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `Broadcast`               | Clase estática con los canales globales                                                                     |
| `Broadcast.in(namespace)` | Los mismos métodos sobre los canales de un namespace                                                        |
| `subscribe`               | Escucha un canal (función u objeto por `type`); devuelve `unsubscribe`                                      |
| `send`                    | Envía a las demás pestañas; `includeSelf` para recibirlo también                                            |
| `ask` / `answer`          | Preguntar a otra pestaña / responder lo que preguntan                                                       |
| `waitFor`                 | Espera un mensaje que cumpla una condición                                                                  |
| `countTabs`               | Cuenta las pestañas con el canal abierto                                                                    |
| `sharedState`             | Valor compartido entre pestañas por su canal `<canal>:state`: `get`, `set`, `subscribe`, `reset`, `initial` |
| `unsubscribeAll`          | Quita todas las suscripciones de un canal en esta pestaña                                                   |
| `unsubscribeAllTabs`      | Lo mismo en todas las pestañas                                                                              |
| `reset`                   | Vuelve un estado compartido al inicial (`Broadcast.in(ns)` o `Broadcast` para todos), en todas las pestañas |
| `dispose`                 | Limpia todo en esta pestaña sin avisar (pruebas y recarga en caliente)                                      |
| `config`                  | `timeouts` y `onSubscribeError`                                                                             |
| `useSharedState`          | Lee un `sharedState` en React (`/react`)                                                                    |

## 11. Decisiones

| Tema                                           | Decisión                                                                                                                                                                                                                                                | Estado    |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Paquete                                        | `@haui-ju/web`, una subruta por API con su nombre estándar                                                                                                                                                                                              | Decidido  |
| Forma                                          | Clase estática `Broadcast`; `/react` solo con `useSharedState`                                                                                                                                                                                          | Decidido  |
| Nombres                                        | Los de la sección 10                                                                                                                                                                                                                                    | Decidido  |
| Escuchar en React                              | `useEffect` con `subscribe`; sin hook de escucha                                                                                                                                                                                                        | Decidido  |
| Namespaces                                     | `root` interno para los globales; `Broadcast.in('…')`; declarados en `interface Namespaces`; agrupación por convención                                                                                                                                  | Decidido  |
| Archivos del proyecto                          | `src/web/broadcast-channel/channels.type.ts` (con `export {}`) y `config.ts`, siempre creados; `src/web/` y `src/providers/` son carpetas nuevas del estándar y se agregan a `architecture.md` en el change                                             | Decidido  |
| Carpetas de la librería                        | Jerarquía por ámbito (sección 2), no una carpeta por pieza; `broadcast-channel/index.ts` es la clase y `react/index.ts` el hook                                                                                                                         | Decidido  |
| Alias y capas de las carpetas nuevas           | `@web/*` (paquetes y `lib`) y `@providers/*` (paquetes, `i18n` y `web`); se agregan a `architecture.md`                                                                                                                                                 | Decidido  |
| Dónde vive un `sharedState` del proyecto       | En `broadcast-state/` (no `store/`), con la vista como nivel mínimo: `views/<feature>/broadcast-state/`, `src/broadcast-state/` (`@broadcast-state/*`) o `packages/common/src/broadcast-state/`; sin namespace por vista; se agrega a `architecture.md` | Decidido  |
| `config`                                       | `timeouts` (`ask` 300 ms, `countTabs` 100 ms, `waitFor` 30 000 ms) y `onSubscribeError`; sin `dev` ni `namespace`                                                                                                                                       | Decidido  |
| Prioridad de timeouts                          | La llamada → `config` → valor por defecto de la librería; todo en milisegundos                                                                                                                                                                          | Decidido  |
| Reintentos                                     | No hay: sin red no hay errores pasajeros                                                                                                                                                                                                                | Decidido  |
| Carga de `config.ts`                           | `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next)                                                                                                                                                                                          | Decidido  |
| `sharedState`                                  | En la primera versión; uno por canal (el segundo `initial` se ignora; se crea en un solo archivo); `set` con valor o función; pregunta al primer uso, en `pageshow` y en `resume`                                                                       | Decidido  |
| Nombres de escucha                             | `subscribe` devuelve `unsubscribe`; `unsubscribeAll` (esta pestaña) y `unsubscribeAllTabs`; actúan en ese momento y no quitan la sincronía de un `sharedState`                                                                                          | Decidido  |
| `reset`                                        | Solo para `sharedState`: `estado.reset()`, `Broadcast.in(ns).reset()`, `Broadcast.reset()`; en todas las pestañas                                                                                                                                       | Decidido  |
| `dispose`                                      | Cierra canales, quita suscripciones y olvida estados solo en esta pestaña; para pruebas y recarga en caliente                                                                                                                                           | Decidido  |
| Persistir un `sharedState`                     | Futuro: opción de `config` (`persistState`) conectada a la librería de `localStorage`, `sessionStorage` y cookies; no está en esta versión                                                                                                              | Pendiente |
| `useSharedState`                               | Solo lee; `useSyncExternalStore` con `initial` al hidratar                                                                                                                                                                                              | Decidido  |
| Servidor                                       | Sin `window` no hace nada; valores de la tabla 8.1                                                                                                                                                                                                      | Decidido  |
| `answer` repetido                              | El último reemplaza al anterior                                                                                                                                                                                                                         | Decidido  |
| Mensajes ajenos                                | Se descartan y se avisa a `onSubscribeError`                                                                                                                                                                                                            | Decidido  |
| Navegadores                                    | Solo modernos; sin alternativa para los viejos                                                                                                                                                                                                          | Decidido  |
| i18n                                           | Opción `broadcast`, solo en modo cookie; reemplaza su canal interno; en Next va en `src/providers/I18nAppProvider.tsx`                                                                                                                                  | Decidido  |
| `timeout` de `waitFor`                         | Global en `config` (30 000 ms) y opcional en la llamada; deja de escuchar al cumplirse, vencer o cancelarse                                                                                                                                             | Decidido  |
| Canal del `sharedState`                        | Propio: `<namespace>:<canal>:state` (global `root:<canal>:state`); no se mezcla con `send`, `answer`, `ask` ni `subscribe` de `<canal>`; el tipo es el declarado para el canal                                                                          | Decidido  |
| `reset` de un namespace o global               | Un solo mensaje de control; cada pestaña reinicia los estados que tiene, aunque otra no los tenga                                                                                                                                                       | Decidido  |
| Despliegues                                    | Sin detección de versiones, handshake ni recarga forzada; errores de `subscribe` a `onSubscribeError`; al cambiar la forma de los datos se renombra el canal                                                                                            | Decidido  |
| Escribir en cada tecla                         | La librería no agrupa mensajes; se usa un debounce (librería futura del estándar)                                                                                                                                                                       | Decidido  |
| Pestañas dormidas o congeladas                 | Los estados se recuperan al despertar (`pageshow`, `resume`); un `send` perdido se pierde; un `unsubscribeAllTabs` perdido la deja suscrita como pestaña nueva; sin historial de mensajes                                                               | Decidido  |
| TypeScript                                     | 5.5 o posterior (peer opcional) para que `waitFor` estreche el tipo con `data => data.type === 'login'`                                                                                                                                                 | Decidido  |
| Próximas subrutas (`web-locks`, `web-storage`) | Fuera de este change                                                                                                                                                                                                                                    | Pendiente |
