type Untyped = Record<string, unknown>;

/**
 * Mapa de canales globales a partir de `Channels`: el mismo si el proyecto declaró algo, y si no cualquier nombre con datos `unknown`.
 */
export type ChannelMapOf<C extends object> = [keyof C] extends [never] ? Untyped : C;

/**
 * Nombres de namespace válidos a partir de `Namespaces`: los declarados (sin `root`), o cualquier `string` si no se declaró ninguno.
 */
export type NamespaceNameOf<N extends object> = [keyof Omit<N, 'root'>] extends [never]
  ? string
  : keyof Omit<N, 'root'> & string;

/**
 * Canales de un namespace a partir de `Namespaces`: los que declaró `N[K]`, o cualquier nombre con datos `unknown` si no se declaró nada.
 */
export type NamespaceChannelsOf<N extends object, K extends string> = [
  keyof Omit<N, 'root'>,
] extends [never]
  ? Untyped
  : K extends keyof Omit<N, 'root'>
    ? Omit<N, 'root'>[K]
    : never;

type MessageTypes<D> = D extends { type: infer T extends string } ? T : never;

/**
 * Objeto con una función por `type` del mensaje, cada una con el mensaje ya estrechado; los tipos sin función se ignoran. En un canal sin tipos declarados acepta cualquier `type`.
 */
export type TypedHandlers<D> = unknown extends D
  ? Record<string, ((data: unknown) => void) | undefined>
  : [MessageTypes<D>] extends [never]
    ? never
    : { [T in MessageTypes<D>]?: (data: Extract<D, { type: T }>) => void };

/**
 * Lo que recibe `subscribe`: una función para todos los mensajes, o un objeto con una función por `type`.
 */
export type Listener<D> = ((data: D) => void) | TypedHandlers<D>;

/**
 * Nombres de canal de un mapa.
 */
export type ChannelOf<M extends object> = keyof M & string;

/**
 * Opciones de `send`.
 */
export interface SendOptions {
  /** `boolean`. Si es `true`, el mensaje también llega a los `subscribe` de esta pestaña. */
  includeSelf?: boolean;
}

/**
 * Opciones de `ask`.
 */
export interface AskOptions {
  /** `number`. Milisegundos de espera, de 0 a 2 147 483 647; si falta usa el de `config` y luego 300. */
  timeout?: number;
  /** `AbortSignal`. Cancela la pregunta y devuelve `undefined`. */
  signal?: AbortSignal;
}

/**
 * Opciones de `waitFor`.
 */
export interface WaitForOptions {
  /** `number`. Milisegundos de espera, de 0 a 2 147 483 647; si falta usa el de `config` y luego 30 000. */
  timeout?: number;
  /** `AbortSignal`. Cancela la espera y devuelve `undefined`. */
  signal?: AbortSignal;
}

/**
 * Opciones de `countTabs`.
 */
export interface CountTabsOptions {
  /** `number`. Milisegundos de espera, de 0 a 2 147 483 647; si falta usa el de `config` y luego 100. */
  timeout?: number;
}

/**
 * Valor compartido entre pestañas, creado con `sharedState`.
 */
export interface SharedState<T> {
  /** Lee el valor actual. */
  get: () => T;
  /** Cambia el valor (o lo calcula desde el anterior) y avisa a las demás pestañas. */
  set: (next: T | ((previous: T) => T)) => void;
  /** Avisa de cada cambio, de esta pestaña o de otra; devuelve `unsubscribe`. */
  subscribe: (listener: (value: T) => void) => () => void;
  /** Vuelve el valor al inicial en esta pestaña y en todas las demás. */
  reset: () => void;
  /** Valor inicial; lo usa la hidratación. */
  readonly initial: T;
}

/**
 * Opciones de `sharedState`.
 */
export interface SharedStateOptions<T> {
  /** `(value) => value is T`. Se aplica a cada valor recibido (mensajes y respuestas de `ask`); si devuelve `false` o lanza, el valor se ignora y se avisa a `onSubscribeError`. Reemplaza la revisión de forma por defecto. */
  validate?: (value: unknown) => value is T;
}

/**
 * Los métodos de un mapa de canales; existen igual en `Broadcast` (globales) y en `Broadcast.in(namespace)`.
 */
export interface Scope<M extends object> {
  /** Escucha un canal (función u objeto por `type`); devuelve `unsubscribe`. */
  subscribe: <K extends ChannelOf<M>>(channel: K, listener: Listener<M[K]>) => () => void;
  /** Envía a las demás pestañas; con `includeSelf` también a esta. */
  send: <K extends ChannelOf<M>>(channel: K, data: M[K], options?: SendOptions) => void;
  /** Pregunta a otra pestaña; devuelve la primera respuesta o `undefined`. */
  ask: <K extends ChannelOf<M>>(channel: K, options?: AskOptions) => Promise<M[K] | undefined>;
  /** Responde lo que preguntan con `ask`; el último registro reemplaza al anterior. */
  answer: <K extends ChannelOf<M>>(channel: K, responder: () => M[K] | Promise<M[K]>) => () => void;
  /** Espera un mensaje que cumpla la condición; `undefined` si vence el tiempo o se cancela. */
  waitFor: {
    <K extends ChannelOf<M>, S extends M[K]>(
      channel: K,
      predicate: (data: M[K]) => data is S,
      options?: WaitForOptions
    ): Promise<S | undefined>;
    <K extends ChannelOf<M>>(
      channel: K,
      predicate: (data: M[K]) => boolean | Promise<boolean>,
      options?: WaitForOptions
    ): Promise<M[K] | undefined>;
  };
  /** Cuenta las pestañas con el canal abierto, incluida la actual. */
  countTabs: <K extends ChannelOf<M>>(channel: K, options?: CountTabsOptions) => Promise<number>;
  /** Valor compartido entre pestañas; uno por canal. */
  sharedState: <K extends ChannelOf<M>>(
    channel: K,
    initial: M[K],
    options?: SharedStateOptions<M[K]>
  ) => SharedState<M[K]>;
  /** Quita las suscripciones de usuario de un canal en esta pestaña. */
  unsubscribeAll: <K extends ChannelOf<M>>(channel: K) => void;
  /** Quita las suscripciones de usuario de un canal en todas las pestañas. */
  unsubscribeAllTabs: <K extends ChannelOf<M>>(channel: K) => void;
  /** Reinicia los `sharedState` de este namespace en todas las pestañas. */
  reset: () => void;
}

/**
 * Tiempos de espera globales, en milisegundos.
 */
export interface Timeouts {
  ask: number;
  countTabs: number;
  waitFor: number;
}

/**
 * Opciones de `Broadcast.config`.
 */
export interface BroadcastConfig {
  /** Tiempos de espera globales de `ask`, `countTabs` y `waitFor`, en milisegundos (0 a 2 147 483 647); `undefined` en uno vuelve a su valor por defecto. */
  timeouts?: { [K in keyof Timeouts]?: Timeouts[K] | undefined };
  /** Recibe lo que falla al escuchar: un mensaje ilegible, un mensaje ajeno sin sobre, un valor de `sharedState` inválido o una función (también `async`) que lanzó; `undefined` vuelve a `console.error`. */
  onSubscribeError?: ((error: unknown, channel: string) => void) | undefined;
}
