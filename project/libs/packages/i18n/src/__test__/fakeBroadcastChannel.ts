import { vi } from 'vitest';

/**
 * `BroadcastChannel` de mentira que reparte los mensajes entre todas las instancias con el mismo nombre (menos a la que envía), dentro de la misma prueba.
 */
export class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];

  onmessage: ((event: { data: unknown }) => void) | null = null;

  closed = false;

  readonly name: string;

  constructor(name: string) {
    this.name = name;
    FakeBroadcastChannel.instances.push(this);
  }

  postMessage(data: unknown): void {
    for (const other of FakeBroadcastChannel.instances) {
      if (other !== this && other.name === this.name && !other.closed) other.onmessage?.({ data });
    }
  }

  close(): void {
    this.closed = true;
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
