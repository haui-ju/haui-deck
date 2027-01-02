import { useSyncExternalStore } from 'react';

/**
 * Lo único que el hook necesita de un `SharedState`: leerlo y suscribirse. Se declara aquí, y no se importa de `broadcast-channel.type`, para que el `.d.ts` de `/react` no comparta un archivo con el de `/broadcast-channel` (TypeScript no deja completar con `declare module` una interfaz que la entrada solo reexporta).
 */
export interface ReadableSharedState<T> {
  get: () => T;
  subscribe: (listener: (value: T) => void) => () => void;
  readonly initial: T;
}

/**
 * Lee un `sharedState` en React y vuelve a pintar cuando cambia, en esta pestaña o en otra. Solo lee: para escribir se usa `estado.set`. Mientras hidrata usa `initial` (el valor del servidor) y después el valor real, así no hay error de hidratación.
 *
 * @param state - `SharedState<T>`. Estado creado con `Broadcast.sharedState`.
 * @returns `T`. Valor actual.
 *
 * @example
 * const cart = useSharedState(cartState);
 */
export const useSharedState = <T>(state: ReadableSharedState<T>): T =>
  useSyncExternalStore(state.subscribe, state.get, () => state.initial);
