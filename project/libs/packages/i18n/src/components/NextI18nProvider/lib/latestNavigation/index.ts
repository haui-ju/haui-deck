/**
 * Milisegundos que se espera a la última elección antes de navegar, para que una ráfaga sea una sola navegación.
 */
const NAVIGATION_DELAY = 150;

/**
 * Milisegundos de calma que se espera tras la última elección antes de lanzar una navegación que no es la primera de una ráfaga (una elección que llega a menos de este tiempo de la anterior, o la persecución al confirmarse la navegación en vuelo): si el usuario sigue eligiendo, lanzar ya otra leería un idioma intermedio (la cookie cambia con cada elección) y la página se repintaría un momento en él.
 */
const SETTLE_QUIET = 100;

/**
 * Milisegundos tras los que una navegación sin confirmar se da por perdida y se deja de esperarla.
 */
const NAVIGATION_TIMEOUT = 5_000;

/**
 * Navegaciones del idioma en la URL de una en una: mientras una está en vuelo (`router.replace` que aún no se confirmó) las nuevas solo recuerdan el último idioma pedido, y al confirmarse la página se navega una sola vez a él (si la última elección fue hace menos de 100 ms espera a que pase esa calma, por si el usuario sigue eligiendo: así una ráfaga no repinta la página en un idioma intermedio). Lanzar varias a la vez hace que el router de Next descarte o pierda la última y la URL quede en un idioma anterior.
 *
 * Con nada en vuelo la navegación espera (por defecto 150 ms) a la última elección para que una ráfaga sea una sola navegación; con espera 0 la primera sale enseguida (salvo que siga a otra elección de hace menos de 100 ms, que espera esa calma) y el resto se juntan mientras está en vuelo (es lo que usa el modo cookie con `router.refresh`, que también pierde el último refresco si se solapan). Pedir el idioma que la página ya muestra no navega. Si una navegación no se confirma en 5 s (`timeout`) se deja de esperarla; con `retries` (el modo cookie, donde un refresco puede terminar sin cambiar el `locale` recibido) vuelve a lanzarse al último idioma pedido hasta ese número de veces.
 *
 * @example
 * const navigation = new LatestNavigation();
 * const immediate = new LatestNavigation(0, 1_500, 2);
 * navigation.attach(next => router.replace(`/${next}`));
 * navigation.request('en');
 * navigation.settle('en');
 */
export class LatestNavigation {
  private retried = 0;

  constructor(
    private readonly delay: number = NAVIGATION_DELAY,
    private readonly timeout: number = NAVIGATION_TIMEOUT,
    private readonly retries: number = 0
  ) {}

  private run?: (locale: string) => void;

  private target?: string;

  private shown = '';

  private busy = false;

  private requestedAt = 0;

  private wait?: ReturnType<typeof setTimeout>;

  private timer?: ReturnType<typeof setTimeout>;

  attach(run: (locale: string) => void): void {
    this.run = run;
  }

  request = (locale: string): void => {
    const now = Date.now();
    const bursting = this.requestedAt > 0 && now - this.requestedAt < SETTLE_QUIET;
    this.target = locale;
    this.requestedAt = now;
    this.retried = 0;
    if (this.busy) return;
    clearTimeout(this.wait);
    if (this.delay === 0 && !bursting) {
      this.flush();
      return;
    }
    const wait = Math.max(this.delay, SETTLE_QUIET * Number(this.delay === 0));
    this.wait = setTimeout(() => this.flush(), wait);
  };

  /**
   * Cancela las esperas y reintentos pendientes y olvida el idioma pedido (al desmontar el provider).
   */
  stop(): void {
    clearTimeout(this.wait);
    this.release();
    this.target = undefined;
  }

  settle(shown: string): void {
    this.shown = shown;
    this.release();
    const { target } = this;
    if (!target || target === shown) return;
    const quiet = SETTLE_QUIET - (Date.now() - this.requestedAt);
    if (quiet <= 0) {
      this.start(target);
      return;
    }
    clearTimeout(this.wait);
    this.wait = setTimeout(() => this.flush(), quiet);
  }

  private flush(): void {
    const { target } = this;
    if (target && target !== this.shown && !this.busy) this.start(target);
  }

  private start(locale: string): void {
    this.busy = true;
    this.timer = setTimeout(() => this.expire(), this.timeout);
    this.run?.(locale);
  }

  private expire(): void {
    this.release();
    const { target } = this;
    if (!target || target === this.shown || this.retried >= this.retries) return;
    this.retried += 1;
    this.start(target);
  }

  private release(): void {
    this.busy = false;
    clearTimeout(this.timer);
  }
}
