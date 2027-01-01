const SERVER_REFERENCE = Symbol.for('react.server.reference');

/**
 * Devuelve `fn` solo si es una server action (`'use server'`): es lo único que Next deja pasar de un componente de servidor a uno de cliente; cualquier otra función se descarta.
 *
 * @param fn - `T | undefined`. La función de la config.
 * @returns `T | undefined`. La misma función si es una server action.
 *
 * @example
 * const resolve = serverActionOf(config.resolve);
 */
export const serverActionOf = <T>(fn: T | undefined): T | undefined => {
  if (typeof fn !== 'function') return undefined;
  if ((fn as { $$typeof?: symbol }).$$typeof !== SERVER_REFERENCE) return undefined;
  return fn;
};
