import { vi } from 'vitest';

/**
 * `BroadcastChannel` de mentira con red compartida: reparte cada mensaje (clonado y de forma asíncrona, como el real) a las demás instancias con el mismo nombre, y lanza al enviar datos que no se pueden clonar. Cada "pestaña" de una prueba es una copia nueva de la librería (ver `createTab`), con sus propias instancias.
 */
export class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];

  /**
   * Entregas retenidas mientras el modo de orden mezclado está activo.
   */
  static held: (() => void)[] = [];

  /**
   * Si existe, las entregas no se hacen solas: quedan en `held` hasta `drainShuffled`, que las reparte en el orden que elige este azar.
   */
  static random: (() => number) | undefined;

  onmessage: ((event: { data: unknown }) => void) | null = null;

  onmessageerror: (() => void) | null = null;

  closed = false;

  readonly name: string;

  constructor(name: string) {
    this.name = name;
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(data: unknown): void {
    if (this.closed) throw new Error('InvalidStateError');
    const copy = structuredClone(data);
    for (const other of FakeBroadcastChannel.instances) {
      if (other === this || other.name !== this.name || other.closed) continue;
      const deliver = (): void => {
        if (!other.closed) other.onmessage?.({ data: copy });
      };
      if (FakeBroadcastChannel.random) FakeBroadcastChannel.held.push(deliver);
      else queueMicrotask(deliver);
    }
  }

  close(): void {
    this.closed = true;
  }

  /**
   * Instancias abiertas con ese nombre.
   */
  static open(name: string): FakeBroadcastChannel[] {
    return FakeBroadcastChannel.instances.filter(item => item.name === name && !item.closed);
  }
}

/**
 * Instala el `BroadcastChannel` de mentira y devuelve una función que lo quita; pensado para `beforeEach` y `afterEach`.
 */
export const installFakeChannel = (): (() => void) => {
  FakeBroadcastChannel.instances = [];
  FakeBroadcastChannel.held = [];
  FakeBroadcastChannel.random = undefined;
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  return () => {
    FakeBroadcastChannel.instances = [];
    FakeBroadcastChannel.held = [];
    FakeBroadcastChannel.random = undefined;
    vi.unstubAllGlobals();
  };
};

/**
 * Deja correr los mensajes pendientes del canal de mentira (microtasks).
 */
export const flush = async (): Promise<void> => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};

/**
 * Genera un azar repetible (mulberry32) para reproducir un orden de entrega.
 */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Reparte las entregas retenidas del modo mezclado, una a una en orden aleatorio, hasta que no quede ninguna (incluidas las que nacen de responder).
 */
export const drainShuffled = async (): Promise<void> => {
  const random = FakeBroadcastChannel.random ?? Math.random;
  for (let round = 0; round < 20_000; round += 1) {
    await flush();
    if (FakeBroadcastChannel.held.length === 0) return;
    const index = Math.floor(random() * FakeBroadcastChannel.held.length);
    const [deliver] = FakeBroadcastChannel.held.splice(index, 1);
    deliver?.();
  }
};
