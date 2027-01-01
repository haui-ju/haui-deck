import { Injectable } from '@nestjs/common';
import type { Scenario } from './me.dto';

export interface Session {
  locale: string | null;
  scenario: Scenario;
  ms: number;
  calls: { me: number; locale: number };
}

export const SLOW_MS = 10000;

/** Estado en memoria por sesión (cabecera `x-session`; sin ella, `anon`). */
@Injectable()
export class SessionsService {
  private readonly sessions = new Map<string, Session>();

  get(id: string): Session {
    let session = this.sessions.get(id);
    if (!session) {
      session = { locale: null, scenario: 'ok', ms: SLOW_MS, calls: { me: 0, locale: 0 } };
      this.sessions.set(id, session);
    }
    return session;
  }
}

/** Lee la sesión de la cabecera `x-session`. */
export const sessionId = (header: string | string[] | undefined): string => {
  const value = Array.isArray(header) ? header[0] : header;
  return value?.trim() || 'anon';
};

/** Espera `ms`; se corta (y resuelve `false`) si `signal` se aborta. */
export const wait = (ms: number, signal: AbortSignal): Promise<boolean> =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve(false);
    const onAbort = (): void => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
