import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@haui-ju/api';
import { createQueryClient, retryDelay, retryPolicy } from './index';
import { isRetryable } from '@haui-ju/api';

describe('createQueryClient', () => {
  it('mezcla defaultOptions por sección', () => {
    const c = createQueryClient({ defaultOptions: { queries: { staleTime: 1 } } });
    const q = c.getDefaultOptions().queries!;
    expect(q.staleTime).toBe(1);
    expect(q.gcTime).toBeUndefined();
    expect(c.getDefaultOptions().mutations?.retry).toBe(false);
    expect(q.retry).toBe(false);
  });
  it('onError se llama salvo cancelación y silent', async () => {
    const onError = vi.fn();
    const c = createQueryClient({ onError });
    const run = (fn: () => Promise<unknown>, meta?: Record<string, unknown>) =>
      c
        .getMutationCache()
        .build(c, { mutationFn: fn, meta })
        .execute(undefined)
        .catch(() => {});
    await run(() => Promise.reject(new Error('x')));
    await run(() => Promise.reject(new Error('x')), { silent: true });
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

describe('retryPolicy', () => {
  const server = new ApiError({ message: 'x', status: 503 });
  it('reintenta lo reintentable hasta 5 veces', () => {
    expect(retryPolicy(0, server)).toBe(true);
    expect(retryPolicy(4, server)).toBe(true);
    expect(retryPolicy(5, server)).toBe(false);
  });
  it('no reintenta 500, 4xx ni cancelaciones', () => {
    expect(isRetryable(new ApiError({ message: 'x', status: 500 }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 404 }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 0, isCanceled: true }))).toBe(false);
    expect(isRetryable(new ApiError({ message: 'x', status: 0, isNetwork: true }))).toBe(true);
    expect(isRetryable(new Error('x'))).toBe(false);
  });
  it('respeta Retry-After: espera lo pedido y no reintenta si es demasiado', () => {
    const asked = new ApiError({ message: 'x', status: 429, retryAfter: 3000 });
    const tooLong = new ApiError({ message: 'x', status: 429, retryAfter: 60_000 });
    expect(retryDelay(0, asked)).toBe(3000);
    expect(retryPolicy(0, asked)).toBe(true);
    expect(retryPolicy(0, tooLong)).toBe(false);
  });
  it('la espera se duplica con tope de 10 s', () => {
    expect([0, 1, 2, 3, 4].map(retryDelay)).toEqual([500, 1000, 2000, 4000, 8000]);
    expect(retryDelay(10)).toBe(10_000);
  });
});
