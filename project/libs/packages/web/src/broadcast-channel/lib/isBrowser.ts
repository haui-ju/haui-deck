/**
 * Dice si hay navegador: exige `window` y `BroadcastChannel`. Node tiene `BroadcastChannel` global, por eso el servidor se reconoce por la falta de `window`.
 *
 * @returns `boolean`. `true` solo en un navegador con `BroadcastChannel`.
 *
 * @example
 * if (!isBrowser()) return;
 */
export const isBrowser = (): boolean =>
  typeof window !== 'undefined' && typeof globalThis.BroadcastChannel === 'function';
