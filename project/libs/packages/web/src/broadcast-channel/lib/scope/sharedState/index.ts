import type { SharedState, SharedStateOptions } from '@broadcast/broadcast-channel.type';
import { acquire, post } from '@lib/channelPool';
import { reportError, watchRejection } from '@lib/config';
import {
  describeStampProblem,
  describeTabProblem,
  INITIAL_VERSION,
  isNewer,
  isReset,
  nextVersion,
  noteAcceptedWall,
  type Version,
} from '@lib/clock';
import { createEnvelope, getTabId, type Envelope } from '@lib/envelope';
import { isBrowser } from '@lib/isBrowser';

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
  /** Versión actual (la mayor que conoce la pestaña); `scope` la usa para que un reinicio quede por encima de todo lo que conoce. */
  version: () => Version;
  /** Aplica el reinicio con la versión dada; sin versión usa una nueva de esta pestaña. Solo gana si su versión es mayor. */
  resetLocal: (version?: Version) => void;
  dispose: () => void;
}

const kindOf = (value: unknown): string => {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
};

const asVersioned = (data: unknown): Versioned<unknown> | string => {
  if (typeof data !== 'object' || data === null || !('value' in data)) return 'no trae versión';
  const candidate = data as Record<string, unknown>;
  const tabProblem = describeTabProblem(candidate.tab);
  if (tabProblem) return tabProblem;
  const problem = describeStampProblem(candidate.wall, candidate.counter);
  if (problem) return problem;
  return {
    value: candidate.value,
    wall: candidate.wall as number,
    counter: candidate.counter as number,
    tab: candidate.tab as string,
  };
};

/**
 * Crea un valor compartido que viaja por su propio canal (`<namespace>:<canal>:state`). Cada valor lleva una versión (reloj lógico híbrido: hora en milisegundos, contador y pestaña): una pestaña solo aplica lo recibido si su versión es mayor que la actual, y cada escritura local toma una por encima de todo lo visto, así todas las pestañas terminan con el mismo valor sin importar el orden de llegada. Lo recibido se ignora y se avisa a `onSubscribeError` si no trae una versión creíble (hora entera hasta 60 s por delante de la mayor entre la del sistema y la mayor ya aceptada, pestaña de hasta 64 caracteres y contador entero seguro), si su forma (`typeof`, `null`, arreglo) difiere de la del valor inicial o si `validate` no devuelve `true`; con valor inicial `null` o `undefined` no se revisa la forma. Solo lo aceptado adelanta el reloj. Un reinicio (versión de pestaña con prefijo `~`) se aplica en cada pestaña con su propio valor inicial, sin validar ni usar el valor enviado. El mismo control se aplica a `set`: un valor inválido lanza un error que nombra el canal y no cambia ni envía nada (`reset` no se valida). En el navegador escucha los cambios de otras pestañas, responde a las pestañas nuevas (solo si ya tiene un valor distinto del inicial) y al crearse, en `pageshow` (restaurada de la caché atrás/adelante) y en `resume` (descongelada) pregunta el valor actual. Sin navegador `get` devuelve el inicial y `set` no hace nada.
 *
 * @param name - `string`. Nombre real del canal, con el sufijo `:state`.
 * @param initial - `T`. Valor inicial; también el de `reset` y el de la hidratación.
 * @param options - `SharedStateOptions<T>`. `validate` reemplaza la revisión de forma por defecto y debe devolver exactamente `true` para aceptar.
 * @throws `Error`. `set` lanza si el valor no pasa la revisión.
 * @returns `SharedStateHandle<T>`. `state` público, `version`, `resetLocal` (reinicio versionado) y `dispose` (deja de sincronizar).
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
    noteAcceptedWall(nextVersion.wall);
    touched = true;
    notify();
  };

  const describeProblem = (candidate: unknown): Error | undefined => {
    if (validate) {
      let result: unknown;
      try {
        result = validate(candidate);
      } catch (error) {
        return new Error(`validate lanzó en el canal '${name}'`, { cause: error });
      }
      if (result === true) return undefined;
      if (typeof (result as { then?: unknown } | null)?.then === 'function') {
        watchRejection(result, name);
        return new Error(`validate debe devolver true, no una promesa, en el canal '${name}'`);
      }
      return new Error(`Valor rechazado por validate en el canal '${name}'`);
    }
    if (!checkKind || kindOf(candidate) === initialKind) return undefined;
    const found = kindOf(candidate);
    return new Error(
      `Valor de otra forma en el canal '${name}': se esperaba ${initialKind} y llegó ${found}`
    );
  };

  const receive = (data: unknown): void => {
    const received = asVersioned(data);
    if (typeof received === 'string') {
      reportError(new Error(`Valor con versión inválida en el canal '${name}': ${received}`), name);
      return;
    }
    if (!isNewer(received, version)) return;
    if (isReset(received)) {
      commit(initial, { wall: received.wall, counter: received.counter, tab: received.tab });
      return;
    }
    const problem = describeProblem(received.value);
    if (problem) {
      reportError(problem, name);
      return;
    }
    commit(received.value as T, {
      wall: received.wall,
      counter: received.counter,
      tab: received.tab,
    });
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

  const write = (resolved: T): void => {
    const written = nextVersion(version, getTabId(), false);
    if (networked) post(name, createEnvelope('message', { value: resolved, ...written }));
    commit(resolved, written);
  };

  const set = (next: T | ((previous: T) => T)): void => {
    if (!browser) return;
    let resolved = next as T;
    if (typeof next === 'function') resolved = (next as (previous: T) => T)(value);
    const problem = describeProblem(resolved);
    if (problem) throw problem;
    write(resolved);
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
    reset: () => {
      if (!browser) return;
      const applied = nextVersion(version, getTabId(), true);
      if (networked) post(name, createEnvelope('message', { value: initial, ...applied }));
      commit(initial, applied);
    },
    initial,
  };

  const resetLocal = (given?: Version): void => {
    if (!browser) return;
    const applied = given ?? nextVersion(version, getTabId(), true);
    if (!isNewer(applied, version)) return;
    commit(initial, applied);
  };

  const dispose = (): void => {
    if (!browser) return;
    networked = false;
    release();
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('resume', askValue);
  };

  return { state, version: () => version, resetLocal, dispose };
};
