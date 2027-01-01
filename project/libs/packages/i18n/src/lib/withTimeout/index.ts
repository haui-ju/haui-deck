export type Outcome =
  { kind: 'value'; value: unknown } | { kind: 'error'; error: unknown } | { kind: 'timeout' };

/**
 * Espera una promesa como máximo `ms` milisegundos y dice cómo terminó, sin lanzar nunca.
 *
 * @param pending - `Promise<unknown>`. Lo que se espera.
 * @param ms - `number`. Tiempo máximo en milisegundos.
 * @param controller - `AbortController`. Opcional; se aborta al vencer `ms` para que quien espera cancele su trabajo.
 */
export const withTimeout = async (
  pending: Promise<unknown>,
  ms: number,
  controller?: AbortController
): Promise<Outcome> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<Outcome>(resolve => {
    timer = setTimeout(() => resolve({ kind: 'timeout' }), ms);
  });
  const answer = pending.then(
    (value): Outcome => ({ kind: 'value', value }),
    (error): Outcome => ({ kind: 'error', error })
  );
  const outcome = await Promise.race([answer, timeout]);
  clearTimeout(timer);
  if (outcome.kind === 'timeout') controller?.abort();
  return outcome;
};
