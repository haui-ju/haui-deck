import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { queryResolve } from '../index';

describe('queryResolve', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('devuelve el valor, el error o nada sin lanzar', async () => {
    expect(await queryResolve(async () => 'en')).toEqual({ kind: 'value', value: 'en' });
    const boom = new Error('boom');
    expect(
      await queryResolve(() => {
        throw boom;
      })
    ).toEqual({ kind: 'error', error: boom });
  });

  it('aborta el signal a los 10 000 ms y devuelve timeout', async () => {
    let received: AbortSignal | undefined;
    const outcome = queryResolve(signal => {
      received = signal;
      return new Promise<string>(() => undefined);
    });
    await vi.advanceTimersByTimeAsync(9_999);
    expect(received?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await outcome).toEqual({ kind: 'timeout' });
    expect(received?.aborted).toBe(true);
  });
});
