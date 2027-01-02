import type { Scope } from '@broadcast/broadcast-channel.type';
import { acquire, post } from '@lib/channelPool';
import {
  describeStampProblem,
  describeTabProblem,
  INITIAL_VERSION,
  maxVersion,
  nextVersion,
  noteAcceptedWall,
  type Stamp,
  type Version,
} from '@lib/clock';
import { reportError, resolveTimeout, watchRejection } from '@lib/config';
import { createEnvelope, getTabId, type Envelope } from '@lib/envelope';
import { isBrowser } from '@lib/isBrowser';
import { assertNamespace, channelName, CONTROL_CHANNEL } from './lib/channelName';
import { race } from './lib/race';
import { createSharedState, type SharedStateHandle } from './sharedState';

type RawListener = ((data: unknown) => void) | Record<string, ((data: never) => void) | undefined>;

type ControlMessage =
  | ({ op: 'reset'; target: string } & Stamp)
  | { op: 'unsubscribeAll'; namespace: string; channel: string };

interface Subscription {
  listener: RawListener;
  user: boolean;
}

interface Registration {
  token: symbol;
  responder: () => unknown;
}

interface ScopeInternals {
  api: Scope<Record<string, unknown>>;
  maxVersion: () => Version;
  resetLocal: (version: Version) => void;
  dispose: () => void;
}

const scopes = new Map<string, ScopeInternals>();

const noop = (): void => undefined;

const call = (listener: RawListener, data: unknown): unknown => {
  if (typeof listener === 'function') return listener(data);
  const type = (data as { type?: unknown } | null)?.type;
  if (typeof type !== 'string' || !Object.hasOwn(listener, type)) return undefined;
  return (listener[type] as ((data: unknown) => unknown) | undefined)?.(data);
};

const assertHandlers = (handlers: object): void => {
  for (const [type, handler] of Object.entries(handlers)) {
    if (handler === undefined || typeof handler === 'function') continue;
    throw new Error(`El handler del type '${type}' de subscribe debe ser una función`);
  }
};

const assertListener = (listener: unknown): void => {
  if (typeof listener === 'function') return;
  if (typeof listener === 'object' && listener !== null && !Array.isArray(listener)) {
    assertHandlers(listener);
    return;
  }
  throw new Error(
    'El listener de subscribe debe ser una función o un objeto con una función por type'
  );
};

const timeoutOrRejection = (
  name: 'ask' | 'countTabs' | 'waitFor',
  callTimeout: number | undefined
): number | Promise<never> => {
  try {
    return resolveTimeout(name, callTimeout);
  } catch (error) {
    return Promise.reject(error);
  }
};

const resetVersionOf = (stamp: Stamp, tab: string): Version => ({ ...stamp, tab: `~${tab}` });

const createInternals = (namespace: string): ScopeInternals => {
  const subscriptions = new Map<string, Set<Subscription>>();
  const bindings = new Map<string, () => void>();
  const answerers = new Map<string, Registration>();
  const states = new Map<string, SharedStateHandle<unknown>>();
  let releaseControl: (() => void) | undefined;

  const deliverTo = (
    subscription: Subscription,
    name: string,
    data: unknown,
    copy: boolean
  ): void => {
    try {
      let given = data;
      if (copy) given = structuredClone(data);
      watchRejection(call(subscription.listener, given), name);
    } catch (error) {
      reportError(error, name);
    }
  };

  const deliver = (name: string, data: unknown, copyEach = false): void => {
    for (const subscription of [...(subscriptions.get(name) ?? [])]) {
      deliverTo(subscription, name, data, copyEach);
    }
  };

  const respond = async (name: string, envelope: Envelope): Promise<void> => {
    const registration = answerers.get(name);
    if (!registration) return;
    try {
      const value = await registration.responder();
      if (answerers.get(name) !== registration) return;
      post(name, createEnvelope('answer', value, envelope.id));
    } catch (error) {
      reportError(error, name);
    }
  };

  const onEnvelope =
    (name: string) =>
    (envelope: Envelope): void => {
      if (envelope.kind === 'message') deliver(name, envelope.data);
      if (envelope.kind === 'ask') void respond(name, envelope);
    };

  const maxStateVersion = (): Version => {
    let max = INITIAL_VERSION;
    for (const handle of states.values()) max = maxVersion(max, handle.version());
    return max;
  };

  const resetLocal = (version: Version): void => {
    for (const handle of states.values()) handle.resetLocal(version);
  };

  const removeUserSubscriptions = (name: string): void => {
    const current = subscriptions.get(name);
    if (!current) return;
    for (const subscription of [...current]) {
      if (subscription.user) current.delete(subscription);
    }
    if (current.size === 0) subscriptions.delete(name);
    syncBinding(name);
  };

  const onControl = (envelope: Envelope): void => {
    if (envelope.kind !== 'control' || typeof envelope.data !== 'object' || !envelope.data) return;
    const message = envelope.data as ControlMessage;
    if (message.op === 'reset' && (message.target === '*' || message.target === namespace)) {
      const problem =
        describeTabProblem(envelope.from) ?? describeStampProblem(message.wall, message.counter);
      if (problem) {
        reportError(
          new Error(`Reinicio con reloj inválido en '${CONTROL_CHANNEL}': ${problem}`),
          CONTROL_CHANNEL
        );
        return;
      }
      noteAcceptedWall(message.wall);
      resetLocal(resetVersionOf(message, envelope.from));
    }
    if (message.op === 'unsubscribeAll' && message.namespace === namespace) {
      removeUserSubscriptions(channelName(namespace, message.channel));
    }
  };

  const syncControl = (): void => {
    const needed = bindings.size > 0 || states.size > 0;
    if (needed && !releaseControl) releaseControl = acquire(CONTROL_CHANNEL, onControl);
    if (!needed && releaseControl) {
      releaseControl();
      releaseControl = undefined;
    }
  };

  const syncBinding = (name: string): void => {
    const needed = (subscriptions.get(name)?.size ?? 0) > 0 || answerers.has(name);
    const bound = bindings.has(name);
    if (needed && !bound) bindings.set(name, acquire(name, onEnvelope(name)));
    if (!needed && bound) {
      bindings.get(name)?.();
      bindings.delete(name);
    }
    syncControl();
  };

  const add = (name: string, listener: RawListener, user: boolean): (() => void) => {
    if (!isBrowser()) return noop;
    const subscription: Subscription = { listener, user };
    const current = subscriptions.get(name) ?? new Set<Subscription>();
    subscriptions.set(name, current);
    current.add(subscription);
    syncBinding(name);
    return () => {
      if (!current.delete(subscription)) return;
      if (current.size === 0 && subscriptions.get(name) === current) subscriptions.delete(name);
      syncBinding(name);
    };
  };

  const api: Scope<Record<string, unknown>> = {
    subscribe: (channel, listener) => {
      const name = channelName(namespace, channel);
      assertListener(listener);
      return add(name, listener as RawListener, true);
    },

    send: (channel, data, options) => {
      const name = channelName(namespace, channel);
      if (!isBrowser()) return;
      post(name, createEnvelope('message', data));
      if (options?.includeSelf) deliver(name, data, true);
    },

    ask: (channel, options) => {
      const name = channelName(namespace, channel);
      if (!isBrowser() || options?.signal?.aborted) return Promise.resolve(undefined);
      const timeout = timeoutOrRejection('ask', options?.timeout);
      if (typeof timeout !== 'number') return timeout;
      return race<unknown>(
        timeout,
        options?.signal,
        () => undefined,
        done => {
          const envelope = createEnvelope('ask', undefined);
          const release = acquire(name, received => {
            if (received.kind === 'answer' && received.id === envelope.id) done(received.data);
          });
          post(name, envelope);
          return release;
        }
      );
    },

    answer: (channel, responder) => {
      const name = channelName(namespace, channel);
      if (!isBrowser()) return noop;
      const token = Symbol(name);
      answerers.set(name, { token, responder });
      syncBinding(name);
      return () => {
        if (answerers.get(name)?.token !== token) return;
        answerers.delete(name);
        syncBinding(name);
      };
    },

    waitFor: ((
      channel: string,
      predicate: (data: unknown) => boolean,
      options?: { timeout?: number; signal?: AbortSignal }
    ): Promise<unknown> => {
      const name = channelName(namespace, channel);
      if (!isBrowser() || options?.signal?.aborted) return Promise.resolve(undefined);
      const timeout = timeoutOrRejection('waitFor', options?.timeout);
      if (typeof timeout !== 'number') return timeout;
      return race<unknown>(
        timeout,
        options?.signal,
        () => undefined,
        done =>
          add(
            name,
            data => {
              try {
                const result: unknown = predicate(data);
                if (typeof (result as { then?: unknown } | null)?.then === 'function') {
                  (result as PromiseLike<unknown>).then(
                    accepted => {
                      if (accepted) done(data);
                    },
                    (error: unknown) => reportError(error, name)
                  );
                  return;
                }
                if (result) done(data);
              } catch (error) {
                reportError(error, name);
              }
            },
            false
          )
      );
    }) as Scope<Record<string, unknown>>['waitFor'],

    countTabs: (channel, options) => {
      const name = channelName(namespace, channel);
      if (!isBrowser()) return Promise.resolve(0);
      const timeout = timeoutOrRejection('countTabs', options?.timeout);
      if (typeof timeout !== 'number') return timeout;
      let count = 1;
      return race<number>(
        timeout,
        undefined,
        () => count,
        () => {
          const envelope = createEnvelope('count', undefined);
          const release = acquire(name, received => {
            if (received.kind === 'counted' && received.id === envelope.id) count += 1;
          });
          post(name, envelope);
          return release;
        }
      );
    },

    sharedState: (channel, initial, options) => {
      const name = channelName(namespace, channel, 'state');
      const existing = states.get(channel);
      if (existing) return existing.state;
      const handle = createSharedState<unknown>(name, initial, options);
      states.set(channel, handle);
      syncControl();
      return handle.state;
    },

    unsubscribeAll: channel => {
      const name = channelName(namespace, channel);
      if (!isBrowser()) return;
      removeUserSubscriptions(name);
    },

    unsubscribeAllTabs: channel => {
      const name = channelName(namespace, channel);
      if (!isBrowser()) return;
      const message: ControlMessage = { op: 'unsubscribeAll', namespace, channel };
      post(CONTROL_CHANNEL, createEnvelope('control', message));
      removeUserSubscriptions(name);
    },

    reset: () => {
      if (!isBrowser()) return;
      const version = nextVersion(maxStateVersion(), getTabId(), true);
      const message: ControlMessage = {
        op: 'reset',
        target: namespace,
        wall: version.wall,
        counter: version.counter,
      };
      post(CONTROL_CHANNEL, createEnvelope('control', message));
      resetLocal(version);
    },
  };

  const dispose = (): void => {
    for (const release of bindings.values()) release();
    releaseControl?.();
    releaseControl = undefined;
    for (const handle of states.values()) handle.dispose();
    bindings.clear();
    subscriptions.clear();
    answerers.clear();
    states.clear();
  };

  return { api, maxVersion: maxStateVersion, resetLocal, dispose };
};

/**
 * Crea (o devuelve, si ya existe) el ámbito de un namespace: los métodos `subscribe`, `send`, `ask`, `answer`, `waitFor`, `countTabs`, `sharedState`, `unsubscribeAll`, `unsubscribeAllTabs` y `reset` sobre los canales `<namespace>:<canal>`. Sin navegador ningún método hace nada y todos devuelven al instante (`undefined`, `0` o una función vacía).
 *
 * @param namespace - `string`. Nombre del namespace; `root` para los canales globales. No puede estar vacío ni llevar `:`.
 * @returns `Scope<Record<string, unknown>>`. Los métodos del ámbito, sin tipos de canales (los pone `Broadcast`).
 * @throws `Error`. Si el namespace está vacío o lleva `:`.
 *
 * @example
 * const shop = createScope('shop');
 * shop.send('cart', { items: 3 });
 */
export const createScope = (namespace: string): Scope<Record<string, unknown>> => {
  assertNamespace(namespace);
  const existing = scopes.get(namespace);
  if (existing) return existing.api;
  const internals = createInternals(namespace);
  scopes.set(namespace, internals);
  return internals.api;
};

/**
 * Reinicia los `sharedState` de todos los namespaces en todas las pestañas: un solo mensaje de control, y cada pestaña reinicia los estados que tiene.
 *
 * @example
 * resetAllScopes();
 */
export const resetAllScopes = (): void => {
  if (!isBrowser()) return;
  let max = INITIAL_VERSION;
  for (const internals of scopes.values()) max = maxVersion(max, internals.maxVersion());
  const version = nextVersion(max, getTabId(), true);
  const message: ControlMessage = {
    op: 'reset',
    target: '*',
    wall: version.wall,
    counter: version.counter,
  };
  post(CONTROL_CHANNEL, createEnvelope('control', message));
  for (const internals of scopes.values()) internals.resetLocal(version);
};

/**
 * Quita las suscripciones, respuestas y estados de todos los ámbitos, solo en esta pestaña y sin avisar a nadie.
 *
 * @example
 * disposeAllScopes();
 */
export const disposeAllScopes = (): void => {
  for (const internals of scopes.values()) internals.dispose();
};
