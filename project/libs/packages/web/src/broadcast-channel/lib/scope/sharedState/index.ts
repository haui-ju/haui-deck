import type { SharedState } from '@broadcast/broadcast-channel.type';
import { reportError } from '@lib/config';
import { acquire, post } from '@lib/channelPool';
import { createEnvelope, type Envelope } from '@lib/envelope';
import { isBrowser } from '@lib/isBrowser';

/**
 * Lo que devuelve `createSharedState`: el estado público y las dos operaciones internas que usa `scope`.
 */
export interface SharedStateHandle<T> {
  state: SharedState<T>;
  resetLocal: () => void;
  dispose: () => void;
}

/**
 * Crea un valor compartido que viaja por su propio canal (`<namespace>:<canal>:state`). En el navegador escucha los cambios de otras pestañas, responde a las pestañas nuevas (solo si su valor ya no es el inicial) y al crearse, en `pageshow` (restaurada de la caché atrás/adelante) y en `resume` (descongelada) pregunta el valor actual. Sin navegador `get` devuelve el inicial y `set` no hace nada.
 *
 * @param name - `string`. Nombre real del canal, con el sufijo `:state`.
 * @param initial - `T`. Valor inicial; también el de `reset` y el de la hidratación.
 * @returns `SharedStateHandle<T>`. `state` público, `resetLocal` (reinicia solo esta pestaña) y `dispose` (deja de sincronizar).
 *
 * @example
 * const { state } = createSharedState('shop:cart:state', { items: 0 });
 * state.set({ items: 3 });
 */
export const createSharedState = <T>(name: string, initial: T): SharedStateHandle<T> => {
  const browser = isBrowser();
  let networked = browser;
  let value = initial;
  let touched = false;
  let pendingAsk: string | undefined;
  const listeners = new Set<(value: T) => void>();

  const notify = (): void => {
    for (const listener of [...listeners]) {
      try {
        listener(value);
      } catch (error) {
        reportError(error, name);
      }
    }
  };

  const apply = (next: T): void => {
    value = next;
    touched = true;
    pendingAsk = undefined;
    notify();
  };

  const askValue = (): void => {
    if (!networked) return;
    const envelope = createEnvelope('ask', undefined);
    pendingAsk = envelope.id;
    post(name, envelope);
  };

  const onEnvelope = (envelope: Envelope): void => {
    if (envelope.kind === 'message') apply(envelope.data as T);
    if (envelope.kind === 'answer' && envelope.id === pendingAsk) apply(envelope.data as T);
    if (envelope.kind === 'ask' && touched) {
      post(name, createEnvelope('answer', value, envelope.id));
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
    if (networked) post(name, createEnvelope('message', resolved));
    apply(resolved);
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

  const resetLocal = (): void => {
    if (browser) apply(initial);
  };

  const dispose = (): void => {
    if (!browser) return;
    networked = false;
    release();
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('resume', askValue);
  };

  return { state, resetLocal, dispose };
};
