import { BACKGROUND_TIMEOUT } from '@lib/defaults';
import type { Outcome } from '@lib/sync/withTimeout';
import { withTimeout } from '@lib/sync/withTimeout';

/**
 * Consulta `resolve` una vez y dice cómo terminó (`value`, `error` o `timeout`) sin lanzar nunca; a los 10 000 ms aborta el `signal` que recibe `call`.
 *
 * @param call - `(signal: AbortSignal) => unknown`. Hace la consulta; en el cliente de Next la server action no recibe el `signal` (no se puede serializar).
 * @returns `Promise<Outcome>`. El resultado de la consulta.
 *
 * @example
 * const outcome = await queryResolve(signal => resolve({ signal }));
 */
export const queryResolve = (call: (signal: AbortSignal) => unknown): Promise<Outcome> => {
  const controller = new AbortController();
  const pending = Promise.resolve().then(() => call(controller.signal));
  return withTimeout(pending, BACKGROUND_TIMEOUT, controller);
};
