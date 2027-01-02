import { LocaleClock } from '@lib/sync/localeClock';
import type { LocaleVersion } from '@lib/sync/localeClock';
import type { BroadcastLike, BroadcastScope } from '@typings/i18n.type';

/**
 * Generador pseudoaleatorio con semilla (mulberry32): mismas semillas, mismas pruebas.
 */
export const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

type Listener = (data: unknown) => void;

interface Sent {
  locale: string;
  version: LocaleVersion;
}

/**
 * Red de pestañas de mentira con latencia: cada mensaje enviado queda en una cola y la prueba decide cuándo y en qué orden se entrega a cada pestaña (no hay orden garantizado entre mensajes). Guarda lo enviado para saber qué elección tiene la versión mayor.
 */
export class SimNetwork {
  readonly queue: (() => void)[] = [];

  readonly peers: SimPeer[] = [];

  readonly sent: Sent[] = [];

  peer(): SimPeer {
    const peer = new SimPeer(this);
    this.peers.push(peer);
    return peer;
  }

  /**
   * Entrega un mensaje de la cola elegido al azar; `false` si no había.
   */
  deliverOne(random: () => number): boolean {
    if (this.queue.length === 0) return false;
    this.queue.splice(Math.floor(random() * this.queue.length), 1)[0]?.();
    return true;
  }

  /**
   * Idioma de la elección con la versión mayor de todas las enviadas.
   */
  winner(): string | undefined {
    let best: Sent | undefined;
    for (const item of this.sent) {
      if (!best || LocaleClock.compare(item.version, best.version) > 0) best = item;
    }
    return best?.locale;
  }
}

/**
 * Una pestaña de la `SimNetwork`: se pasa como `broadcast` y nunca recibe sus propios mensajes.
 */
export class SimPeer implements BroadcastLike {
  readonly listeners = new Set<Listener>();

  constructor(private readonly network: SimNetwork) {}

  in(): BroadcastScope {
    return {
      subscribe: (_channel, listener) => {
        const wrapped = listener as Listener;
        this.listeners.add(wrapped);
        return () => this.listeners.delete(wrapped);
      },
      send: (_channel, data) => {
        this.network.sent.push(structuredClone(data) as Sent);
        for (const peer of this.network.peers) {
          if (peer === this) continue;
          const copy = structuredClone(data);
          for (const listener of peer.listeners) this.network.queue.push(() => listener(copy));
        }
      },
      ask: async () => undefined,
      answer: () => () => undefined,
    };
  }
}
