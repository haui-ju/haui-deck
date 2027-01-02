/**
 * Espera a que vuelva la red (`online`) para repetir una acción que falló por no haberla. Solo hay una espera a la vez: pedir otra cancela la anterior.
 *
 * @example
 * const retry = new OnlineRetry();
 * if (OnlineRetry.isNetworkFailure(error)) retry.wait(() => void load());
 * retry.cancel();
 */
export class OnlineRetry {
  private stop?: () => void;

  /**
   * Indica si un error de carga se debe a la red: el navegador está sin conexión (`navigator.onLine` en `false`), un `TypeError` (lo que lanzan `fetch` e `import()` al no llegar) o un `ChunkLoadError` de un empaquetador.
   *
   * @param error - `unknown`. Lo que lanzó el cargador.
   */
  static isNetworkFailure(error: unknown): boolean {
    if (globalThis.navigator?.onLine === false) return true;
    if (error instanceof TypeError) return true;
    return error instanceof Error && error.name === 'ChunkLoadError';
  }

  /**
   * Llama a `run` una sola vez cuando vuelve la red, salvo que antes se cancele o se pida otra espera. Sin navegador no hace nada.
   *
   * @param run - `() => void`. Lo que se repite al volver la red.
   */
  wait(run: () => void): void {
    this.cancel();
    if (!globalThis.addEventListener) return;
    const listener = () => {
      this.cancel();
      run();
    };
    globalThis.addEventListener('online', listener);
    this.stop = () => globalThis.removeEventListener('online', listener);
  }

  /**
   * Deja de esperar. Se puede llamar más de una vez.
   */
  cancel(): void {
    this.stop?.();
    this.stop = undefined;
  }
}
