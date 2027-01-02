/**
 * Espera algo hasta que pase lo primero de tres cosas: `done` recibe un valor, vence el tiempo o se cancela con `signal`. En los dos últimos casos resuelve con `fallback()`. Siempre limpia (temporizador, `signal` y lo que devolvió `setup`), así nunca queda una espera colgada.
 *
 * @param timeout - `number`. Milisegundos de espera.
 * @param signal - `AbortSignal`. Cancela la espera.
 * @param fallback - `() => T`. Valor si vence el tiempo o se cancela.
 * @param setup - `(done) => () => void`. Empieza a escuchar y devuelve cómo limpiar.
 * @returns `Promise<T>`. El primer valor de `done`, o `fallback()`.
 *
 * @example
 * const value = await race(300, undefined, () => undefined, done => listen(done));
 */
export const race = <T>(
  timeout: number,
  signal: AbortSignal | undefined,
  fallback: () => T,
  setup: (done: (value: T) => void) => () => void
): Promise<T> =>
  new Promise<T>(resolve => {
    let finished = false;
    let cleanup = (): void => undefined;
    const done = (value: T): void => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      cleanup();
      resolve(value);
    };
    const onAbort = (): void => done(fallback());
    const timer = setTimeout(() => done(fallback()), timeout);
    signal?.addEventListener('abort', onAbort, { once: true });
    cleanup = setup(done);
    if (finished) cleanup();
  });
