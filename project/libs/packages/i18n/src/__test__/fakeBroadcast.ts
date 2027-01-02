import type { BroadcastLike, BroadcastScope } from '@typings/i18n.type';

type Listener = (data: unknown) => void;

type Responder = () => unknown;

let sequence = 0;

/**
 * Versión de mentira de otra pestaña: mayor que todo lo que las pestañas de prueba hayan elegido hasta ahora (y mayor que la anterior de esta función).
 */
export const nextVersion = (tab = 'fake') => {
  sequence += 1;
  const wall = Math.floor(globalThis.performance.timeOrigin + globalThis.performance.now());
  return { wall: wall + sequence, counter: 0, tab };
};

const wrap = (data: unknown): unknown => {
  if (typeof data !== 'string') return data;
  return { locale: data, version: nextVersion() };
};

const unwrap = (data: unknown): unknown => {
  if (typeof data !== 'object' || data === null) return data;
  const { locale } = data as { locale?: unknown };
  if (typeof locale === 'string') return locale;
  return data;
};

/**
 * Canal completo (`<namespace>:<canal>`) por el que i18n sincroniza las pestañas de la cookie `name`.
 */
export const localeChannel = (name = 'locale'): string => `i18n:locale-${encodeURIComponent(name)}`;

/**
 * Red de mentira de pestañas: cada `FakeTab` es una "pestaña" (lo que recibe la opción `broadcast`) y todas comparten los mismos canales. Entrega los mensajes a las demás pestañas (nunca a la que envía) y `ask` devuelve la primera respuesta de otra pestaña.
 */
export class FakeNetwork {
  readonly tabs: FakeTab[] = [];

  readonly sent: { channel: string; data: unknown }[] = [];

  readonly asked: string[] = [];

  /**
   * Crea una pestaña nueva en la red.
   */
  tab(): FakeTab {
    const tab = new FakeTab(this);
    this.tabs.push(tab);
    return tab;
  }

  /**
   * Suscripciones y respuestas abiertas en todas las pestañas.
   */
  open(): number {
    return this.tabs.reduce((sum, tab) => sum + tab.open(), 0);
  }
}

/**
 * Una pestaña de prueba: implementa `BroadcastLike` y se pasa como `broadcast`. También sirve de "otra pestaña" con `post`, `received` y `answering`.
 */
export class FakeTab implements BroadcastLike {
  readonly listeners = new Map<string, Set<Listener>>();

  readonly responders = new Map<string, Responder>();

  readonly received: unknown[] = [];

  readonly namespaces: string[] = [];

  constructor(private readonly network: FakeNetwork) {}

  in(namespace: string): BroadcastScope {
    this.namespaces.push(namespace);
    const name = (channel: string) => `${namespace}:${channel}`;
    return {
      subscribe: (channel, listener) => {
        const set = this.listeners.get(name(channel)) ?? new Set<Listener>();
        this.listeners.set(name(channel), set);
        const wrapped = listener as Listener;
        set.add(wrapped);
        return () => set.delete(wrapped);
      },
      send: (channel, data) => this.deliver(name(channel), data),
      ask: (channel, options) => this.query(name(channel), options?.signal),
      answer: (channel, responder) => {
        this.responders.set(name(channel), responder);
        return () => {
          if (this.responders.get(name(channel)) === responder)
            this.responders.delete(name(channel));
        };
      },
    };
  }

  /**
   * Suscripciones y respuestas abiertas de esta pestaña.
   */
  open(): number {
    let total = this.responders.size;
    for (const set of this.listeners.values()) total += set.size;
    return total;
  }

  /**
   * Publica un idioma como lo haría otra pestaña; un texto se envía como `{ locale, version }` con una versión nueva y cualquier otro valor tal cual.
   */
  post(data: unknown, name = 'locale'): void {
    this.deliver(localeChannel(name), wrap(data));
  }

  /**
   * Publica exactamente lo que se le pasa, sin versión añadida.
   */
  postRaw(data: unknown, name = 'locale'): void {
    this.deliver(localeChannel(name), data);
  }

  /**
   * Guarda lo que otras pestañas publican por el canal de `name`.
   */
  record(name = 'locale'): void {
    const set = this.listeners.get(localeChannel(name)) ?? new Set<Listener>();
    this.listeners.set(localeChannel(name), set);
    set.add(data => this.received.push(unwrap(data)));
  }

  /**
   * Responde a las preguntas por el canal de `name`; si `responder` devuelve un texto se responde `{ locale, version }` con una versión nueva.
   */
  answering(responder: Responder, name = 'locale'): void {
    this.responders.set(localeChannel(name), () => {
      const answer = responder();
      if (answer instanceof Promise) return answer.then(wrap);
      return wrap(answer);
    });
  }

  /**
   * Responde a las preguntas por el canal de `name` con exactamente lo que devuelva `responder`.
   */
  answeringRaw(responder: Responder, name = 'locale'): void {
    this.responders.set(localeChannel(name), responder);
  }

  /**
   * Pregunta el idioma a las demás pestañas como lo haría una pestaña nueva; devuelve solo el idioma de una respuesta `{ locale, version }`.
   */
  async ask(name = 'locale'): Promise<unknown> {
    return unwrap(await this.query(localeChannel(name)));
  }

  /**
   * Pregunta y devuelve la respuesta tal cual llegó.
   */
  askRaw(name = 'locale'): Promise<unknown> {
    return this.query(localeChannel(name));
  }

  private deliver(channel: string, data: unknown): void {
    this.network.sent.push({ channel, data });
    for (const tab of this.network.tabs) {
      if (tab === this) continue;
      for (const listener of tab.listeners.get(channel) ?? []) listener(structuredClone(data));
    }
  }

  private async query(channel: string, signal?: AbortSignal): Promise<unknown> {
    this.network.asked.push(channel);
    if (signal?.aborted) return undefined;
    for (const tab of this.network.tabs) {
      const responder = tab.responders.get(channel);
      if (tab !== this && responder) return this.settled(responder, signal);
    }
    return undefined;
  }

  private settled(responder: Responder, signal?: AbortSignal): Promise<unknown> {
    const answer = Promise.resolve().then(responder);
    if (!signal) return answer;
    const aborted = new Promise<undefined>(resolve => {
      signal.addEventListener('abort', () => resolve(undefined), { once: true });
    });
    return Promise.race([answer, aborted]);
  }
}
