import type { SharedState, SharedStateOptions } from '@broadcast/broadcast-channel.type';
import { reportError, watchRejection } from '@lib/config';
import { acquire, post } from '@lib/channelPool';
import { createEnvelope, TAB_ID, type Envelope } from '@lib/envelope';
import { isBrowser } from '@lib/isBrowser';

/**
 * Versión lógica de un valor: reloj (Lamport que además sigue la hora, ver `nextClock`) y pestaña que lo escribió (desempata relojes iguales). Gana la mayor.
 */
export interface Version {
  clock: number;
  tab: string;
}

/**
 * Lo que viaja por el canal `:state`: el valor con la versión con que se escribió.
 */
interface Versioned<T> extends Version {
  value: T;
}

/**
 * Lo que devuelve `createSharedState`: el estado público y las operaciones internas que usa `scope`.
 */
export interface SharedStateHandle<T> {
  state: SharedState<T>;
  /** Mayor reloj visto (propio o recibido); `scope` lo usa para que un reinicio quede por encima de todo lo que conoce. */
  clock: () => number;
  /** Aplica el reinicio con la versión dada; sin versión usa una nueva de esta pestaña. Solo gana si su versión es mayor. */
  resetLocal: (version?: Version) => void;
  dispose: () => void;
}

const INITIAL_VERSION: Version = { clock: 0, tab: '' };

const kindOf = (value: unknown): string => {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
};

const isVersioned = (data: unknown): data is Versioned<unknown> => {
  if (typeof data !== 'object' || data === null) return false;
  const candidate = data as Record<string, unknown>;
  return (
    'value' in candidate &&
    typeof candidate.clock === 'number' &&
    Number.isFinite(candidate.clock) &&
    candidate.clock >= 0 &&
    typeof candidate.tab === 'string'
  );
};

/**
 * Dice si la versión `a` le gana a la `b`: reloj mayor, o a reloj igual la pestaña mayor.
 *
 * @param a - `Version`. Candidata.
 * @param b - `Version`. Actual.
 * @returns `boolean`. `true` si `a` es estrictamente mayor.
 *
 * @example
 * isNewer({ clock: 2, tab: 'a' }, { clock: 1, tab: 'z' }); // true
 */
export const isNewer = (a: Version, b: Version): boolean =>
  a.clock > b.clock || (a.clock === b.clock && a.tab > b.tab);

/**
 * Reloj de la siguiente escritura: el mayor entre lo visto más uno y la hora de esta pestaña en milisegundos con fracción (reloj lógico híbrido). Es mayor que todo lo que la pestaña conoce y, como sigue la hora, una escritura posterior gana también a las de pestañas que no vieron las anteriores (por ejemplo un reinicio de namespace desde una pestaña que no tiene el estado).
 *
 * @param seen - `number`. Mayor reloj visto.
 * @returns `number`. Reloj para la nueva escritura.
 *
 * @example
 * nextClock(5); // al menos 6
 */
export const nextClock = (seen: number): number => {
  const now = performance.timeOrigin + performance.now();
  return Math.max(seen + 1, now);
};

/**
 * Versión de un reinicio de namespace o global: la pestaña lleva el prefijo `~`, que ordena por encima de cualquier id de pestaña, así a reloj igual (mismo milisegundo) el reinicio gana a la escritura.
 *
 * @param clock - `number`. Reloj del reinicio, de `nextClock`.
 * @param tab - `string`. Pestaña que lo pidió.
 * @returns `Version`. Versión con la que se aplica el reinicio en todas las pestañas.
 *
 * @example
 * resetVersion(nextClock(0), TAB_ID);
 */
export const resetVersion = (clock: number, tab: string): Version => ({ clock, tab: `~${tab}` });

/**
 * Crea un valor compartido que viaja por su propio canal (`<namespace>:<canal>:state`). Cada valor lleva una versión (reloj lógico híbrido, tipo Lamport, y pestaña): una pestaña solo aplica lo recibido si su versión es mayor que la actual, y cada escritura local sube el reloj por encima de todo lo visto, así todas las pestañas terminan con el mismo valor sin importar el orden de llegada. Lo recibido se ignora y se avisa a `onSubscribeError` si no trae versión, si su forma (`typeof`, `null`, arreglo) difiere de la del valor inicial o si `validate` lo rechaza; con valor inicial `null` o `undefined` no se revisa la forma. En el navegador escucha los cambios de otras pestañas, responde a las pestañas nuevas (solo si ya tiene un valor distinto del inicial) y al crearse, en `pageshow` (restaurada de la caché atrás/adelante) y en `resume` (descongelada) pregunta el valor actual. Sin navegador `get` devuelve el inicial y `set` no hace nada.
 *
 * @param name - `string`. Nombre real del canal, con el sufijo `:state`.
 * @param initial - `T`. Valor inicial; también el de `reset` y el de la hidratación.
 * @param options - `SharedStateOptions<T>`. `validate` reemplaza la revisión de forma por defecto.
 * @returns `SharedStateHandle<T>`. `state` público, `clock`, `resetLocal` (reinicio versionado) y `dispose` (deja de sincronizar).
 *
 * @example
 * const { state } = createSharedState('shop:cart:state', { items: 0 });
 * state.set({ items: 3 });
 */
export const createSharedState = <T>(
  name: string,
  initial: T,
  options?: SharedStateOptions<T>
): SharedStateHandle<T> => {
  const browser = isBrowser();
  const validate = options?.validate;
  const initialKind = kindOf(initial);
  const checkKind = initial !== null && initial !== undefined;
  let networked = browser;
  let value = initial;
  let version: Version = INITIAL_VERSION;
  let seen = 0;
  let touched = false;
  let pendingAsk: string | undefined;
  const listeners = new Set<(value: T) => void>();

  const notify = (): void => {
    for (const listener of [...listeners]) {
      try {
        watchRejection(listener(value), name);
      } catch (error) {
        reportError(error, name);
      }
    }
  };

  const commit = (next: T, nextVersion: Version): void => {
    value = next;
    version = nextVersion;
    touched = true;
    notify();
  };

  const passesValidate = (candidate: unknown): boolean => {
    try {
      if (validate?.(candidate)) return true;
    } catch (error) {
      reportError(error, name);
      return false;
    }
    reportError(new Error(`Valor rechazado por validate en el canal '${name}'`), name);
    return false;
  };

  const passesKind = (candidate: unknown): boolean => {
    if (!checkKind || kindOf(candidate) === initialKind) return true;
    const found = kindOf(candidate);
    reportError(
      new Error(
        `Valor de otra forma en el canal '${name}': se esperaba ${initialKind} y llegó ${found}`
      ),
      name
    );
    return false;
  };

  const isAcceptable = (candidate: unknown): boolean => {
    if (validate) return passesValidate(candidate);
    return passesKind(candidate);
  };

  const receive = (data: unknown): void => {
    if (!isVersioned(data)) {
      reportError(new Error(`Valor sin versión en el canal '${name}'`), name);
      return;
    }
    seen = Math.max(seen, data.clock);
    if (!isNewer(data, version)) return;
    if (!isAcceptable(data.value)) return;
    commit(data.value as T, { clock: data.clock, tab: data.tab });
  };

  const askValue = (): void => {
    if (!networked) return;
    const envelope = createEnvelope('ask', undefined);
    pendingAsk = envelope.id;
    post(name, envelope);
  };

  const onEnvelope = (envelope: Envelope): void => {
    if (envelope.kind === 'message') receive(envelope.data);
    if (envelope.kind === 'answer' && envelope.id === pendingAsk) receive(envelope.data);
    if (envelope.kind === 'ask' && touched) {
      const payload: Versioned<T> = { value, ...version };
      post(name, createEnvelope('answer', payload, envelope.id));
    }
  };

  const onPageShow = (event: Event): void => {
    if ((event as PageTransitionEvent).persisted) askValue();
  };

  let release = (): void => undefined;
  if (browser) {
    release = acquire(name, onEnvelope);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('resume', askValue);
    askValue();
  }

  const set = (next: T | ((previous: T) => T)): void => {
    if (!browser) return;
    let resolved = next as T;
    if (typeof next === 'function') resolved = (next as (previous: T) => T)(value);
    const nextVersion: Version = { clock: nextClock(seen), tab: TAB_ID };
    if (networked) post(name, createEnvelope('message', { value: resolved, ...nextVersion }));
    seen = nextVersion.clock;
    commit(resolved, nextVersion);
  };

  const state: SharedState<T> = {
    get: () => value,
    set,
    subscribe: listener => {
      if (!browser) return () => undefined;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reset: () => set(initial),
    initial,
  };

  const resetLocal = (given?: Version): void => {
    if (!browser) return;
    const nextVersion = given ?? resetVersion(nextClock(seen), TAB_ID);
    seen = Math.max(seen, nextVersion.clock);
    if (!isNewer(nextVersion, version)) return;
    commit(initial, nextVersion);
  };

  const dispose = (): void => {
    if (!browser) return;
    networked = false;
    release();
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('resume', askValue);
  };

  return { state, clock: () => seen, resetLocal, dispose };
};
