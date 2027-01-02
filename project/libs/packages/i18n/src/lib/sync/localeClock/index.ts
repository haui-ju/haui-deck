import { MAX_CLOCK_SKEW } from '@lib/defaults';

/**
 * Versión de una elección de idioma: reloj lógico híbrido. `wall` son milisegundos enteros, `counter` desempata elecciones del mismo milisegundo y `tab` (aleatorio por página) desempata entre pestañas.
 */
export interface LocaleVersion {
  wall: number;
  counter: number;
  tab: string;
}

/**
 * Mensaje de idioma entre pestañas: el idioma y la versión de la elección que lo originó.
 */
export interface LocaleMessage {
  locale: string;
  version: LocaleVersion;
}

const MAX_TAB_LENGTH = 64;

const ORIGIN: LocaleVersion = Object.freeze({ wall: 0, counter: 0, tab: '' });

const randomTab = (): string => {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
};

const isValidTab = (tab: unknown): tab is string =>
  typeof tab === 'string' && tab.length > 0 && tab.length <= MAX_TAB_LENGTH;

/**
 * Reloj de las elecciones de idioma de una pestaña. Guarda la versión de la elección vigente (la propia o la última que se aceptó de otra pestaña): cada elección propia la supera (`tick`) y un mensaje recibido solo se acepta si su versión es mayor (`accepts`), así todas las pestañas acaban en la última elección sin importar el orden ni la latencia con que lleguen los mensajes. Solo avanza con versiones aceptadas: un mensaje rechazado no adelanta el reloj.
 *
 * La hora es `Date.now()` con monotonía por pestaña (nunca baja aunque el reloj del sistema retroceda) y un mensaje recibido se acepta si su hora no pasa de `max(Date.now(), mayor hora aceptada) + 60 000 ms`: así un salto del reloj o una suspensión no hacen que las pestañas se rechacen entre sí. Si el contador llega al máximo entero seguro, la versión siguiente pasa a `wall + 1` con contador 0. El id aleatorio de la pestaña se crea la primera vez que se usa (nunca al construir el reloj), para no generar valores inestables al prerenderizar en el servidor.
 *
 * @param tab - `string`. Identificador de esta pestaña (por defecto aleatorio y perezoso); una cadena no vacía de hasta 64 caracteres, si no lanza `RangeError`.
 *
 * @example
 * const clock = new LocaleClock();
 * const mine = clock.tick();
 * if (clock.accepts(received)) clock.take(received);
 */
export class LocaleClock {
  private id?: string;

  private current: LocaleVersion = ORIGIN;

  constructor(tab?: string) {
    if (tab === undefined) return;
    if (!isValidTab(tab)) {
      throw new RangeError('tab debe ser una cadena no vacía de hasta 64 caracteres');
    }
    this.id = tab;
  }

  /**
   * Identificador de esta pestaña; si no se dio uno, se crea al primer uso.
   */
  get tab(): string {
    this.id ??= randomTab();
    return this.id;
  }

  /**
   * Versión de la elección vigente; una pestaña que nunca eligió devuelve la versión cero con su id.
   */
  version(): LocaleVersion {
    if (this.current === ORIGIN) return { wall: 0, counter: 0, tab: this.tab };
    return { ...this.current };
  }

  /**
   * Estrena la versión de una elección propia: mayor que todo lo visto hasta ahora.
   */
  tick(): LocaleVersion {
    let wall = Math.max(Date.now(), this.current.wall);
    let counter = 0;
    if (wall === this.current.wall) counter = this.current.counter + 1;
    if (counter > Number.MAX_SAFE_INTEGER) {
      wall += 1;
      counter = 0;
    }
    this.current = { wall, counter, tab: this.tab };
    return this.version();
  }

  /**
   * Indica si un valor recibido es una versión válida y mayor que la vigente, sin cambiar nada.
   *
   * @param value - `unknown`. Lo recibido por el canal.
   * @returns `LocaleVersion | undefined`. La versión ya validada o `undefined`.
   */
  accepts(value: unknown): LocaleVersion | undefined {
    const version = LocaleClock.parse(value, this.current.wall);
    if (!version) return undefined;
    if (LocaleClock.compare(version, this.current) <= 0) return undefined;
    return version;
  }

  /**
   * Hace vigente una versión aceptada (`accepts`).
   */
  take(version: LocaleVersion): void {
    this.current = version;
  }

  /**
   * Valida la forma de una versión: `wall` y `counter` enteros seguros, `wall` entre 0 y `max(Date.now(), highest) + 60 000 ms`, `tab` una cadena no vacía de hasta 64 caracteres.
   *
   * @param value - `unknown`. Lo recibido.
   * @param highest - `number`. Mayor hora ya aceptada (por defecto 0).
   */
  static parse(value: unknown, highest = 0): LocaleVersion | undefined {
    if (typeof value !== 'object' || value === null) return undefined;
    const { wall, counter, tab } = value as Record<string, unknown>;
    if (typeof wall !== 'number' || !Number.isSafeInteger(wall)) return undefined;
    if (wall < 0 || wall > Math.max(Date.now(), highest) + MAX_CLOCK_SKEW) return undefined;
    if (typeof counter !== 'number' || !Number.isSafeInteger(counter) || counter < 0) {
      return undefined;
    }
    if (!isValidTab(tab)) return undefined;
    return { wall, counter, tab };
  }

  /**
   * Orden total de versiones: por `wall`, luego `counter` y luego `tab`.
   *
   * @returns `number`. Negativo si `a` es menor, positivo si es mayor, 0 si son iguales.
   */
  static compare(a: LocaleVersion, b: LocaleVersion): number {
    if (a.wall !== b.wall) return a.wall - b.wall;
    if (a.counter !== b.counter) return a.counter - b.counter;
    if (a.tab === b.tab) return 0;
    if (a.tab > b.tab) return 1;
    return -1;
  }
}
