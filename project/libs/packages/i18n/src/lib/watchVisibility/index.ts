/**
 * Llama a `run` cuando el usuario vuelve a la pestaña (`visibilitychange` con la pestaña visible), como mucho una vez cada `minInterval` milisegundos; el momento en que se llama a esta función cuenta como la última vez. Sin navegador no hace nada.
 *
 * @param minInterval - `number`. Milisegundos mínimos entre dos llamadas a `run`.
 * @param run - `() => void`. Lo que se hace al volver a la pestaña.
 * @returns `() => void`. Deja de escuchar.
 *
 * @example
 * const stop = watchVisibility(60_000, () => void revalidate());
 */
export const watchVisibility = (minInterval: number, run: () => void): (() => void) => {
  const target = globalThis.document;
  if (!target) return () => undefined;
  let last = Date.now();
  const listener = () => {
    if (target.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - last < minInterval) return;
    last = now;
    run();
  };
  target.addEventListener('visibilitychange', listener);
  return () => target.removeEventListener('visibilitychange', listener);
};
