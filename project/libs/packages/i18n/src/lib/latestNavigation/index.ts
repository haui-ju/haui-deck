/**
 * Milisegundos que se espera a la última elección antes de navegar, para que una ráfaga sea una sola navegación.
 */
const NAVIGATION_DELAY = 150;

/**
 * Milisegundos tras los que una navegación sin confirmar se da por perdida y se deja de esperarla.
 */
const NAVIGATION_TIMEOUT = 5_000;

/**
 * Navegaciones del idioma en la URL de una en una: mientras una está en vuelo (`router.replace` que aún no se confirmó) las nuevas solo recuerdan el último idioma pedido, y al confirmarse la página se navega una sola vez a él. Lanzar varias a la vez hace que el router de Next descarte o pierda la última y la URL quede en un idioma anterior.
 *
 * Con nada en vuelo la navegación espera 150 ms a la última elección (una ráfaga es una sola navegación). Pedir el idioma que la página ya muestra no navega. Si una navegación no se confirma en 5 s se deja de esperarla.
 *
 * @example
 * const navigation = new LatestNavigation();
 * navigation.attach(next => router.replace(`/${next}`));
 * navigation.request('en');
 * navigation.settle('en');
 */
export class LatestNavigation {
  private run?: (locale: string) => void;

  private target?: string;

  private shown = '';

  private busy = false;

  private wait?: ReturnType<typeof setTimeout>;

  private timer?: ReturnType<typeof setTimeout>;

  attach(run: (locale: string) => void): void {
    this.run = run;
  }

  request(locale: string): void {
    this.target = locale;
    if (this.busy) return;
    clearTimeout(this.wait);
    this.wait = setTimeout(() => this.flush(), NAVIGATION_DELAY);
  }

  settle(shown: string): void {
    this.shown = shown;
    this.release();
    const { target } = this;
    if (target && target !== shown) this.start(target);
  }

  private flush(): void {
    const { target } = this;
    if (target && target !== this.shown && !this.busy) this.start(target);
  }

  private start(locale: string): void {
    this.busy = true;
    this.timer = setTimeout(() => this.release(), NAVIGATION_TIMEOUT);
    this.run?.(locale);
  }

  private release(): void {
    this.busy = false;
    clearTimeout(this.timer);
  }
}
