import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { race } from '../lib/race';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('race', () => {
  it('resuelve con el valor de done y limpia', async () => {
    const cleanup = vi.fn();
    const promise = race<number>(
      1000,
      undefined,
      () => -1,
      done => {
        setTimeout(() => done(5), 10);
        return cleanup;
      }
    );
    await vi.advanceTimersByTimeAsync(10);
    await expect(promise).resolves.toBe(5);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('al vencer el tiempo resuelve con fallback y limpia', async () => {
    const cleanup = vi.fn();
    const promise = race<number>(
      100,
      undefined,
      () => -1,
      () => cleanup
    );
    await vi.advanceTimersByTimeAsync(100);
    await expect(promise).resolves.toBe(-1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('al cancelar con signal resuelve con fallback', async () => {
    const controller = new AbortController();
    const promise = race<number>(
      1000,
      controller.signal,
      () => -1,
      () => () => undefined
    );
    controller.abort();
    await expect(promise).resolves.toBe(-1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('si done se llama dentro de setup también limpia', async () => {
    const cleanup = vi.fn();
    const promise = race<number>(
      1000,
      undefined,
      () => -1,
      done => {
        done(1);
        return cleanup;
      }
    );
    await expect(promise).resolves.toBe(1);
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('la segunda llamada a done se ignora', async () => {
    const promise = race<number>(
      1000,
      undefined,
      () => -1,
      done => {
        done(1);
        done(2);
        return () => undefined;
      }
    );
    await expect(promise).resolves.toBe(1);
  });
});
