import { vi } from 'vitest';

/**
 * `BroadcastChannel` de mentira con red compartida: reparte cada mensaje (clonado y de forma asíncrona, como el real) a las demás instancias con el mismo nombre, y lanza al enviar datos que no se pueden clonar. Cada "pestaña" de una prueba es una copia nueva de la librería (ver `createTab`), con sus propias instancias.
 */
export class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];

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
      queueMicrotask(() => {
        if (!other.closed) other.onmessage?.({ data: copy });
      });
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
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  return () => {
    FakeBroadcastChannel.instances = [];
    vi.unstubAllGlobals();
  };
};

/**
 * Deja correr los mensajes pendientes del canal de mentira (microtasks).
 */
export const flush = async (): Promise<void> => {
  for (let index = 0; index < 5; index += 1) await Promise.resolve();
};
