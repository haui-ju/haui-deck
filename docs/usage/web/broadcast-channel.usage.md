# web/broadcast-channel: sincronizar pestañas del navegador

Diseño de `@haui-ju/web/broadcast-channel`, el primer envoltorio de `@haui-ju/web` (el paquete donde vive tu forma de usar las APIs del navegador). Aún no está implementado: este documento es la especificación que se revisa antes de escribir el código. Soporta **React (Vite)** y **Next**; la sección 8 recorre los casos y problemas de cada uno. Lo decidido y lo pendiente está en la tabla de la sección 11.

Cada API del navegador tiene su documento en `docs/usage/web/<api>.usage.md`; este es el de `BroadcastChannel`.

## 1. Convención

- **Un paquete** `@haui-ju/web`, **una subruta por API**, con el nombre estándar de la API en kebab-case.
- **Dentro de cada subruta**, una clase estática con nombre corto que no tapa el global del navegador. Un hook en `/react` solo cuando React necesita un puente (leer un valor que cambia); para escuchar basta un `useEffect`.
- **Sin dependencias.** React es dependencia opcional (*peer*), solo para `/react`.
- **Solo navegadores modernos.** Sin `window` (servidor) o sin la API, no hace nada y no lanza (sección 8.1).

| API del navegador | Subruta | Clase | Hook |
| --- | --- | --- | --- |
| `BroadcastChannel` | `@haui-ju/web/broadcast-channel` | `Broadcast` | `useSharedState` |
| `navigator.locks` (futuro) | `@haui-ju/web/web-locks` | `Locks` | por definir |
| `localStorage` / `sessionStorage` (futuro) | `@haui-ju/web/web-storage` | `Storage` | por definir |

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
      broadcast-channel.type.ts      Channels, Namespaces, Scope, SharedState, BroadcastConfig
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
        channelPool/                 un BroadcastChannel por nombre; lo usan Broadcast (close, closeAll) y scope
          index.ts
          __test__/
        envelope/                    sobre interno { kind, id, from, data }; lo usan channelPool y scope
          index.ts
          __test__/
        config/                      timeouts y onListenError; lo usan Broadcast, channelPool y scope
          index.ts
          __test__/
        isBrowser.ts                 hay window y BroadcastChannel; lo usan channelPool, scope y sharedState; sin partes propias
```

Si una segunda subruta (por ejemplo `web-locks`) necesita algo de aquí (como `isBrowser`), sube a `src/lib/` del paquete. Si una pieza gana o pierde consumidores durante la implementación, sube o baja según la regla de ámbito.

## 3. Archivos del proyecto

Cada proyecto tiene una carpeta `src/web/` con una carpeta por subruta de `@haui-ju/web` que use (cada una agrupa sus archivos, como `src/i18n/`). La skill los crea; los dos archivos existen siempre. `src/web/` y `src/providers/` son carpetas de primer nivel nuevas: llevan su alias (`@web/*` y `@providers/*`, en `tsconfig.json`, el bundler y vitest) y se agregan a `architecture.md` con sus capas. Se importan siempre por alias, nunca con `../`.

| Carpeta | Para qué | Puede importar de |
| --- | --- | --- |
| `src/web/` | configuración del proyecto para cada subruta de `@haui-ju/web` | paquetes y `lib` |
| `src/providers/` | providers de cliente que envuelven la app (hoy `I18nClientProvider`; mañana otros, como el de queries) | paquetes, `i18n` y `web` |

```
src/web/
  broadcast-channel/
    channels.type.ts    canales y namespaces (tipos)
    config.ts           Broadcast.config (timeouts y onListenError)
```

### `channels.type.ts`: canales y namespaces

Igual que las claves de i18n, los canales se declaran en el proyecto y todo queda tipado. La librería exporta las interfaces vacías `Channels` y `Namespaces`; el proyecto las completa aquí.

```ts
import type { AuthChannels } from '@repo/core';

declare module '@haui-ju/web/broadcast-channel' {
  interface Channels {
    session:
      | { type: 'login'; redirectUrl: string }
      | { type: 'logout'; redirect: boolean };
  }
  interface Namespaces {
    shop: {
      cart: { items: number };
      stock: { sku: string; left: number };
    };
    auth: AuthChannels;
  }
}

export {};
```

- **`Channels`** son los canales globales: se usan con `Broadcast.listen`, `Broadcast.send`, etc.
- **`Namespaces`** agrupan canales: `Broadcast.in('shop').send('cart', …)`. La agrupación es una convención (la vista de shop usa los canales de `shop`); la librería no restringe quién usa qué.
- **En un monorepo**, lo que comparten varias apps (como `AuthChannels`) vive en `@repo/core`, así todas coinciden en la forma del mensaje.
- **`export {}` es obligatorio.** Hace que el archivo sea un módulo. Sin él, TypeScript toma el `declare module` como global y **reemplaza** los tipos de la librería en vez de completarlos (`Broadcast` deja de existir para TypeScript). Un `import` (como el de `@repo/core`) también lo cumple, pero el `export {}` se deja siempre.
- **`.type.ts` y no `.d.ts`**: es el estándar del proyecto y `skipLibCheck` no revisa los `.d.ts`.
- Sin declarar nada, los canales aceptan cualquier nombre y cualquier dato clonable (útil para probar).

Enviar datos con la forma equivocada, a un canal o a un namespace que no existe, no compila:

```ts
Broadcast.in('shop').send('cart', { items: 'tres' });
Broadcast.in('shop').send('carrito', { items: 3 });
Broadcast.in('tienda').send('cart', { items: 3 });
```

### `config.ts`: opciones

```ts
import { Broadcast } from '@haui-ju/web/broadcast-channel';

Broadcast.config({
  timeouts: { ask: 300, countTabs: 100, waitFor: 30_000 },
  onListenError: (error, channel) => console.error(error, channel),
});
```

- **`timeouts`** (en milisegundos, como todo el estándar: `30_000` son 30 s) es el tiempo de espera global de `ask`, `countTabs` y `waitFor`. Cada llamada puede pasar su propio `timeout`, que tiene prioridad. Orden: **la llamada → `config` → el valor por defecto de la librería** (300, 100 y 30 000 ms). El archivo generado trae los valores por defecto escritos.
- **Sin reintentos.** `BroadcastChannel` no usa red: un `ask` sin respuesta significa que no hay otra pestaña o que ninguna respondió a tiempo, no un error pasajero. Para esperar más se sube el `timeout`.
- **`onListenError`** recibe lo que falla al escuchar: un mensaje que el navegador no pudo leer (`messageerror`), un mensaje ajeno sin nuestro sobre, o una función de `listen` que lanzó (las demás siguen recibiendo el mensaje). Sin `config`, esos errores van a `console.error`.

Se carga una vez, antes de cualquier `listen` o `send`, en un archivo que solo corre en el navegador:

| Proyecto | Dónde |
| --- | --- |
| React (Vite) | Primera línea de `src/main.tsx`: `import '@web/broadcast-channel/config';` |
| Next | `src/instrumentation-client.ts` (Next lo ejecuta en el navegador antes de hidratar): `import '@web/broadcast-channel/config';` |

## 4. API

Todos los métodos existen igual en `Broadcast` (canales globales) y en `Broadcast.in('<namespace>')` (canales del namespace).

### Escuchar y enviar

```ts
import { Broadcast } from '@haui-ju/web/broadcast-channel';

const stop = Broadcast.listen('session', {
  login: data => router.push(data.redirectUrl),
  logout: data => auth.clear({ redirect: data.redirect }),
});

Broadcast.send('session', { type: 'logout', redirect: true });

stop();
```

- **`listen(canal, función)`** escucha y devuelve cómo dejar de escuchar. Si los mensajes del canal tienen `type`, acepta un objeto con una función por tipo, cada una con el mensaje ya tipado; los tipos sin función se ignoran.
- **`send(canal, datos)`** lo reciben las **demás** pestañas del mismo origen, no la que envía (así funciona la API del navegador). Con `{ includeSelf: true }` también llega a los `listen` de esta pestaña, y así el logout se maneja en un solo lugar:

```ts
Broadcast.listen('session', { logout: () => auth.clear() });
Broadcast.send('session', { type: 'logout', redirect: true }, { includeSelf: true });
```

- Todos los `listen` de un canal comparten un solo `BroadcastChannel`, que se abre con el primer uso y se cierra solo cuando ya nadie escucha.
- Si los datos no se pueden clonar (una función, un elemento del DOM), `send` lanza un error que nombra el canal.

### Preguntar y responder

Una pestaña que se abre después no recibe los mensajes anteriores. Con `ask` pregunta y otra pestaña responde con `answer`:

```ts
Broadcast.in('shop').answer('cart', () => cartState.get());

const cart = await Broadcast.in('shop').ask('cart');
```

- `ask` devuelve la primera respuesta, o `undefined` si no hay otras pestañas o nadie responde antes del `timeout` (300 ms por defecto). Acepta `signal` para cancelar.
- `answer` registra una función por canal (puede ser `async`) y devuelve cómo quitarla. Si se registra otra en el mismo canal, **la última reemplaza a la anterior** (así la recarga en caliente no la duplica ni lanza).

### Esperar un mensaje

```ts
window.open('/login');

const login = await Broadcast.waitFor('session', data => data.type === 'login', { timeout: 120_000 });

if (login) router.push(login.redirectUrl);
```

`waitFor` escucha hasta que pase lo primero de tres cosas, y entonces deja de escuchar solo: llega un mensaje que cumple la condición (lo devuelve), vence el `timeout` (devuelve `undefined`; 30 000 ms por defecto, o el del `config` o la llamada) o se cancela con `signal` (devuelve `undefined`). Lo que llegue después no lo recibe: para seguir esperando se llama otra vez, y para escuchar siempre está `listen`. Nunca queda una espera colgada.

| | `listen` | `ask` | `waitFor` |
| --- | --- | --- | --- |
| Qué hace | escucha todos los mensajes | pregunta y espera la respuesta de un `answer` | espera un mensaje que cumpla una condición |
| Cuántas veces | hasta `stop()` | una | una |
| Tiempo de espera | no tiene | 300 ms | 30 000 ms |
| Caso típico | reaccionar siempre al logout | el carrito actual al abrir una pestaña | esperar el login de otra pestaña |

 La pestaña de login solo hace `Broadcast.send('session', { type: 'login', redirectUrl })`.

### Cuántas pestañas hay

```ts
const tabs = await Broadcast.in('shop').countTabs('cart');
```

Cuenta las pestañas con ese canal abierto, incluida la actual; espera respuestas hasta el `timeout` (100 ms por defecto). Los iframes del mismo origen cuentan como pestañas.

### Estado compartido

Los métodos anteriores **envían mensajes**: pasan y se van. `sharedState` **tiene un valor**, que vive en cada pestaña y se mantiene igual en todas.

```ts
export const cartState = Broadcast.in('shop').sharedState('cart', { items: 0 });

cartState.get();
cartState.set({ items: 3 });
cartState.set(cart => ({ items: cart.items + 1 }));
const stop = cartState.subscribe(cart => render(cart));
cartState.initial;
```

Por dentro son los mismos métodos, ya armados: `listen` (actualiza el valor cuando otra pestaña lo cambia), `answer` (responde a las pestañas nuevas), `ask` (al primer uso en el navegador pregunta el valor actual, para no arrancar en el inicial) y `send` (en cada `set`). Sin `sharedState`, cada valor compartido serían unas 25 líneas escritas a mano.

- **`get`** lee el valor actual. **`set`** acepta un valor o una función del valor anterior, y avisa a las demás pestañas. **`subscribe`** avisa de cada cambio (de esta pestaña o de otra) y devuelve cómo dejar de escuchar. **`initial`** es el valor inicial (lo usa la hidratación, sección 8.3).
- **Uno por canal:** llamar dos veces a `sharedState('cart', …)` devuelve el mismo estado.
- **Vuelve a preguntar** cuando la página sale de la caché atrás/adelante (`pageshow`) o se descongela una pestaña dormida (`resume`), porque en ese tiempo se perdió mensajes.
- **No guarda nada:** si se cierran todas las pestañas, vuelve al inicial.

### Errores y cierre

```ts
Broadcast.in('shop').close('cart');
Broadcast.closeAll();
```

`close` cierra un canal y quita sus escuchas. `closeAll` cierra todos, globales y de namespaces (pruebas y recarga en caliente). Los errores al escuchar van a `onListenError` (sección 3).

## 5. Nombres internos

El usuario nunca ve estos nombres; están aquí para entender qué pasa en el navegador.

| Código | Canal real |
| --- | --- |
| `Broadcast.send('session', …)` | `root:session` |
| `Broadcast.in('shop').send('cart', …)` | `shop:cart` |

- `root` es el namespace interno de los canales globales y está reservado: declarar un namespace `root` no compila.
- Ni el namespace ni el canal pueden llevar `:` (lanza un error), porque `a:b` + `c` chocaría con `a` + `b:c`.
- El prefijo evita chocar con otras librerías que usen `new BroadcastChannel('cart')` a mano.

## 6. React

### Leer un estado compartido

```tsx
import type { FC } from 'react';
import { useSharedState } from '@haui-ju/web/broadcast-channel/react';
import { cartState } from '@store/cartState';

/**
 * Botón con el número de items del carrito, igual en todas las pestañas.
 */
const CartBadge: FC = () => {
  const cart = useSharedState(cartState);
  return <button onClick={() => cartState.set(cart => ({ items: cart.items + 1 }))}>{cart.items}</button>;
};

export default CartBadge;
```

`cartState` (el `sharedState` de la sección 4) vive en el `store/` de su ámbito: el del proyecto si lo usan 2 o más vistas, el de la vista si no.

- `useSharedState(estado)` **solo lee**: devuelve el valor y vuelve a pintar cuando cambia. Para escribir se usa `cartState.set`, igual que fuera de React.
- Por dentro es `useSyncExternalStore(estado.subscribe, estado.get, () => estado.initial)`, la API oficial de React para estados externos: evita pintados a medias en el renderizado concurrente y usa `initial` al hidratar (sección 8.3).
- Varios componentes con el mismo `cartState` siempre coinciden, porque leen el mismo estado.

### Ejemplo completo: un carrito compartido

**1. El canal**, en `src/web/broadcast-channel/channels.type.ts`:

```ts
declare module '@haui-ju/web/broadcast-channel' {
  interface Namespaces {
    shop: {
      cart: { lines: { sku: string; qty: number }[] };
    };
  }
}

export {};
```

**2. El estado y sus acciones**, en `src/store/cartState.ts` (lo usan 2 o más vistas: tienda, carrito y checkout). Se crea una sola vez y se importa donde haga falta:

```ts
import { Broadcast } from '@haui-ju/web/broadcast-channel';

/** Carrito del usuario, igual en todas las pestañas abiertas; vuelve a vacío al cerrarlas todas. */
export const cartState = Broadcast.in('shop').sharedState('cart', { lines: [] });

/** Suma una unidad del producto; si no estaba, lo agrega. */
export const addToCart = (sku: string): void =>
  cartState.set(cart => {
    const found = cart.lines.some(line => line.sku === sku);
    if (!found) return { lines: [...cart.lines, { sku, qty: 1 }] };
    return {
      lines: cart.lines.map(line => {
        if (line.sku !== sku) return line;
        return { ...line, qty: line.qty + 1 };
      }),
    };
  });

/** Quita el producto del carrito. */
export const removeFromCart = (sku: string): void =>
  cartState.set(cart => ({ lines: cart.lines.filter(line => line.sku !== sku) }));
```

Las acciones que solo asignan este estado viven en su mismo archivo, como en un store (`state-and-data.md`).

**3. Leer**: el contador del header. Se vuelve a pintar solo cuando el carrito cambia, en esta pestaña o en otra:

```tsx
import type { FC } from 'react';
import { useSharedState } from '@haui-ju/web/broadcast-channel/react';
import { cartState } from '@store/cartState';

/**
 * Cantidad total de productos del carrito.
 */
const CartCount: FC = () => {
  const cart = useSharedState(cartState);
  const total = cart.lines.reduce((sum, line) => sum + line.qty, 0);
  return <span>{total}</span>;
};

export default CartCount;
```

**4. Escribir**: el componente llama a la acción del paso 2. Como `set` recibe una función, parte siempre del valor actual, aunque otra pestaña lo haya cambiado un momento antes:

```tsx
import type { FC } from 'react';
import { addToCart } from '@store/cartState';

interface Props {
  sku: string;
}

/**
 * Botón "Agregar" de una tarjeta de producto.
 *
 * @param sku - `string`. Producto que suma al carrito.
 */
const AddToCart: FC<Props> = ({ sku }) => <button onClick={() => addToCart(sku)}>Agregar</button>;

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
const stop = cartState.subscribe(cart => {
  document.title = `Tienda (${cart.lines.length})`;
});
```

**Qué pasa en el navegador**, con tres pestañas:

| Momento | Pestaña A | Pestaña B | Pestaña C |
| --- | --- | --- | --- |
| A agrega un producto | `set`: pinta 1 y envía | recibe y pinta 1 | (aún no existe) |
| B agrega otro | recibe y pinta 2 | `set`: pinta 2 y envía | (aún no existe) |
| Se abre C | responde con su `answer` | responde con su `answer` | pinta 0 (el inicial), pregunta con `ask` y pinta 2 con la primera respuesta |
| Se cierran A, B y C | | | el carrito se pierde: la próxima pestaña arranca en 0 |

En Next, C pinta primero el 0 del HTML del servidor y, al hidratar, el 2 (sección 8.3). En Vite, si la respuesta llega antes del primer render, C pinta 2 directamente.

### Otros usos

| Estado | Dónde vive | Para qué |
| --- | --- | --- |
| `Broadcast.in('products').sharedState('filters', { q: '', sort: 'price' })` | `views/products/store/filtersState.ts` (solo lo usa esa vista) | Los filtros siguen iguales si el usuario abre la vista en otra pestaña |
| `Broadcast.sharedState('player', { muted: false })` | `src/store/playerState.ts` | Silenciar el reproductor en una pestaña lo silencia en todas |
| `Broadcast.in('docs').sharedState('reader', { fontSize: 16 })` | `views/docs/store/readerState.ts` | Cambiar el tamaño de letra en una pestaña lo cambia en todas las de la documentación |

### Cuándo no usar `sharedState`

- **Para recordar datos entre visitas:** no guarda nada. Para eso está `web-storage` (futuro) o el backend.
- **Para datos grandes o que no se pueden clonar:** cada `set` copia el valor completo a cada pestaña, y las funciones, las clases con métodos y los elementos del DOM no se pueden clonar (`set` lanza, como `send`). Se comparten ids y datos pequeños.
- **Para estado de una sola pestaña:** si nada tiene que verse igual en otra pestaña, es un store de zustand normal (`state-and-data.md`).
- **Cuando dos pestañas no pueden escribir a la vez:** gana el último `set` (sección 9).

### Escuchar en un componente

No hay hook: `listen` devuelve cómo dejar de escuchar, justo lo que un `useEffect` espera.

```tsx
useEffect(() => Broadcast.in('shop').listen('stock', data => markSoldOut(data.sku)), []);
```

### Enviar desde un componente

No hace falta un hook: se llama donde ocurre la acción.

```tsx
import type { FC } from 'react';
import { cartState } from '@store/cartState';

/**
 * Botón que suma un item al carrito.
 */
const AddToCart: FC = () => {
  const add = () => cartState.set(cart => ({ items: cart.items + 1 }));
  return <button onClick={add}>Agregar</button>;
};

export default AddToCart;
```

## 7. Con i18n

i18n no depende de `@haui-ju/web`: recibe la sincronía como opción (`broadcast`). Sin ella, cada pestaña va por su cuenta. Solo aplica en **modo cookie**: en modo URL cada pestaña sigue su URL y no hay sincronía entre pestañas.

### React (Vite)

```ts
import { Broadcast } from '@haui-ju/web/broadcast-channel';

export const i18n = createI18n({
  locales: ['es', 'en'] as const,
  defaultLocale: 'es',
  loaders,
  resolve: resolveLocale,
  persist: { storage: 'cookie', save: saveLocale },
  broadcast: Broadcast,
});
```

### Next

El layout es un componente de servidor, y Next no deja pasar una clase o función a un componente de cliente ("Functions cannot be passed directly to Client Components"). Por eso `broadcast` se pasa en un provider de cliente del proyecto, que genera la skill de i18n en `src/providers/I18nClientProvider.tsx` (un archivo: no tiene partes propias; es un componente, con `FC` y `export default`):

```tsx
'use client';

import type { ComponentProps, FC } from 'react';
import { Broadcast } from '@haui-ju/web/broadcast-channel';
import { I18nProvider } from '@haui-ju/i18n/next/client';

type Props = Omit<ComponentProps<typeof I18nProvider>, 'broadcast'>;

/**
 * Provider de i18n para Next que le pasa `Broadcast` desde el cliente.
 * @param props Las mismas props de `I18nProvider`, menos `broadcast`.
 */
const I18nClientProvider: FC<Props> = props => <I18nProvider {...props} broadcast={Broadcast} />;

export default I18nClientProvider;
```

El layout importa `import I18nClientProvider from '@providers/I18nClientProvider';` y usa `<I18nClientProvider {...i18n}>` en lugar de `<I18nProvider {...i18n}>`.

### Qué hace i18n con `broadcast`

- Avisa a las demás pestañas cuando cambia el idioma o termina un guardado pendiente.
- Al abrir una pestaña, pregunta a las otras el idioma actual con `ask` (arregla el caso de la pestaña que aún no escuchaba cuando otra cambió el idioma).
- Deja de usar su canal interno actual.

## 8. Casos y problemas en Next y React

### 8.1 El servidor

Node tiene `BroadcastChannel` como global y funciona entre hilos del mismo proceso, así que "si no existe la API, no hace nada" no protege al servidor de Next. Sin una regla, un `send` en el servidor llegaría a otras peticiones, y un `sharedState` (que se crea una vez por proceso) mezclaría el valor de un usuario con el de otro.

**Regla:** sin `window`, la librería no hace nada y cada método devuelve al instante algo predecible.

| Método | En el servidor |
| --- | --- |
| `listen`, `answer` | No registran nada; devuelven una función que no hace nada |
| `send`, `close`, `closeAll`, `sharedState().set` | No hacen nada |
| `ask`, `waitFor` | `undefined` al instante (no esperan el `timeout`) |
| `countTabs` | `0` |
| `sharedState().get` | El valor inicial |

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

- Al cambiar de ruta, los componentes se desmontan y sus `listen` se quitan con la limpieza del `useEffect`; el canal se cierra solo si nadie más lo usa.
- Los `sharedState` viven en el módulo y sobreviven a las navegaciones del cliente; una recarga completa vuelve al inicial y pregunta otra vez.
- `src/web/broadcast-channel/config.ts` se carga (`@web/broadcast-channel/config`) en `instrumentation-client.ts`, que solo corre en el navegador (Next 15.3 o posterior; el peer de i18n ya exige Next 16).

### 8.5 React sin SSR (Vite)

No hay servidor ni hidratación: el primer render ya usa `get`. Si otra pestaña responde el `ask` después del primer render, el componente vuelve a pintar con el valor real.

### 8.6 Modo estricto de React (desarrollo)

React monta, desmonta y vuelve a montar cada efecto. El `useEffect` de `listen` abre, cierra y vuelve a abrir el canal en milisegundos; el pool de canales lo aguanta sin perder mensajes, y una prueba lo cubre. `useSyncExternalStore` también se suscribe dos veces sin efectos raros.

### 8.7 Recarga en caliente (Vite y Next en desarrollo)

Al guardar un archivo, su módulo se vuelve a ejecutar:

- `sharedState('cart', …)` devuelve el mismo estado: no se crea uno segundo.
- `answer` reemplaza al anterior: no se duplica ni lanza.
- Un `listen` escrito fuera de un componente se duplica en cada recarga: `listen` va dentro de un `useEffect` o guardando su `stop`.

### 8.8 Caché atrás/adelante y pestañas congeladas

Una página restaurada desde la caché atrás/adelante, o una pestaña que Chrome congeló para ahorrar memoria, se perdió los mensajes de mientras tanto. `sharedState` vuelve a preguntar en `pageshow` (restaurada) y `resume` (descongelada). Los `listen` no recuperan lo perdido: si un canal necesita el último valor, es un `sharedState`.

### 8.9 Iframes

- Un iframe del **mismo origen** recibe los mensajes igual que una pestaña y cuenta en `countTabs`.
- Un iframe de **otro sitio** tiene sus canales separados de los de la pestaña principal (el navegador los aísla por sitio de primer nivel): no se comunica con ella.

### 8.10 Mensajes ajenos y seguridad

Cualquier script del mismo origen puede abrir `root:cart` y enviar lo que quiera (otra librería, otra app del mismo dominio o un XSS). Los tipos solo existen al compilar.

- La librería descarta los mensajes que no traen su sobre interno y avisa a `onListenError`.
- Los datos críticos (como `session`) se validan en el `listen` antes de actuar.

### 8.11 Monorepo con varias apps en el mismo dominio

Apps en puertos distintos son orígenes distintos y no se mezclan. Bajo el mismo dominio (varias zonas de Next detrás de un proxy), comparten origen:

- Los canales globales (`root`) llegan a todas: sirve justo para `session` (cerrar sesión en `web` la cierra en `docs`).
- Lo propio de cada app va en un namespace con su nombre (`Broadcast.in('web')`).

### 8.12 Pruebas del proyecto (Vitest)

Con `jsdom` hay `window` y también el `BroadcastChannel` de Node, y los archivos de prueba corren en hilos del mismo proceso: una prueba podría recibir mensajes de otro archivo.

```ts
afterEach(() => {
  Broadcast.closeAll();
});
```

Las pruebas de la propia librería aíslan cada caso con un namespace único.

## 9. Lo que no hace

- **No persiste nada.** Si no hay otra pestaña abierta, el mensaje se pierde y `sharedState` vuelve al inicial. Para recordar datos entre visitas está `web-storage` (futuro).
- **No funciona en el servidor ni en server actions** (sección 8.1): se envía en el cliente.
- **No resuelve escrituras simultáneas.** Si dos pestañas hacen `set` casi al mismo tiempo, gana la última y un incremento se pierde. Evitarlo necesita Web Locks (`web-locks`, futuro).
- **No elige una pestaña líder.** También es trabajo de `web-locks`.
- **No cruza orígenes ni navegadores.** La sincronía entre dispositivos la da el backend (en i18n, `resolve`).
- **No da soporte a navegadores viejos** sin `BroadcastChannel` (Safari anterior a 15.4): ahí no hace nada.

## 10. Nombres de la API

| Nombre | Qué hace |
| --- | --- |
| `Broadcast` | Clase estática con los canales globales |
| `Broadcast.in(namespace)` | Los mismos métodos sobre los canales de un namespace |
| `listen` | Escucha un canal (función u objeto por `type`); devuelve cómo dejar de escuchar |
| `send` | Envía a las demás pestañas; `includeSelf` para recibirlo también |
| `ask` / `answer` | Preguntar a otra pestaña / responder lo que preguntan |
| `waitFor` | Espera un mensaje que cumpla una condición |
| `countTabs` | Cuenta las pestañas con el canal abierto |
| `sharedState` | Valor compartido entre pestañas: `get`, `set`, `subscribe`, `initial` |
| `close` / `closeAll` | Cierra un canal / todos |
| `config` | `timeouts` y `onListenError` |
| `useSharedState` | Lee un `sharedState` en React (`/react`) |

## 11. Decisiones

| Tema | Decisión | Estado |
| --- | --- | --- |
| Paquete | `@haui-ju/web`, una subruta por API con su nombre estándar | Decidido |
| Forma | Clase estática `Broadcast`; `/react` solo con `useSharedState` | Decidido |
| Nombres | Los de la sección 10 | Decidido |
| Escuchar en React | `useEffect` con `listen`; sin `useListener` | Decidido |
| Namespaces | `root` interno para los globales; `Broadcast.in('…')`; declarados en `interface Namespaces`; agrupación por convención | Decidido |
| Archivos del proyecto | `src/web/broadcast-channel/channels.type.ts` (con `export {}`) y `config.ts`, siempre creados; `src/web/` y `src/providers/` son carpetas nuevas del estándar y se agregan a `architecture.md` en el change | Decidido |
| Carpetas de la librería | Jerarquía por ámbito (sección 2), no una carpeta por pieza; `broadcast-channel/index.ts` es la clase y `react/index.ts` el hook | Decidido |
| Alias y capas de las carpetas nuevas | `@web/*` (paquetes y `lib`) y `@providers/*` (paquetes, `i18n` y `web`); se agregan a `architecture.md` | Decidido |
| Dónde vive un `sharedState` del proyecto | En `store/` de su ámbito, con su nombre (`store/cartState.ts`), no como hook; se agrega a `state-and-data.md` | Decidido |
| `config` | `timeouts` (`ask` 300 ms, `countTabs` 100 ms, `waitFor` 30 000 ms) y `onListenError`; sin `dev` ni `namespace` | Decidido |
| Prioridad de timeouts | La llamada → `config` → valor por defecto de la librería; todo en milisegundos | Decidido |
| Reintentos | No hay: sin red no hay errores pasajeros | Decidido |
| Carga de `config.ts` | `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next) | Decidido |
| `sharedState` | En la primera versión; uno por canal; `set` con valor o función; pregunta al primer uso, en `pageshow` y en `resume` | Decidido |
| `useSharedState` | Solo lee; `useSyncExternalStore` con `initial` al hidratar | Decidido |
| Servidor | Sin `window` no hace nada; valores de la tabla 8.1 | Decidido |
| `answer` repetido | El último reemplaza al anterior | Decidido |
| Mensajes ajenos | Se descartan y se avisa a `onListenError` | Decidido |
| Navegadores | Solo modernos; sin alternativa para los viejos | Decidido |
| i18n | Opción `broadcast`, solo en modo cookie; reemplaza su canal interno; en Next va en `src/providers/I18nClientProvider.tsx` | Decidido |
| `timeout` de `waitFor` | Global en `config` (30 000 ms) y opcional en la llamada; deja de escuchar al cumplirse, vencer o cancelarse | Decidido |
| Próximas subrutas (`web-locks`, `web-storage`) | Fuera de este change | Pendiente |
