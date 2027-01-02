import type {
  BroadcastConfig,
  ChannelMapOf,
  NamespaceChannelsOf,
  NamespaceNameOf,
  Scope,
} from './broadcast-channel.type';
import { closeAll } from '@lib/channelPool';
import { configure } from '@lib/config';
import { createScope, disposeAllScopes, resetAllScopes } from '@lib/scope';

export type {
  AskOptions,
  BroadcastConfig,
  CountTabsOptions,
  Listener,
  Scope,
  SendOptions,
  SharedState,
  SharedStateOptions,
  Timeouts,
  TypedHandlers,
  WaitForOptions,
} from './broadcast-channel.type';

/**
 * Canales globales del proyecto. El proyecto la completa con `declare module '@haui-ju/web/broadcast-channel'`; sin declarar nada acepta cualquier nombre y cualquier dato clonable.
 *
 * @example
 * declare module '@haui-ju/web/broadcast-channel' {
 *   interface Channels {
 *     session: { type: 'login'; redirectUrl: string } | { type: 'logout'; redirect: boolean };
 *   }
 * }
 */
export interface Channels {}

/**
 * Namespaces del proyecto, cada uno con sus canales. `root` está reservado para los canales globales: declararlo no compila.
 *
 * @example
 * declare module '@haui-ju/web/broadcast-channel' {
 *   interface Namespaces {
 *     shop: { cart: { items: number } };
 *   }
 * }
 */
export interface Namespaces {
  root?: never;
}

/**
 * Mapa de canales globales: `Channels` si el proyecto lo declaró, y si no cualquier nombre con datos `unknown`.
 */
export type ChannelMap = ChannelMapOf<Channels>;

/**
 * Nombres de namespace válidos: los declarados en `Namespaces`, o cualquier `string` si no se declaró ninguno.
 */
export type NamespaceName = NamespaceNameOf<Namespaces>;

/**
 * Canales de un namespace: los que declaró `Namespaces[N]`, o cualquier nombre con datos `unknown` si no se declaró nada.
 */
export type NamespaceChannels<N extends string> = NamespaceChannelsOf<Namespaces, N>;

const root = createScope('root') as unknown as Scope<ChannelMap>;

/**
 * Sincroniza las pestañas del navegador por `BroadcastChannel`. Los métodos estáticos usan los canales globales (`root:<canal>`); `Broadcast.in(namespace)` da los mismos métodos sobre los canales de un namespace (`<namespace>:<canal>`). Sin navegador (servidor) no hace nada y nunca lanza; importarla no tiene efectos.
 *
 * @example
 * const unsubscribe = Broadcast.subscribe('session', { logout: () => auth.clear() });
 * Broadcast.send('session', { type: 'logout', redirect: true }, { includeSelf: true });
 * const cart = await Broadcast.in('shop').ask('cart');
 */
export class Broadcast {
  /**
   * Escucha un canal global (función u objeto con una función por `type`); devuelve `unsubscribe`.
   *
   * @example
   * const unsubscribe = Broadcast.subscribe('session', data => console.log(data));
   */
  static readonly subscribe: Scope<ChannelMap>['subscribe'] = root.subscribe;

  /**
   * Envía a las demás pestañas; con `{ includeSelf: true }` también a los `subscribe` de esta. Lanza un error que nombra el canal si los datos no se pueden clonar.
   *
   * @example
   * Broadcast.send('session', { type: 'logout', redirect: true });
   */
  static readonly send: Scope<ChannelMap>['send'] = root.send;

  /**
   * Pregunta a otra pestaña y devuelve la primera respuesta de un `answer`, o `undefined` si nadie responde antes del `timeout` (300 ms por defecto) o se cancela con `signal`.
   *
   * @example
   * const cart = await Broadcast.ask('cart', { timeout: 500 });
   */
  static readonly ask: Scope<ChannelMap>['ask'] = root.ask;

  /**
   * Responde lo que otras pestañas preguntan con `ask`; el último registro del canal reemplaza al anterior. Devuelve cómo quitarlo.
   *
   * @example
   * Broadcast.answer('cart', () => cartState.get());
   */
  static readonly answer: Scope<ChannelMap>['answer'] = root.answer;

  /**
   * Espera un mensaje que cumpla la condición y lo devuelve; `undefined` si vence el `timeout` (30 000 ms por defecto) o se cancela con `signal`. Después deja de escuchar sola.
   *
   * @example
   * const login = await Broadcast.waitFor('session', data => data.type === 'login');
   */
  static readonly waitFor: Scope<ChannelMap>['waitFor'] = root.waitFor;

  /**
   * Cuenta las pestañas con el canal abierto, incluida la actual; espera respuestas hasta el `timeout` (100 ms por defecto).
   *
   * @example
   * const tabs = await Broadcast.countTabs('session');
   */
  static readonly countTabs: Scope<ChannelMap>['countTabs'] = root.countTabs;

  /**
   * Valor compartido entre pestañas por el canal `root:<canal>:state`; llamarlo otra vez con el mismo canal devuelve el mismo estado e ignora el segundo valor inicial.
   *
   * @example
   * export const playerState = Broadcast.sharedState('player', { muted: false });
   */
  static readonly sharedState: Scope<ChannelMap>['sharedState'] = root.sharedState;

  /**
   * Quita las suscripciones de usuario de un canal global en esta pestaña; nunca quita la sincronía de un `sharedState`.
   *
   * @example
   * Broadcast.unsubscribeAll('session');
   */
  static readonly unsubscribeAll: Scope<ChannelMap>['unsubscribeAll'] = root.unsubscribeAll;

  /**
   * Quita las suscripciones de usuario de un canal global en todas las pestañas.
   *
   * @example
   * Broadcast.unsubscribeAllTabs('session');
   */
  static readonly unsubscribeAllTabs: Scope<ChannelMap>['unsubscribeAllTabs'] =
    root.unsubscribeAllTabs;

  /**
   * Reinicia todos los `sharedState` (globales y de todos los namespaces) en todas las pestañas, con un solo mensaje de control.
   *
   * @example
   * Broadcast.reset();
   */
  static reset(): void {
    resetAllScopes();
  }

  /**
   * Los mismos métodos sobre los canales de un namespace declarado en `Namespaces`. No puede estar vacío ni llevar `:`.
   *
   * @param namespace - `string`. Namespace declarado (`root` está reservado).
   * @returns `Scope`. Los métodos del namespace; su `reset` solo reinicia los estados de ese namespace.
   *
   * @example
   * Broadcast.in('shop').send('cart', { items: 3 });
   */
  static in<N extends NamespaceName>(namespace: N): Scope<NamespaceChannels<N>> {
    return createScope(namespace) as unknown as Scope<NamespaceChannels<N>>;
  }

  /**
   * Cambia las opciones globales: `timeouts` (ms) de `ask`, `countTabs` y `waitFor` y `onSubscribeError`. Cada llamada se suma a lo anterior; la llamada a un método tiene prioridad.
   *
   * @param config - `BroadcastConfig`. Opciones a cambiar.
   *
   * @example
   * Broadcast.config({ timeouts: { ask: 300, countTabs: 100, waitFor: 30_000 } });
   */
  static config(config: BroadcastConfig): void {
    configure(config);
  }

  /**
   * Cierra todos los canales, quita todas las suscripciones y olvida todos los estados, solo en esta pestaña y sin avisar a nadie. Para pruebas y recarga en caliente.
   *
   * @example
   * afterEach(() => Broadcast.dispose());
   */
  static dispose(): void {
    disposeAllScopes();
    closeAll();
  }
}
