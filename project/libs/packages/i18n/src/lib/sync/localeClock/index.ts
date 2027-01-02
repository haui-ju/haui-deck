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

const wallNow = (): number => {
  const perf = globalThis.performance;
  if (perf && typeof perf.timeOrigin === 'number') return Math.floor(perf.timeOrigin + perf.now());
  return Date.now();
};

const randomTab = (): string => {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
};

/**
 * Reloj de las elecciones de idioma de una pestaña. Guarda la versión de la elección vigente (la propia o la última que se aceptó de otra pestaña): cada elección propia la supera (`tick`) y un mensaje recibido solo se acepta si su versión es mayor (`accepts`), así todas las pestañas acaban en la última elección sin importar el orden ni la latencia con que lleguen los mensajes. Solo avanza con versiones aceptadas: un mensaje rechazado no adelanta el reloj.
 *
 * @param tab - `string`. Identificador de esta pestaña (por defecto aleatorio); una cadena no vacía de hasta 64 caracteres.
 *
 * @example
 * const clock = new LocaleClock();
 * const mine = clock.tick();
 * if (clock.accepts(received)) clock.take(received);
 */
export class LocaleClock {
  readonly tab: string;

  private current: LocaleVersion = ORIGIN;

  constructor(tab: string = randomTab()) {
    this.tab = tab;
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
    const wall = Math.max(wallNow(), this.current.wall);
    let counter = 0;
    if (wall === this.current.wall) counter = this.current.counter + 1;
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
    const version = LocaleClock.parse(value);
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
   * Valida la forma de una versión: `wall` y `counter` enteros seguros, `wall` entre 0 y la hora actual más 60 000 ms, `tab` una cadena no vacía de hasta 64 caracteres.
   */
  static parse(value: unknown): LocaleVersion | undefined {
    if (typeof value !== 'object' || value === null) return undefined;
    const { wall, counter, tab } = value as Record<string, unknown>;
    if (typeof wall !== 'number' || !Number.isSafeInteger(wall)) return undefined;
    if (wall < 0 || wall > wallNow() + MAX_CLOCK_SKEW) return undefined;
    if (typeof counter !== 'number' || !Number.isSafeInteger(counter) || counter < 0) {
      return undefined;
    }
    if (typeof tab !== 'string' || tab.length === 0 || tab.length > MAX_TAB_LENGTH) {
      return undefined;
    }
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
